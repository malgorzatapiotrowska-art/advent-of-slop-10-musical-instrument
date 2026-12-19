// A real MIDI keyboard, through the Web MIDI API. Nothing is asked for until the learner presses the connect button.
// Note-on messages become note names as the rest of the page writes them ("C#4"). Note-off and other messages are ignored.

export type MidiState =
  | { kind: 'unsupported' }
  | { kind: 'off' }
  | { kind: 'denied' }
  | { kind: 'ready'; devices: string[] };

type NoteListener = (name: string) => void;
type StateListener = (s: MidiState) => void;

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
/** MIDI note numbers of A0 to C8, the whole range of an 88-key piano. Anything else is not a piano key. */
const LOWEST = 21;
const HIGHEST = 108;

const noteListeners = new Set<NoteListener>();
const stateListeners = new Set<StateListener>();
let access: MIDIAccess | null = null;
let state: MidiState = typeof navigator !== 'undefined' && typeof navigator.requestMIDIAccess === 'function'
  ? { kind: 'off' }
  : { kind: 'unsupported' };

/** "C#4" for MIDI note 61: octave 4 starts at C4 = 60, the same names as in melodies.ts. */
export function midiName(n: number): string {
  return `${NAMES[n % 12]}${Math.floor(n / 12) - 1}`;
}

export function onMidiNote(fn: NoteListener): () => void {
  noteListeners.add(fn);
  return () => noteListeners.delete(fn);
}

function onMidiState(fn: StateListener): () => void {
  stateListeners.add(fn);
  return () => stateListeners.delete(fn);
}

function setState(s: MidiState): void {
  state = s;
  for (const fn of stateListeners) fn(s);
}

function onMessage(e: MIDIMessageEvent): void {
  const data = e.data;
  if (!data || data.length < 3) return;
  const status = data[0] ?? 0;
  const note = data[1] ?? 0;
  const velocity = data[2] ?? 0;
  // A note-on with velocity 0 is a note-off, and only note-on starts a sound.
  if ((status & 0xf0) !== 0x90 || velocity === 0) return;
  if (note < LOWEST || note > HIGHEST) return;
  const name = midiName(note);
  for (const fn of noteListeners) fn(name);
}

function attach(): void {
  if (!access) return;
  const devices: string[] = [];
  for (const input of access.inputs.values()) {
    input.onmidimessage = onMessage;
    if (input.state === 'connected') devices.push(input.name ?? 'MIDI keyboard');
  }
  setState({ kind: 'ready', devices });
}

/** Asks the browser for MIDI access, once. Call it from a click: browsers show a permission prompt for it. */
export async function connectMidi(): Promise<void> {
  if (state.kind === 'unsupported' || access) return;
  try {
    access = await navigator.requestMIDIAccess({ sysex: false });
  } catch {
    setState({ kind: 'denied' });
    return;
  }
  access.onstatechange = () => attach();
  attach();
}

function label(s: MidiState): string {
  switch (s.kind) {
    case 'unsupported':
      return '🎛 MIDI is not supported in this browser';
    case 'off':
      return '🎛 Connect a MIDI keyboard';
    case 'denied':
      return '🎛 MIDI access was refused';
    case 'ready':
      return s.devices.length ? `🎛 ${s.devices.join(', ')}` : '🎛 MIDI on, no keyboard found yet';
  }
}

/** Tries to connect on its own after a delay, unless the browser has no MIDI or access was refused before. */
export function connectMidiLater(ms = 3000): void {
  window.setTimeout(() => {
    if (state.kind === 'off') void connectMidi();
  }, ms);
}

/** A button that connects a MIDI keyboard and shows what is connected. */
export function midiButton(): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn ghost midi-btn';
  const paint = (s: MidiState): void => {
    b.textContent = label(s);
    b.disabled = s.kind === 'unsupported';
  };
  // Stop listening once the button has left the page (the screen was changed).
  const off = onMidiState((s) => {
    if (b.isConnected) paint(s);
    else off();
  });
  paint(state);
  b.addEventListener('click', () => void connectMidi());
  return b;
}
