// A small synthesized piano and a few interface sounds. No samples, all Web Audio.
import { freq, type Note } from './melodies';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;

function audio(): { ctx: AudioContext; out: GainNode } {
  if (!ctx || !master) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.55;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp).connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return { ctx, out: master };
}

export function unlockAudio(): void {
  audio();
}

/** A plucked, piano-ish tone: a few partials with a quick hammer and a long decay. */
/** Plays one note. The returned function cuts it short, even when it was scheduled for later. */
export function playNote(name: string, seconds = 1.4, when = 0): () => void {
  const { ctx: c, out } = audio();
  const oscs: OscillatorNode[] = [];
  const f = freq(name);
  const t = c.currentTime + when;
  const decay = Math.max(0.6, seconds * (1.6 - f / 1400));

  const bus = c.createGain();
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(Math.min(9000, f * 9), t);
  lp.frequency.exponentialRampToValueAtTime(Math.max(400, f * 2), t + decay);
  bus.connect(lp).connect(out);

  bus.gain.setValueAtTime(0.0001, t);
  bus.gain.exponentialRampToValueAtTime(0.5, t + 0.006);
  bus.gain.exponentialRampToValueAtTime(0.18, t + 0.25);
  bus.gain.exponentialRampToValueAtTime(0.0001, t + decay);

  const partials: [number, number, OscillatorType][] = [
    [1, 1, 'triangle'],
    [2, 0.35, 'sine'],
    [3, 0.14, 'sine'],
    [4.02, 0.06, 'sine'],
  ];
  for (const [mult, amp, type] of partials) {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.value = f * mult;
    o.detune.value = (Math.random() - 0.5) * 4;
    g.gain.value = amp;
    o.connect(g).connect(bus);
    o.start(t);
    o.stop(t + decay + 0.05);
    oscs.push(o);
  }

  return () => {
    const now = c.currentTime;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setValueAtTime(0, now);
    for (const o of oscs) {
      try {
        o.stop(now);
      } catch {
        // Already stopped by its own schedule.
      }
    }
  };
}

type Stop = () => void;

/** Plays a phrase; onNote fires as each note sounds. Returns a function that stops it. */
export function playSequence(
  notes: Note[],
  bpm: number,
  onNote?: (i: number) => void,
  onDone?: () => void,
  slow = 1,
): Stop {
  const beat = (60 / bpm) * slow;
  const timers: number[] = [];
  const cuts: (() => void)[] = [];
  let t = 0.08;
  notes.forEach((n, i) => {
    cuts.push(playNote(n.name, Math.max(0.5, n.beats * beat * 1.4), t));
    timers.push(window.setTimeout(() => onNote?.(i), t * 1000));
    t += n.beats * beat;
  });
  timers.push(window.setTimeout(() => onDone?.(), t * 1000 + 150));
  return () => {
    timers.forEach((id) => clearTimeout(id));
    cuts.forEach((cut) => cut());
  };
}

function blip(freqs: number[], step: number, type: OscillatorType, vol: number): void {
  const { ctx: c, out } = audio();
  freqs.forEach((f, i) => {
    const t = c.currentTime + i * step;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + step * 2.2);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + step * 2.5);
  });
}

export const sfx = {
  correct: () => blip([784, 1175], 0.09, 'sine', 0.25),
  wrong: () => blip([196, 147], 0.12, 'square', 0.08),
  fanfare: () => blip([523, 659, 784, 1047, 784, 1047], 0.11, 'triangle', 0.22),
  heart: () => blip([330, 247, 196], 0.1, 'sawtooth', 0.06),
};
