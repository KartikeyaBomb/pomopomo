// Small, locally synthesized cues: no downloads, tracking, or audio files.
export type Sound = 'tap' | 'play' | 'pause' | 'reset' | 'add' | 'save' | 'delete' | 'select' | 'win' | 'error' | 'tick' | 'complete';
type Note = [frequency: number, delay: number, duration: number, endFrequency?: number];
const notes: Record<Sound, Note[]> = {
  tap: [[700, 0, .045, 520]],
  play: [[440, 0, .11], [660, .065, .17]],
  pause: [[600, 0, .09], [400, .065, .13]],
  reset: [[650, 0, .16, 280]],
  add: [[520, 0, .1], [780, .06, .16]],
  save: [[660, 0, .1], [880, .07, .18]],
  delete: [[340, 0, .13, 160]],
  select: [[560, 0, .09], [700, .05, .12]],
  win: [[523.25, 0, .18], [659.25, .09, .2], [783.99, .18, .32]],
  error: [[220, 0, .09], [196, .11, .13]],
  tick: [[900, 0, .025, 500]],
  complete: [[659.25, 0, .35], [783.99, .18, .38], [1046.5, .36, .55]],
};
let context: AudioContext | null = null;
export function prepareAudio() {
  try {
    const Audio = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Audio) return;
    if (!context || context.state === 'closed') context = new Audio();
    if (context.state === 'suspended') void context.resume().catch(() => {});
  } catch { /* Audio must never prevent an app action. */ }
}
export function playSound(sound: Sound) {
  try {
    if (!context || context.state !== 'running' || document.visibilityState === 'hidden' && sound !== 'complete') return;
    for (const [frequency, delay, duration, endFrequency] of notes[sound]) {
      const oscillator = context.createOscillator(), gain = context.createGain();
      const start = context.currentTime + delay;
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequency, start);
      if (endFrequency) oscillator.frequency.exponentialRampToValueAtTime(endFrequency, start + duration);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(sound === 'complete' ? .1 : sound === 'tick' ? .035 : .065, start + .006);
      gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
      oscillator.connect(gain); gain.connect(context.destination);
      oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
      oscillator.start(start); oscillator.stop(start + duration + .01);
    }
  } catch { /* Muted/unsupported audio is harmless. */ }
}
export function isSound(value: string): value is Sound { return Object.hasOwn(notes, value); }
