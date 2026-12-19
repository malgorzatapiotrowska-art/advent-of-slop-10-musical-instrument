// An on-screen keyboard, C4 to F5, playable by mouse, touch and computer keys.
import { playNote } from './audio';
import { letter, noteColor } from './melodies';
import { onMidiNote } from './midi';

const WHITES = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5'];
const BLACKS: [string, number][] = [
  ['C#4', 0],
  ['D#4', 1],
  ['F#4', 3],
  ['G#4', 4],
  ['A#4', 5],
  ['C#5', 7],
  ['D#5', 8],
];
const WHITE_KEYS = ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';', "'"];
const BLACK_KEYS = ['w', 'e', 't', 'y', 'u', 'o', 'p'];

export class Piano {
  readonly el: HTMLElement;
  private keys = new Map<string, HTMLElement>();
  private byComputerKey = new Map<string, string>();
  onPlay: (note: string) => void = () => {};
  /** Called on every press, before anything else: the learner is playing, so automatic playback stops. */
  onPress: () => void = () => {};
  enabled = true;
  private offMidi: () => void;

  constructor() {
    this.el = document.createElement('div');
    this.el.className = 'piano';
    WHITES.forEach((n, i) => {
      const k = this.makeKey(n, 'white', WHITE_KEYS[i] ?? '');
      this.el.append(k);
    });
    BLACKS.forEach(([n, after], i) => {
      const k = this.makeKey(n, 'black', BLACK_KEYS[i] ?? '');
      k.style.left = `calc(${((after + 1) / WHITES.length) * 100}% - var(--black-w) / 2)`;
      this.el.append(k);
    });
    window.addEventListener('keydown', this.onKey);
    // A MIDI keyboard plays the piano only while it is on the screen, like the computer keys.
    this.offMidi = onMidiNote((note) => {
      if (document.body.contains(this.el)) this.press(note);
    });
  }

  private makeKey(note: string, kind: 'white' | 'black', ck: string): HTMLElement {
    const k = document.createElement('button');
    k.type = 'button';
    k.className = `key ${kind}`;
    k.dataset.note = note;
    k.setAttribute('aria-label', `${letter(note)} ${note.slice(-1)}`);
    k.style.setProperty('--nc', noteColor(note));
    k.innerHTML = `<span class="kname">${letter(note)}</span><span class="kkey">${ck.toUpperCase()}</span>`;
    k.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.press(note);
    });
    this.keys.set(note, k);
    if (ck) this.byComputerKey.set(ck, note);
    return k;
  }

  private onKey = (e: KeyboardEvent): void => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    const note = this.byComputerKey.get(e.key.toLowerCase());
    if (!note || !document.body.contains(this.el)) return;
    e.preventDefault();
    this.press(note);
  };

  press(note: string): void {
    this.onPress();
    playNote(note);
    this.flash(note);
    if (this.enabled) this.onPlay(note);
  }

  flash(note: string, cls = 'down', ms = 220): void {
    const k = this.keys.get(note);
    if (!k) return;
    k.classList.remove(cls);
    void k.offsetWidth;
    k.classList.add(cls);
    window.setTimeout(() => k.classList.remove(cls), ms);
  }

  /** Glow on the key the learner should press next, or none. */
  hint(note: string | null): void {
    for (const [n, k] of this.keys) k.classList.toggle('next', n === note);
  }

  mark(note: string, cls: 'good' | 'bad'): void {
    this.flash(note, cls, 450);
  }

  destroy(): void {
    window.removeEventListener('keydown', this.onKey);
    this.offMidi();
    this.el.remove();
  }
}
