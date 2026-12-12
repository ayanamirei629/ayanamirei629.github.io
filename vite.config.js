import { cpSync, readFileSync, readdirSync } from 'node:fs'
import { join, posix, resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const portal = 'research/quant-report-portal.html'
const excluded = /^(?:research(?:\/|$)|og-quant-report[^/]*\.png$)/i
const sections = {
  'quant-report-portal': '', 'markdown-report': '', 'ai-era-quant-report': '',
  'market-dashboard': '#market', 'interactive-market-dashboard': '#market',
  'interactive-monitor-stocks': '#monitor', 'daily-stock-report': '#daily',
  'strategy-report': '#strategy', 'macro-market-report': '#macro',
  'golden-finger': '#paper', 'golden-finger-paper-dashboard': '#paper',
  'ai-p0-research-report': '#audit',
}

function publicReports() {
  // Preserve bookmarks on clean CI builds without checking in any old reports.
  const redirects = new Map()
  const snapshots = ['-2026-08-11', '-20260812', '-20260817']
  const versions = {
    'ai-era-quant-report': ['-2026-07-27'],
    'interactive-market-dashboard': ['-2026-07-27'],
    'quant-report-portal': snapshots,
    'market-dashboard': ['', ...snapshots],
    'interactive-monitor-stocks': ['', ...snapshots],
    'daily-stock-report': ['', ...snapshots],
    'strategy-report': ['', ...snapshots],
  }
  for (const [stem, hash] of Object.entries(sections)) {
    for (const suffix of versions[stem] ?? ['']) {
      redirects.set(`research/${stem}${suffix}.html`, '/' + portal + hash)
    }
  }
  return {
    name: 'public-reports',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        let path
        try {
          path = posix.normalize(decodeURIComponent(req.url.split('?')[0]).replaceAll('\\', '/'))
        } catch {
          return res.writeHead(400).end()
        }
        if (path === '/' + portal) return next()
        const target = redirects.get(path.slice(1))
        if (target) return res.writeHead(302, { Location: target }).end()
        const asset = path.replace(/^\/(?:(?:@fs\/.*\/)?public\/)?/i, '')
        if (excluded.test(asset)) return res.writeHead(404).end()
        next()
      })
    },
    generateBundle() {
      for (const [fileName, target] of redirects) {
        const source = `<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=${target}"><title>Report moved</title><a href="${target}">Open report</a>`
        this.emitFile({ type: 'asset', fileName, source })
      }
    },
    writeBundle({ dir }) {
      for (const name of readdirSync('public')) {
        if (name === 'quotes') {
          const { items } = JSON.parse(readFileSync('src/data/monitorPrices.json', 'utf8'))
          for (const { ticker } of items) {
            if (!/^[A-Z]{1,5}(?:[.-][A-Z])?$/.test(ticker)) throw Error('Unexpected symbol')
            const file = join('quotes', ticker + '.json')
            cpSync(join('public', file), join(dir, file))
          }
        } else if (!excluded.test(name)) cpSync(join('public', name), join(dir, name), { recursive: true })
      }
    },
  }
}

export default defineConfig({
  plugins: [react(), publicReports()],
  base: '/',
  appType: 'mpa',
  build: {
    copyPublicDir: false,
    rollupOptions: { input: [resolve('index.html'), resolve(portal)] },
  },
})
