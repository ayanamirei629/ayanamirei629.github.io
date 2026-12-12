import { useSyncExternalStore } from 'react';

const key = 'portfolio-motion';
const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;
const listeners = new Set();
let override;
try { override = localStorage.getItem(key); } catch { /* Storage is optional. */ }

function snapshot() {
  return override ? override === 'paused' : preference.matches;
}

function publish() {
  root.dataset.motion = snapshot() ? 'paused' : 'running';
  listeners.forEach(listener => listener());
}

function setPaused(value) {
  override = value ? 'paused' : 'running';
  try { localStorage.setItem(key, override); } catch { /* Session only. */ }
  publish();
}

function subscribe(listener) {
  if (!listeners.size) preference.addEventListener('change', publish);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) preference.removeEventListener('change', publish);
  };
}

publish();

export function useMotionPause() {
  return [useSyncExternalStore(subscribe, snapshot), setPaused];
}
