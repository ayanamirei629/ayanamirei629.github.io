import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Eye, EyeOff, Pause, Play, X } from 'lucide-react';
import { useMotionPause } from '../useMotionPause';
import './BlackHoleBackground.css';

const space = import.meta.env.BASE_URL + 'space/';

function OrbitScene({ expanded = false, labels = false }) {
  const layer = useRef(null);
  const image = useRef(null);
  const [paused] = useMotionPause();

  useEffect(() => {
    if (paused) return;
    const scene = layer.current;
    const photo = image.current;
    const target = expanded ? scene.parentElement : scene.closest('.hero');
    const canvas = document.createElement('canvas');
    let worker, frame, disposed = false, active = false, pending = false, unavailable = false;
    let x = 0, y = 0, depth = 0, destX = 0, destY = 0;
    const visible = () => active && !disposed && !document.hidden;
    const size = () => Math.round(Math.min(1440, photo.naturalWidth, scene.clientWidth * Math.min(devicePixelRatio, 1.45)));

    // Pointer and scroll events share a short-lived compositor transition.
    // No page animation loop is needed while the user is reading.
    const position = () => {
      frame = 0;
      if (!visible()) return;
      const destDepth = expanded ? 0 : Math.min(window.scrollY / window.innerHeight, 1);
      x += (destX - x) * .1;
      y += (destY - y) * .1;
      depth += (destDepth - depth) * .17;
      scene.style.transform = 'translate3d(' + (x * 15).toFixed(2) + 'px,' + (y * 11 + depth * 172).toFixed(2) + 'px,0) scale(' + (1 + .18 * depth).toFixed(4) + ')';
      if (Math.abs(destX - x) + Math.abs(destY - y) + Math.abs(destDepth - depth) > .002) {
        frame = requestAnimationFrame(position);
      }
    };
    const schedule = () => {
      if (visible() && !frame) frame = requestAnimationFrame(position);
    };
    const move = event => {
      if (!visible() || event.pointerType === 'touch') return;
      destX = event.clientX * 2 / window.innerWidth - 1;
      destY = event.clientY * 2 / window.innerHeight - 1;
      worker?.postMessage({ pointer: [destX, destY] });
      schedule();
    };
    const reset = () => {
      destX = destY = 0;
      worker?.postMessage({ pointer: [0, 0] });
      schedule();
    };
    const release = () => {
      unavailable = true;
      worker?.terminate();
      worker = null;
      canvas.remove();
    };
    async function start() {
      if (!canvas.transferControlToOffscreen || !window.createImageBitmap || unavailable || pending) return;
      pending = true;
      try {
        await photo.decode();
        if (!visible()) return;
        const image = await createImageBitmap(photo);
        if (!visible()) { image.close(); return; }
        const surface = canvas.transferControlToOffscreen();
        worker = new Worker(new URL('./accretion.js', import.meta.url), { type: 'module' });
        worker.onmessage = ({ data }) => {
          if (disposed) return;
          if (data === 'ready') scene.append(canvas);
          if (data === 'fallback') release();
        };
        worker.onerror = release;
        worker.postMessage({
          canvas: surface, image, running: true, width: size(),
          fps: matchMedia('(pointer: coarse)').matches ? 24 : 30,
        }, [surface, image]);
      } catch {
        // A changed picture source can interrupt decode on rotation.
        if (photo.complete && photo.naturalWidth) release();
      } finally {
        pending = false;
      }
    }
    const update = () => {
      if (worker) worker.postMessage({ running: visible(), width: visible() ? size() : 0 });
      else if (visible()) start();
      schedule();
    };
    const observer = new IntersectionObserver(([entry]) => {
      active = entry.isIntersecting;
      update();
    });
    const resize = new ResizeObserver(() => {
      if (visible()) worker?.postMessage({ width: size() });
    });
    observer.observe(target);
    resize.observe(scene);
    target.addEventListener('pointermove', move, { passive: true });
    target.addEventListener('pointerleave', reset);
    if (!expanded) window.addEventListener('scroll', schedule, { passive: true });
    document.addEventListener('visibilitychange', update);
    photo.addEventListener('load', update);
    return () => {
      disposed = true;
      release();
      cancelAnimationFrame(frame);
      observer.disconnect();
      resize.disconnect();
      scene.style.removeProperty('transform');
      target.removeEventListener('pointermove', move);
      target.removeEventListener('pointerleave', reset);
      window.removeEventListener('scroll', schedule);
      document.removeEventListener('visibilitychange', update);
      photo.removeEventListener('load', update);
    };
  }, [paused, expanded]);

  const { i18n } = useTranslation();
  const zh = i18n.resolvedLanguage === 'zh';
  return (
    <div className="orbit-sky" aria-hidden={!expanded}>
      <div ref={layer} className="orbit-plane">
        <picture>
          <source media="(max-width: 700px)" srcSet={space + 'horizon-864.webp'} />
          <img ref={image} src={space + 'horizon-1536.webp'} width="1536" height="1024" alt="" decoding="async" />
        </picture>
        {labels && <div className="orbit-labels">
          <span className="orbit-ring">{zh ? '光子环' : 'Photon ring'}</span>
          <span className="orbit-shadow">{zh ? '黑洞阴影' : 'Black hole shadow'}</span>
          <span className="orbit-disk">{zh ? '吸积盘' : 'Accretion disk'}</span>
        </div>}
      </div>
    </div>
  );
}

function Observatory({ onExit }) {
  const { i18n } = useTranslation();
  const zh = i18n.resolvedLanguage === 'zh';
  const dialog = useRef(null);
  const [labels, setLabels] = useState(false);
  const [paused, setPaused] = useMotionPause();
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);
  return (
    <dialog ref={dialog} className="observatory" aria-labelledby="observation-title" onCancel={event => { event.preventDefault(); onExit(); }}>
      <OrbitScene expanded labels={labels} />
      <div className="observatory-head">
        <h2 id="observation-title">{zh ? '黑洞视界' : 'Event horizon'}</h2>
        <button onClick={onExit} aria-label={zh ? '退出沉浸视图' : 'Close immersive view'}><X size={22} strokeWidth={1.4} /></button>
      </div>
      <div className="observatory-tools">
        <button onClick={() => setLabels(!labels)} aria-pressed={labels}>
          {labels ? <EyeOff size={17} /> : <Eye size={17} />}
          {zh ? (labels ? '隐藏标注' : '显示标注') : (labels ? 'Hide labels' : 'Show labels')}
        </button>
        <button onClick={() => setPaused(!paused)}>
          {paused ? <Play size={15} /> : <Pause size={15} />}
          {zh ? (paused ? '播放动效' : '暂停动效') : (paused ? 'Play motion' : 'Pause motion')}
        </button>
      </div>
    </dialog>
  );
}

export default function BlackHoleBackground({ immersive, onExit }) {
  // Only one GPU surface is live. A modal dialog also makes the page behind it inert.
  return immersive ? <Observatory onExit={onExit} /> : <OrbitScene />;
}
