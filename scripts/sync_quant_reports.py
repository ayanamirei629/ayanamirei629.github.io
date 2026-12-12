"""Export only aggregate evidence and public quotes. Never copy private reports."""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import math
import re
from collections import deque
from datetime import date, datetime, timedelta
from pathlib import Path

LOCAL_PATHS = Path(__file__).with_name("quant-paths.local")
OUTPUT = Path(__file__).resolve().parents[1] / "src" / "data"
QUOTES = OUTPUT.parents[1] / "public" / "quotes"
# Fingerprint of manually reviewed ticker/name pairs. A changed universe can
# still refresh quotes, but uses ticker labels until its names are reviewed.
REVIEWED_NAMES = "a3e2a303a380d9ede7bc071325bb9764c47d13da8386e7b3f083f74a5d6183e3"
ISO = r"(\d{4}-\d{2}-\d{2})"
NUMBER = r"(-?\d+(?:\.\d+)?)"


def require(condition: bool, field: str) -> None:
    if not condition:
        raise ValueError(f"Invalid or missing {field}. No snapshot exported.")


def match(pattern: str, text: str) -> tuple[str, ...]:
    matches = list(re.finditer(pattern, text, flags=re.MULTILINE))
    require(len(matches) == 1, f"unique report field matching {pattern}")
    return matches[0].groups()


def day(value: str) -> str:
    require(type(value) is str and date.fromisoformat(value).isoformat() == value, "ISO date")
    return value


def number(value: float, low: float = -1e6, high: float = 1e6) -> float:
    require(type(value) in (int, float) and math.isfinite(value) and low <= value <= high, "number")
    return value


def code(value: str) -> str:
    require(type(value) is str and re.fullmatch(r"[A-Z]{1,5}(?:[.-][A-Z])?", value), "market code")
    return value


def decode_quotes(chart: dict, calendar: list[str]) -> list:
    # The monitor stores each column as integer deltas. A null leaves the
    # previous accumulator unchanged. Walk every row before trimming history.
    columns = chart["cols"]
    scales = chart["delta_scales"]
    require(len(columns) == len(scales) and len(set(columns)) == len(columns), "monitor columns")
    indices = [columns.index(field) for field in ("d", "o", "h", "l", "c", "v")]
    factors = [scales[i] for i in indices]
    require(all(type(scale) is int for scale in factors) and factors[0] == factors[-1] == 1
            and all(scale in (100, 10000) for scale in factors[1:5]), "quote scales")

    previous = [0] * 6
    last_index = -1
    history = deque(maxlen=756)
    for row in chart["rows"]:
        require(type(row) is list and len(row) <= len(columns), "packed quote row")
        values = []
        for j, index in enumerate(indices):
            delta = row[index] if index < len(row) else None
            if delta is None:
                values.append(None)
                continue
            require(type(delta) is int, "quote delta")
            previous[j] += delta
            values.append(previous[j] if factors[j] == 1 else previous[j] / factors[j])
        date_index, opening, high, low, close, volume = values
        require(type(date_index) is int and last_index < date_index < len(calendar), "quote sequence")
        last_index = date_index
        if None in (opening, high, low, close):
            continue  # Never synthesize a candle from a partial quote.
        for value in (opening, high, low, close):
            number(value, .0001)
        require(low <= min(opening, close) <= max(opening, close) <= high, "OHLC range")
        if volume is not None:
            number(volume, 0, 10**12)
        history.append([calendar[date_index], opening, high, low, close, volume])
    require(len(history) >= 2, "two observed closes")
    return list(history)


def read_monitor(path: Path) -> tuple[dict, dict, dict]:
    # Parse only the embedded JSON literal. Never evaluate or publish the HTML.
    html = path.read_text(encoding="utf-8-sig")
    markers = list(re.finditer(r"\bconst\s+DATA\s*=\s*", html))
    require(len(markers) == 1, "embedded monitor data")
    data, end = json.JSONDecoder().raw_decode(html, markers[0].end())
    require(html.startswith(";</script>", end) and data["view_schema"] == "us-monitor-v3", "monitor schema")
    session = day(data["market_session"])
    generated = datetime.fromisoformat(data["generated_utc"].replace("Z", "+00:00"))
    require(generated.utcoffset() == timedelta(0) and generated.date().isoformat() >= session, "UTC timestamp")
    coverage = len(data["stocks"])
    require(data["report_status"] == "COMPLETE" and type(data["ticker_count"]) is int
            and coverage == data["ticker_count"] > 0, "monitor coverage")

    calendar = [day(value) for value in data["dates"]]
    require(calendar == sorted(set(calendar)) and calendar[-1] == session, "session calendar")
    labels = sorted((code(stock["ticker"]), stock["name"]) for stock in data["stocks"])
    fingerprint = hashlib.sha256(json.dumps(labels, separators=(",", ":")).encode("ascii")).hexdigest()
    if fingerprint != REVIEWED_NAMES:
        print("Unreviewed label set. Using ticker symbols in place of company names.")
    prices = {}
    items = []
    current = set()
    etfs = 0
    breadth = {"up": 0, "down": 0, "flat": 0}
    for stock in data["stocks"]:
        stamp = day(stock["asof"])
        ticker = code(stock["ticker"])
        require(stamp <= session and ticker not in prices and ticker not in {"CON", "PRN", "AUX", "NUL"},
                "unique ticker and date")
        require(stock["asset_type"] in ("stock", "etf"), "asset type")
        etf = stock["asset_type"] == "etf"
        name = stock["name"] if fingerprint == REVIEWED_NAMES else ticker
        require(type(name) is str and re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9 .&'(),/-]{0,64}", name), "name")
        quotes = decode_quotes(stock["chart"], calendar)
        require(quotes[-1][0] == stamp, "as-of closing price")
        prices[ticker] = quotes
        previous, latest = quotes[-2][4], quotes[-1][4]
        items.append({"ticker": ticker, "name": name, "sector": code(stock["sector"]),
                      "etf": etf, "date": stamp, "close": latest, "previous": previous})
        if stamp == session:
            current.add(ticker)
            etfs += int(etf)
            if quotes[-2][0] == calendar[-2]:
                breadth["up" if latest > previous else "down" if latest < previous else "flat"] += 1
    items.sort(key=lambda item: item["ticker"])

    counts = {"top": 0, "bottom": 0, "new": 0, "pending": 0}
    for signal in data["signals"]:
        if day(signal["date"]) < session:
            continue
        require(signal["date"] == session and signal["ticker"] in current, "current signal")
        kind = re.fullmatch(r"(?:ordinary|extreme)_(top|bottom)", signal["signal"])
        require(kind is not None, "signal category")
        status = {"NEW_TODAY": "new", "ACTIVE_AWAITING_CONFIRMATION": "pending"}[signal["status"]]
        counts[kind.group(1)] += 1
        counts[status] += 1
    return {
        "session": session, "generated": generated.date().isoformat(),
        "coverage": coverage, "current": len(current), "stocks": len(current) - etfs,
        "etfs": etfs, "signals": counts, "breadth": breadth,
    }, {"items": items}, prices


def spx_history(path: Path, session: str) -> list:
    with path.open(encoding="utf-8-sig", newline="") as file:
        rows = deque(csv.DictReader(file), maxlen=252)
    market = [[day(row["date"]), round(number(float(row["close"]), .01), 2)] for row in rows]
    dates = [row[0] for row in market]
    require(len(dates) == 252 and dates == sorted(set(dates)) and dates[-1] <= session, "SPX history")
    return market


def daily_metrics(text: str, session: str, coverage: int) -> dict:
    stamp, monitor = match(r"Five-day model evidence through \*\*" + ISO
                           + r"\*\*; monitor_stocks session: \*\*" + ISO + r"\*\*", text)
    total, full, limited = map(int, match(
        r"Monitored names: (\d+); full model sections: (\d+); limited-history names retained: (\d+);", text))
    require(monitor == session and total == full + limited == coverage, "matched daily coverage")
    corr, accuracy, eligible = match(
        r"Five-day model OOS correlation \*\*" + NUMBER + r"\*\*, directional accuracy \*\*"
        + NUMBER + r"%\*\*; production eligible: \*\*(True|False)\*\*", text)
    return {"date": day(stamp), "accuracy": number(float(accuracy), 0, 100),
            "correlation": number(float(corr), -1, 1), "full": full, "limited": limited,
            "eligible": eligible == "True"}


def strategy_metrics(text: str) -> tuple[dict, dict]:
    stamp, = match(r"Research evidence through \*\*" + ISO + r"\*\*", text)
    registered, pending, matured, required = map(int, match(
        r"\*\*(\d+)/(\d+)\*\* registered/pending signals and \*\*(\d+)/(\d+)\*\* independent append-only maturity", text))
    require(pending <= registered and required > 0, "audit counts")
    audit = {"registered": registered, "pending": pending, "matured": matured, "required": required}
    header = "| Model | Validation CAGR/Sharpe/DD | Confirmation CAGR/Sharpe/DD | Historical unseen CAGR/Sharpe/DD | Current decision |"
    require(text.count(header) == 1, "historical strategy table")
    lines = text.split(header)[1].strip().splitlines()
    rows = []
    for index, line in enumerate(lines[1:8]):
        cells = [c.strip() for c in line.strip("|").split("|")]
        require(len(cells) == 5 and (cells[0] == "Matched SPY" if index == 6 else cells[0].startswith("`")),
                "candidate or matched benchmark")
        row = []
        for cell in cells[1:4]:
            cagr, sharpe, drawdown = match("^" + NUMBER + "% / " + NUMBER + " / " + NUMBER + "%$", cell)
            row.append([number(float(cagr), -100), number(float(sharpe)), number(float(drawdown), 0, 100)])
        rows.append(row)
    require(len(rows) == 7, "six historical candidates and matched benchmark")
    return {"date": day(stamp), "rows": rows[:6], "benchmark": rows[6]}, audit


def macro_metrics(text: str) -> dict:
    stamp, = match(r"Data through \*\*" + ISO + r" close\*\*", text)
    fear, asof = match(r"CNN Fear & Greed: \*\*" + NUMBER + r" / 100\*\*, rating .*? timestamp " + ISO, text)
    require(stamp == asof, "matched sentiment date")
    states = []
    for name in ("Bull trend", "Range / monkey", "Bear deleveraging", "Panic rebound"):
        value, = match(r"^\| " + re.escape(name) + r" \| " + NUMBER + r"% \|", text)
        states.append(number(float(value), 0, 100))
    require(abs(sum(states) - 100) < .21, "state distribution")
    return {"date": day(stamp), "fearGreed": number(float(fear), 0, 100), "states": states}


def paused_marks(folder: Path, session: str) -> list:
    # A price-only mark on frozen inventory is not a realized portfolio return.
    observations = []
    for file in sorted(folder.glob("*.json")):
        data = json.loads(file.read_text(encoding="utf-8-sig"))
        stamp = day(data["market_asof"])
        require(stamp == file.stem and data["status"] == "PASS"
                and data["mode"] == "PAPER_PAUSED_READ_ONLY_REPORTING" and data["readonly"] is True
                and all(data[k] is False for k in ("orders_transmitted", "orders_modified", "orders_cancelled")),
                "verified read-only paper observation")
        baseline = observations[0][0] if observations else stamp
        require(day(data["baseline_market_asof"]) == baseline, "consistent mark baseline")
        mark = number(data["cumulative_price_mark"]["price_return_on_initial_gross"])
        observations.append([stamp, round(100 * mark, 2)])
    require(observations and observations[0][1] == 0 and observations[-1][0] == session, "paused series")
    return observations


def export(source: Path, monitor: Path) -> tuple[dict, dict, dict]:
    report, prices, histories = read_monitor(monitor)
    session = report["session"]
    folder = source / "outputs"
    status = (folder / "REPORT_INDEX.md").read_text(encoding="utf-8-sig")
    attempted, state = match(r"^> Attempted market session / [^:]+: " + ISO
                             + r"\. Daily run (failed|passed) / ", status)
    require(attempted == session and "Paper execution is paused." in status, "session and paused execution")
    report["partial"] = state == "failed"

    def read(name: str) -> str:
        return (folder / name).read_text(encoding="utf-8-sig")

    report["daily"] = daily_metrics(read("DAILY_STOCK_REPORT.md"), session, report["coverage"])
    report["strategy"], report["audit"] = strategy_metrics(read("STRATEGY_MASTER_REPORT.md"))
    report["macro"] = macro_metrics(read("MACRO_MARKET_REPORT.md"))
    require(all(report[key]["date"] <= session for key in ("daily", "strategy", "macro")), "source dates")
    report["market"] = spx_history(folder / "spx_daily_interval_latest.csv", session)
    report["paper"] = paused_marks(folder / "p8_paused_observations", session)
    return report, prices, histories


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    paths = json.loads(LOCAL_PATHS.read_text(encoding="utf-8-sig")) if LOCAL_PATHS.exists() else {}
    for name in ("source", "monitor"):
        parser.add_argument("--" + name, type=Path, default=paths.get(name), required=not paths.get(name))
    args = parser.parse_args()
    report, prices, histories = export(args.source, args.monitor)
    # Complete all validation and serialization before touching the public files.
    # The homepage only needs this small series. Keep prices out of its initial bundle.
    paper = report.pop("paper")
    outputs = {OUTPUT / "quantReport.json": report, OUTPUT / "monitorPrices.json": prices,
               OUTPUT / "paperSnapshot.json": paper}
    outputs.update({QUOTES / f"{ticker}.json": rows for ticker, rows in histories.items()})
    payloads = {path: json.dumps(obj, separators=(",", ":"), allow_nan=False) + "\n"
                for path, obj in outputs.items()}
    QUOTES.mkdir(exist_ok=True)
    for path, payload in payloads.items():
        path.write_text(payload, encoding="utf-8", newline="\n")
    print(f"Exported {report['session']} snapshot with {report['current']} current instruments.")


if __name__ == "__main__":
    main()
