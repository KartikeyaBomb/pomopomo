'use client';
import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { isSound, playSound, prepareAudio, type Sound } from '../lib/sounds';
const KEY = 'pomopomo-interaction-sounds-v1';
export function useInteractionSounds() {
  const [enabled, setEnabled] = useState(true);
  const enabledRef = useRef(true);
  const wheelTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopWheel = useCallback(() => { if (wheelTimeout.current) clearTimeout(wheelTimeout.current); wheelTimeout.current = null; }, []);
  useEffect(() => {
    try { enabledRef.current = localStorage.getItem(KEY) !== 'off'; setEnabled(enabledRef.current); } catch { /* Use default. */ }
    return stopWheel;
  }, [stopWheel]);
  const play = useCallback((sound: Sound) => { if (enabledRef.current) playSound(sound); }, []);
  function prepare() { if (enabledRef.current) prepareAudio(); }
  function toggle() {
    const next = !enabledRef.current;
    enabledRef.current = next; setEnabled(next);
    try { localStorage.setItem(KEY, next ? 'on' : 'off'); } catch { /* Session preference still works. */ }
    if (next) { prepareAudio(); play('select'); } else stopWheel();
  }
  function capture(event: MouseEvent<HTMLElement>) {
    if (!enabledRef.current || !(event.target instanceof Element)) return;
    const control = event.target.closest('button, summary, input[type="checkbox"]');
    if (!control || control.matches(':disabled') || control.closest('[inert]')) return;
    prepareAudio();
    const cue = control.getAttribute('data-sound');
    if (cue === 'silent') return;
    play(cue && isSound(cue) ? cue : 'tap');
  }
  function spin(duration: number) {
    stopWheel(); prepareAudio();
    if (duration < 100) return;
    const start = performance.now();
    const tick = () => {
      const elapsed = performance.now() - start;
      if (!enabledRef.current || elapsed >= duration || document.visibilityState === 'hidden') { stopWheel(); return; }
      play('tick');
      wheelTimeout.current = setTimeout(tick, 65 + 320 * Math.pow(elapsed / duration, 1.5));
    };
    tick();
  }
  return { enabled, toggle, capture, play, spin, stopWheel, prepare };
}
