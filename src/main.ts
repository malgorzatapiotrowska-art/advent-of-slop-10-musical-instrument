import './style.css';
import '@fontsource-variable/nunito';
import { playSequence, sfx, unlockAudio } from './audio';
import { mascot, type Mood } from './mascot';
import { letter, MELODIES, noteColor, type Melody, type Note } from './melodies';
import { judge } from './judge';
import { connectMidiLater, midiButton } from './midi';
import { Piano } from './piano';

const app = document.querySelector<HTMLElement>('#app');
if (app === null) throw new Error('Missing #app in index.html');
const root: HTMLElement = app;

// A MIDI keyboard that is plugged in gets connected by itself, three seconds after the page opens.
connectMidiLater(3000);

// ---------- saved progress (per browser, best effort) ----------

type Save = { done: Record<string, number[]>; xp: number; streak: number; last: string };
const KEY = 'keystreak-v1';
function load(): Save {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { done: {}, xp: 0, streak: 0, last: '', ...(JSON.parse(raw) as Partial<Save>) };
  } catch {
    /* storage unavailable */
  }
  return { done: {}, xp: 0, streak: 0, last: '' };
}
const save = load();
function persist(): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    /* ignore */
  }
}
const dayKey = (d: Date): string => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
function bumpStreak(): void {
  const today = dayKey(new Date());
  if (save.last === today) return;
  const y = new Date();
  y.setDate(y.getDate() - 1);
  save.streak = save.last === dayKey(y) ? save.streak + 1 : 1;
  save.last = today;
}
const lessonCount = (m: Melody): number => m.lessons.length + 1;
const isDone = (m: Melody, i: number): boolean => (save.done[m.id] ?? []).includes(i);
const isOpen = (m: Melody, i: number): boolean => i === 0 || isDone(m, i - 1) || isDone(m, i);

// ---------- helpers ----------

const pick = <T>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)] as T;
const shuffle = <T>(xs: T[]): T[] => {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j] as T, a[i] as T];
  }
  return a;
};
const h = (html: string): HTMLElement => {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild as HTMLElement;
};
const sig = (ns: Note[]): string => ns.map((n) => n.name).join(' ');
const WHITE_ORDER = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5'];

const PRAISE = ['Perfect!', 'Amazing!', 'Nailed it!', 'Beautiful!', 'Bravo!', 'Encore!', 'Magnifico!'];
const OKAY = ['Got there!', 'Nice save!', 'Close enough to clap', 'Almost flawless'];

// ---------- exercises ----------

type PlayEx = { kind: 'guided' | 'memory' | 'perform'; notes: Note[]; title: string; say: string };
type PickEx = { kind: 'pick'; notes: Note[]; options: Note[][]; answer: number; title: string; say: string };
type FindEx = { kind: 'find'; target: string; title: string; say: string };
type Ex = PlayEx | PickEx | FindEx;

function variants(notes: Note[]): Note[][] {
  const seen = new Set([sig(notes)]);
  const out: Note[][] = [];
  for (let tries = 0; tries < 80 && out.length < 2; tries++) {
    const v = notes.map((n) => ({ ...n }));
    const r = Math.random();
    if (r < 0.45) {
      const i = Math.floor(Math.random() * (v.length - 1));
      const a = v[i];
      const b = v[i + 1];
      if (a && b) [a.name, b.name] = [b.name, a.name];
    } else {
      const i = Math.floor(Math.random() * v.length);
      const n = v[i];
      if (n) {
        const w = WHITE_ORDER.indexOf(n.name.replace('#', ''));
        const nn = WHITE_ORDER[Math.min(WHITE_ORDER.length - 1, Math.max(0, w + (Math.random() < 0.5 ? -1 : 1) * (r < 0.8 ? 1 : 2)))];
        if (nn) n.name = nn;
      }
    }
    if (!seen.has(sig(v))) {
      seen.add(sig(v));
      out.push(v);
    }
  }
  return out;
}

function pickEx(notes: Note[]): PickEx {
  const opts = shuffle([notes, ...variants(notes)]);
  return {
    kind: 'pick',
    notes,
    options: opts,
    answer: opts.indexOf(notes),
    title: 'Which one did you hear?',
    say: 'Ears on! Listen closely.',
  };
}

function findEx(phrase: Note[]): FindEx {
  const target = pick([...new Set(phrase.map((n) => n.name))]);
  return { kind: 'find', target, title: `Find the note ${letter(target)}`, say: pick(['Where does this one live?', 'Point me to it!', 'Tap the matching key.']) };
}

function buildLesson(m: Melody, li: number): Ex[] {
  if (li >= m.lessons.length) {
    const all = m.phrases.flat();
    return [
      { kind: 'guided', notes: all, title: 'Play the whole song, follow the glow', say: "Here's the full thing. Follow my lead!" },
      { kind: 'perform', notes: all, title: 'Showtime! The whole song, from memory', say: 'Colours are your cheat sheet. You got this.' },
    ];
  }
  const idx = m.lessons[li] ?? [];
  const phrases = idx.map((i) => m.phrases[i] ?? []);
  const exs: Ex[] = [];
  phrases.forEach((ph, k) => {
    if (k === 0) exs.push(findEx(ph));
    exs.push({ kind: 'guided', notes: ph, title: 'Listen, then play it back', say: pick(['Watch the keys light up, then copy me!', 'First I play, then you play.', 'Follow the glowing key.']) });
    if (k > 0) exs.push(findEx(ph));
    exs.push({ kind: 'memory', notes: ph, title: 'Now from memory', say: pick(['No glow this time. The colours match the keys!', 'Can you remember it?', 'Your turn, solo!']) });
    if (k === 0) exs.push(pickEx(ph));
  });
  if (phrases.length > 1) {
    exs.push({ kind: 'memory', notes: phrases.flat(), title: 'Put it all together', say: 'Both bits, back to back. Go!' });
  } else {
    exs.push(pickEx(phrases[0] ?? []));
  }
  return exs;
}

// ---------- shared bits ----------

function bubbles(notes: Note[], mode: 'letters' | 'colors'): HTMLElement {
  const row = h(`<div class="bubbles ${notes.length > 16 ? 'compact' : ''}"></div>`);
  notes.forEach((n) => {
    const b = h(`<span class="bub"></span>`);
    b.style.setProperty('--nc', noteColor(n.name));
    b.textContent = mode === 'letters' ? letter(n.name) : '';
    if (mode === 'colors') b.classList.add('mystery');
    if (n.beats >= 2) b.classList.add('long');
    if (n.beats < 1) b.classList.add('short');
    row.append(b);
  });
  return row;
}

function staff(note: string): string {
  const L = 'CDEFGAB';
  const step = Number(note.slice(-1)) * 7 + L.indexOf(note.charAt(0));
  const gap = 14;
  const bottom = 100;
  const y = bottom - (step - 30) * (gap / 2);
  const lines = [0, 1, 2, 3, 4].map((i) => `<line x1="20" x2="250" y1="${bottom - i * gap}" y2="${bottom - i * gap}"/>`).join('');
  let ledgers = '';
  for (let s = 28; s >= step; s -= 2) ledgers += `<line x1="148" x2="182" y1="${bottom - (s - 30) * (gap / 2)}" y2="${bottom - (s - 30) * (gap / 2)}"/>`;
  for (let s = 40; s <= step; s += 2) ledgers += `<line x1="148" x2="182" y1="${bottom - (s - 30) * (gap / 2)}" y2="${bottom - (s - 30) * (gap / 2)}"/>`;
  const sharp = note.includes('#') ? `<text x="128" y="${y + 8}" class="acc">♯</text>` : '';
  const stemUp = step < 34;
  const stem = stemUp ? `<line class="stem" x1="174" x2="174" y1="${y}" y2="${y - 42}"/>` : `<line class="stem" x1="156" x2="156" y1="${y}" y2="${y + 42}"/>`;
  return `<svg class="staff" viewBox="0 0 270 140" aria-label="${note} on a treble staff">
    <g class="lines">${lines}${ledgers}</g>
    <text x="22" y="${bottom + 9}" class="clef">𝄞</text>
    ${sharp}
    <ellipse cx="165" cy="${y}" rx="10" ry="7.5" transform="rotate(-20 165 ${y})" fill="${noteColor(note)}" stroke="#2b1d3a" stroke-width="2"/>
    ${stem}
  </svg>`;
}

function confetti(): void {
  const box = h('<div class="confetti"></div>');
  const colors = Object.values({ a: '#ff5d5d', b: '#ffb347', c: '#f6c90e', d: '#3ecf6e', e: '#4b8bff', f: '#a66bff', g: '#ff7eb6' });
  for (let i = 0; i < 90; i++) {
    const c = h('<i></i>');
    c.style.left = `${Math.random() * 100}%`;
    c.style.background = pick(colors);
    c.style.animationDelay = `${Math.random() * 0.6}s`;
    c.style.animationDuration = `${2 + Math.random() * 1.5}s`;
    c.style.setProperty('--r', `${Math.random() * 720 - 360}deg`);
    c.style.setProperty('--x', `${Math.random() * 200 - 100}px`);
    box.append(c);
  }
  document.body.append(box);
  window.setTimeout(() => box.remove(), 4200);
}

function header(): string {
  return `<header class="topbar">
    <div class="brand">${mascot('happy', 34)}<span>keystreak</span></div>
    <div class="stats">
      <span class="stat streak ${save.streak ? 'lit' : ''}" title="Day streak">🔥 ${save.streak}</span>
      <span class="stat xp" title="Total XP">💎 ${save.xp}</span>
    </div>
  </header>`;
}

// ---------- home: the path ----------

let stopPreview: (() => void) | null = null;

function home(scrollTo?: string): void {
  stopPreview?.();
  root.innerHTML = '';
  root.className = 'home';
  root.append(h(header()));
  root.append(midiButton());
  const intro = h(`<section class="hello">
      <div class="bubble-say">Hi, I'm <b>Quaver</b>! Pick a song and I'll teach it to you, a few notes at a time.</div>
      ${mascot('cheer', 88)}
    </section>`);
  root.append(intro);

  let nextFound = false;
  MELODIES.forEach((m, ui) => {
    const unit = h(`<section class="unit" id="u-${m.id}" style="--uc:${m.color};--ud:${m.dark}">
      <div class="unit-head">
        <div>
          <div class="unit-tag">Unit ${ui + 1} · ${m.level}</div>
          <h2>${m.emoji} ${m.title}</h2>
          <div class="unit-by">${m.by}</div>
        </div>
        <button class="hear" type="button" aria-label="Hear ${m.title}">▶ Hear it</button>
      </div>
      <div class="path"></div>
    </section>`);
    const hear = unit.querySelector<HTMLButtonElement>('.hear');
    hear?.addEventListener('click', () => {
      unlockAudio();
      const playing = hear.classList.contains('on');
      stopPreview?.();
      document.querySelectorAll('.hear.on').forEach((b) => {
        b.classList.remove('on');
        b.textContent = '▶ Hear it';
      });
      if (playing) return;
      hear.classList.add('on');
      hear.textContent = '■ Stop';
      stopPreview = playSequence(m.phrases.flat(), m.bpm, undefined, () => {
        hear.classList.remove('on');
        hear.textContent = '▶ Hear it';
      });
    });
    const path = unit.querySelector<HTMLElement>('.path');
    const n = lessonCount(m);
    for (let i = 0; i < n; i++) {
      const done = isDone(m, i);
      const open = isOpen(m, i);
      const final = i === n - 1;
      const isNext = open && !done && !nextFound;
      if (isNext) nextFound = true;
      const offset = Math.sin((i + ui) * 1.3) * 70;
      const node = h(`<div class="node-wrap" style="--off:${offset}px">
        ${isNext ? '<div class="start-tip">START</div>' : ''}
        <button type="button" class="node ${done ? 'done' : ''} ${open ? 'open' : 'locked'} ${isNext ? 'next' : ''} ${final ? 'final' : ''}"
          aria-label="${final ? 'Full song' : `Lesson ${i + 1}`}${done ? ', done' : open ? '' : ', locked'}">
          ${done ? '✓' : final ? '🏆' : open ? '♪' : '🔒'}
        </button>
        <div class="node-label">${final ? 'Full song' : `Lesson ${i + 1}`}</div>
        ${isNext ? `<div class="path-mascot" style="--side:${offset > 0 ? -1 : 1}">${mascot('happy', 64)}</div>` : ''}
      </div>`);
      node.querySelector('button')?.addEventListener('click', () => {
        if (!open) {
          node.classList.remove('nope');
          void node.offsetWidth;
          node.classList.add('nope');
          return;
        }
        unlockAudio();
        new Lesson(m, i).start();
      });
      path?.append(node);
    }
    root.append(unit);
  });

  const free = h(`<section class="free"><button type="button" class="btn ghost">🎹 Free play</button>
    <p class="tiny">Keyboard works too: <kbd>A</kbd>–<kbd>'</kbd> for white keys, <kbd>W</kbd> <kbd>E</kbd> <kbd>T</kbd> <kbd>Y</kbd> <kbd>U</kbd> <kbd>O</kbd> <kbd>P</kbd> for black.</p></section>`);
  free.querySelector('button')?.addEventListener('click', () => {
    unlockAudio();
    freePlay();
  });
  root.append(free);

  if (scrollTo) document.getElementById(`u-${scrollTo}`)?.scrollIntoView({ block: 'start' });
  else window.scrollTo(0, 0);
}

function freePlay(): void {
  root.innerHTML = '';
  root.className = 'lesson-mode';
  const wrap = h(`<div class="lesson">
    <header class="ltop"><button class="x" type="button" aria-label="Back">✕</button><div class="ltitle">Free play</div><span></span></header>
    <section class="stage"><div class="coach">${mascot('wow', 90)}<div class="bubble-say">Go wild! I'll show what you play.</div></div><div class="trail"></div></section>
    <div class="pianowrap"></div>
  </div>`);
  const piano = new Piano();
  wrap.querySelector('.pianowrap')?.append(piano.el);
  wrap.querySelector('.ltop')?.after(midiButton());
  wrap.querySelector('.pianowrap')?.append(midiButton());
  const trail = wrap.querySelector<HTMLElement>('.trail');
  piano.onPlay = (note) => {
    const b = h(`<span class="bub pop"></span>`);
    b.style.setProperty('--nc', noteColor(note));
    b.textContent = letter(note);
    trail?.append(b);
    while (trail && trail.children.length > 24) trail.firstElementChild?.remove();
  };
  wrap.querySelector('.x')?.addEventListener('click', () => {
    piano.destroy();
    home();
  });
  root.append(wrap);
  window.scrollTo(0, 0);
}

// ---------- a lesson ----------

class Lesson {
  private queue: Ex[];
  private i = 0;
  private total: number;
  private hearts = 5;
  private exMistakes = 0;
  private mistakes = 0;
  private attempts = 0;
  private xp = 0;
  private started = Date.now();
  private piano = new Piano();
  private el!: HTMLElement;
  private stage!: HTMLElement;
  private foot!: HTMLElement;
  private stop: (() => void) | null = null;
  private requeued = new Set<Ex>();
  private onEnter = (e: KeyboardEvent): void => {
    if (e.key !== 'Enter') return;
    const b = this.foot?.querySelector<HTMLButtonElement>('.btn');
    if (b && !b.disabled) {
      e.preventDefault();
      b.click();
    }
  };

  constructor(
    private m: Melody,
    private li: number,
  ) {
    this.queue = buildLesson(m, li);
    this.total = this.queue.length;
  }

  start(): void {
    stopPreview?.();
    root.innerHTML = '';
    root.className = 'lesson-mode';
    const final = this.li >= this.m.lessons.length;
    this.el = h(`<div class="lesson" style="--uc:${this.m.color};--ud:${this.m.dark}">
      <header class="ltop">
        <button class="x" type="button" aria-label="Quit lesson">✕</button>
        <div class="bar"><div class="fill"></div></div>
        <div class="hearts" aria-label="Hearts">❤️ <b>5</b></div>
      </header>
      <div class="lsub">${this.m.emoji} ${this.m.title} · ${final ? 'Full song' : `Lesson ${this.li + 1}`}</div>
      <section class="stage"></section>
      <div class="pianowrap"></div>
      <footer class="lfoot"><div class="msg"></div><button class="btn" type="button">Check</button></footer>
    </div>`);
    this.stage = this.el.querySelector('.stage') as HTMLElement;
    this.foot = this.el.querySelector('.lfoot') as HTMLElement;
    this.el.querySelector('.pianowrap')?.append(this.piano.el);
    // Playing a key stops whatever the lesson is playing by itself (the demo of a phrase).
    this.piano.onPress = () => {
      this.stop?.();
      this.stop = null;
    };
    this.el.querySelector('.x')?.addEventListener('click', () => this.quit());
    window.addEventListener('keydown', this.onEnter);
    root.append(this.el);
    window.scrollTo(0, 0);
    this.show();
  }

  private cleanup(): void {
    this.stop?.();
    this.piano.destroy();
    window.removeEventListener('keydown', this.onEnter);
  }

  private quit(): void {
    this.cleanup();
    home(this.m.id);
  }

  private progress(): void {
    const fill = this.el.querySelector<HTMLElement>('.fill');
    if (fill) fill.style.width = `${(this.i / Math.max(this.total, this.queue.length)) * 100}%`;
    const hb = this.el.querySelector('.hearts b');
    if (hb) hb.textContent = String(this.hearts);
  }

  private coach(mood: Mood, say: string): string {
    return `<div class="coach">${mascot(mood, 84)}<div class="bubble-say">${say}</div></div>`;
  }

  private setCoach(mood: Mood, say: string): void {
    const c = this.stage.querySelector('.coach');
    if (c) c.outerHTML = this.coach(mood, say);
  }

  private footer(state: 'idle' | 'good' | 'okay' | 'bad', msg: string, label: string, enabled: boolean, onClick: () => void): void {
    this.foot.className = `lfoot ${state}`;
    const m = this.foot.querySelector('.msg') as HTMLElement;
    m.innerHTML = msg;
    const old = this.foot.querySelector('.btn') as HTMLButtonElement;
    const b = old.cloneNode(true) as HTMLButtonElement;
    old.replaceWith(b);
    b.textContent = label;
    b.disabled = !enabled;
    b.addEventListener('click', onClick);
  }

  private loseHeart(): void {
    this.hearts--;
    this.mistakes++;
    this.exMistakes++;
    sfx.heart();
    const hs = this.el.querySelector('.hearts');
    hs?.classList.remove('hit');
    void (hs as HTMLElement | null)?.offsetWidth;
    hs?.classList.add('hit');
    this.progress();
  }

  private show(): void {
    this.stop?.();
    this.stop = null;
    this.piano.hint(null);
    this.piano.enabled = true;
    this.exMistakes = 0;
    this.progress();
    const ex = this.queue[this.i];
    if (!ex) return this.finish();
    this.stage.innerHTML = '';
    this.stage.className = `stage ex-${ex.kind}`;
    this.el.classList.toggle('no-piano', ex.kind === 'pick');
    if (ex.kind === 'pick') this.showPick(ex);
    else if (ex.kind === 'find') this.showFind(ex);
    else this.showPlay(ex);
  }

  private next(): void {
    this.i++;
    if (this.hearts <= 0) return this.outOfHearts();
    this.show();
  }

  private requeue(ex: Ex): void {
    if (this.requeued.has(ex)) return;
    this.requeued.add(ex);
    if (ex.kind === 'pick') this.queue.push(pickEx(ex.notes));
    else this.queue.push(ex);
  }

  // --- play a phrase ---
  private showPlay(ex: PlayEx): void {
    const guided = ex.kind === 'guided';
    const notes = ex.notes;
    this.stage.append(h(`<h1 class="q">${ex.title}</h1>`));
    this.stage.append(h(this.coach(guided ? 'happy' : 'think', ex.say)));
    const row = bubbles(notes, guided ? 'letters' : 'colors');
    this.stage.append(row);
    const tools = h(`<div class="tools">
      <button type="button" class="tool listen">🔊 ${guided ? 'Watch again' : 'Listen'}</button>
      <button type="button" class="tool slow">🐢 Slow</button>
      ${guided ? '' : '<button type="button" class="tool hintb">💡 Hint</button>'}
    </div>`);
    this.stage.append(tools);
    const bubs = [...row.querySelectorAll<HTMLElement>('.bub')];
    let pos = 0;
    let demoing = false;
    let hinted = false;

    const mark = (): void => {
      bubs.forEach((b, i) => {
        b.classList.toggle('hit', i < pos);
        b.classList.toggle('cur', i === pos && !demoing);
        if (i < pos && !guided) b.textContent = letter(notes[i]?.name ?? '');
      });
      bubs[pos]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      this.piano.hint(guided && !demoing ? (notes[pos]?.name ?? null) : null);
    };

    const demo = (slow: number, glow: boolean): void => {
      this.stop?.();
      demoing = true;
      mark();
      bubs.forEach((b) => b.classList.remove('demo'));
      this.stop = playSequence(
        notes,
        this.m.bpm,
        (i) => {
          bubs.forEach((b, k) => b.classList.toggle('demo', k === i));
          if (glow) this.piano.flash(notes[i]?.name ?? '', 'lit', 260);
        },
        () => {
          demoing = false;
          this.piano.enabled = true;
          bubs.forEach((b) => b.classList.remove('demo'));
          mark();
        },
        slow,
      );
    };

    tools.querySelector('.listen')?.addEventListener('click', () => demo(1, guided));
    tools.querySelector('.slow')?.addEventListener('click', () => demo(1.8, guided));
    tools.querySelector('.hintb')?.addEventListener('click', () => {
      if (demoing) return;
      hinted = true;
      const n = notes[pos]?.name;
      if (n) {
        this.piano.hint(n);
        window.setTimeout(() => this.piano.hint(null), 900);
      }
    });

    this.footer('idle', guided ? 'Play the glowing keys' : `${notes.length} notes to go`, 'Check', false, () => {});
    if (guided) demo(1, true);
    else if (ex.kind === 'memory') demo(1, false);
    else mark();

    // A key pressed while the demo sounds stops it and counts, like any other press.
    const stopDemo = (): void => {
      this.stop?.();
      this.stop = null;
      demoing = false;
      bubs.forEach((b) => b.classList.remove('demo'));
      mark();
    };

    this.piano.onPlay = (note) => {
      let v = judge(note, notes[pos]?.name, demoing, pos >= notes.length);
      if (v === 'interrupt') {
        stopDemo();
        v = judge(note, notes[pos]?.name, false, pos >= notes.length);
      }
      if (v === 'ignore') return;
      this.attempts++;
      if (v === 'hit') {
        this.piano.mark(note, 'good');
        pos++;
        mark();
        const left = notes.length - pos;
        if (left > 0) {
          (this.foot.querySelector('.msg') as HTMLElement).textContent = `${left} note${left === 1 ? '' : 's'} to go`;
          return;
        }
        this.piano.hint(null);
        const perfect = this.exMistakes === 0 && !hinted;
        this.xp += perfect ? 10 : 5;
        sfx.correct();
        this.setCoach('cheer', pick(['Ooh, music!', 'That was lovely.', 'Chills!', 'More please!']));
        this.footer(
          perfect ? 'good' : 'okay',
          `<b>${perfect ? pick(PRAISE) : pick(OKAY)}</b>${perfect ? '' : `<span>${this.exMistakes} slip${this.exMistakes === 1 ? '' : 's'}${hinted ? ', with hints' : ''}</span>`}`,
          'Continue',
          true,
          () => this.next(),
        );
        this.piano.enabled = false;
      } else {
        this.piano.mark(note, 'bad');
        const b = bubs[pos];
        b?.classList.remove('shake');
        void b?.offsetWidth;
        b?.classList.add('shake');
        if (guided) {
          this.mistakes++;
          this.exMistakes++;
          sfx.wrong();
          this.setCoach('think', `Oops, that was ${letter(note)}. Look for the glow!`);
        } else {
          this.loseHeart();
          this.setCoach('sad', pick([`Not ${letter(note)}... try another!`, 'Ouch, a heart. Keep going!', 'Hmm, match the colour!']));
          if (this.hearts <= 0) {
            this.piano.enabled = false;
            window.setTimeout(() => this.outOfHearts(), 700);
          }
        }
      }
    };
  }

  // --- which phrase did you hear ---
  private showPick(ex: PickEx): void {
    this.stage.append(h(`<h1 class="q">${ex.title}</h1>`));
    this.stage.append(h(this.coach('wow', ex.say)));
    const play = h('<button type="button" class="bigplay" aria-label="Play it">🔊</button>');
    const slow = h('<button type="button" class="tool slow">🐢 Slow</button>');
    const playRow = h('<div class="playrow"></div>');
    playRow.append(play, slow);
    this.stage.append(playRow);
    const listen = (s: number): void => {
      this.stop?.();
      play.classList.add('on');
      this.stop = playSequence(ex.notes, this.m.bpm, undefined, () => play.classList.remove('on'), s);
    };
    play.addEventListener('click', () => listen(1));
    slow.addEventListener('click', () => listen(1.8));
    const opts = h('<div class="options"></div>');
    let chosen = -1;
    ex.options.forEach((o, i) => {
      const b = h(`<button type="button" class="option"><span class="onum">${i + 1}</span></button>`);
      b.append(bubbles(o, 'letters'));
      b.addEventListener('click', () => {
        if (this.foot.classList.contains('good') || this.foot.classList.contains('bad')) return;
        chosen = i;
        opts.querySelectorAll('.option').forEach((x, k) => x.classList.toggle('sel', k === i));
        this.stop?.();
        this.stop = playSequence(o, this.m.bpm * 1.25);
        this.footer('idle', '', 'Check', true, check);
      });
      opts.append(b);
    });
    this.stage.append(opts);
    const check = (): void => {
      this.stop?.();
      this.attempts++;
      const all = [...opts.querySelectorAll('.option')];
      all[ex.answer]?.classList.add('right');
      if (chosen === ex.answer) {
        this.xp += 10;
        sfx.correct();
        this.setCoach('cheer', 'Golden ears!');
        this.footer('good', `<b>${pick(PRAISE)}</b>`, 'Continue', true, () => this.next());
      } else {
        all[chosen]?.classList.add('wrong');
        this.loseHeart();
        this.requeue(ex);
        this.setCoach('sad', "Tricky one! We'll try it again later.");
        this.footer('bad', `<b>Correct answer:</b><span>${ex.options[ex.answer]?.map((n) => letter(n.name)).join(' ')}</span>`, 'Got it', true, () => this.next());
      }
    };
    this.piano.onPlay = () => {};
    this.footer('idle', '', 'Check', false, () => {});
    listen(1);
  }

  // --- find a note on the keyboard ---
  private showFind(ex: FindEx): void {
    this.stage.append(h(`<h1 class="q">${ex.title}</h1>`));
    this.stage.append(h(this.coach('think', ex.say)));
    const card = h(`<div class="findcard">${staff(ex.target)}<div class="bigletter" style="--nc:${noteColor(ex.target)}">${letter(ex.target)}</div></div>`);
    this.stage.append(card);
    let done = false;
    this.footer('idle', 'Tap it on the piano', 'Check', false, () => {});
    this.piano.onPlay = (note) => {
      if (done) return;
      done = true;
      this.attempts++;
      this.piano.enabled = false;
      if (note === ex.target) {
        this.xp += 10;
        sfx.correct();
        this.piano.mark(note, 'good');
        this.setCoach('cheer', `Yes! That's ${letter(note)}.`);
        this.footer('good', `<b>${pick(PRAISE)}</b>`, 'Continue', true, () => this.next());
      } else {
        this.piano.mark(note, 'bad');
        this.loseHeart();
        this.requeue(ex);
        window.setTimeout(() => this.piano.hint(ex.target), 300);
        this.setCoach('sad', `That was ${letter(note)}. ${letter(ex.target)} is glowing now.`);
        this.footer('bad', `<b>Correct answer:</b><span>the glowing key</span>`, 'Got it', true, () => this.next());
      }
    };
  }

  private outOfHearts(): void {
    this.cleanup();
    root.innerHTML = '';
    root.className = 'lesson-mode';
    const el = h(`<div class="result sad">
      ${mascot('sad', 150)}
      <h1>Out of hearts!</h1>
      <p>Every pianist hits wrong notes. Even Beethoven. Probably. Have another go?</p>
      <div class="result-btns"><button type="button" class="btn">Try again</button><button type="button" class="btn ghost">Back to songs</button></div>
    </div>`);
    const [again, back] = [...el.querySelectorAll('button')];
    again?.addEventListener('click', () => new Lesson(this.m, this.li).start());
    back?.addEventListener('click', () => home(this.m.id));
    root.append(el);
  }

  private finish(): void {
    this.cleanup();
    const perfect = this.mistakes === 0;
    const bonus = perfect ? 15 : 5;
    this.xp += bonus;
    const list = save.done[this.m.id] ?? [];
    if (!list.includes(this.li)) list.push(this.li);
    save.done[this.m.id] = list;
    save.xp += this.xp;
    bumpStreak();
    persist();
    const secs = Math.round((Date.now() - this.started) / 1000);
    const acc = Math.max(0, Math.round(((this.attempts - this.mistakes) / Math.max(1, this.attempts)) * 100));
    const final = this.li >= this.m.lessons.length;
    root.innerHTML = '';
    root.className = 'lesson-mode';
    const el = h(`<div class="result" style="--uc:${this.m.color};--ud:${this.m.dark}">
      ${mascot('cheer', 150)}
      <h1>${final ? `You can play ${this.m.title}!` : perfect ? 'Perfect lesson!' : 'Lesson complete!'}</h1>
      <div class="tiles">
        <div class="tile t-xp"><div class="th">XP earned</div><div class="tv">💎 ${this.xp}</div></div>
        <div class="tile t-acc"><div class="th">${perfect ? 'Flawless' : 'Accuracy'}</div><div class="tv">🎯 ${acc}%</div></div>
        <div class="tile t-time"><div class="th">Time</div><div class="tv">⏱ ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}</div></div>
      </div>
      <p class="streakline">🔥 ${save.streak} day streak</p>
      <div class="result-btns"><button type="button" class="btn"><span class="cd"></span><span>Continue</span></button></div>
    </div>`);
    // The full song plays on this screen. Continue, or the countdown, stops it, even if it has not started yet.
    let stopSong: (() => void) | null = null;
    let songTimer = 0;
    const stopAll = (): void => {
      window.clearTimeout(songTimer);
      stopSong?.();
      stopSong = null;
    };
    el.querySelector('.btn')?.addEventListener('click', () => {
      stopAll();
      home(this.m.id);
    });
    root.append(el);
    window.scrollTo(0, 0);
    sfx.fanfare();
    confetti();
    // Continue on its own three seconds later. If the learner pressed it first, the button is gone by then.
    const cont = el.querySelector<HTMLButtonElement>('.btn');
    window.setTimeout(() => {
      if (cont?.isConnected) cont.click();
    }, 3000);
    if (final)
      songTimer = window.setTimeout(() => {
        if (el.isConnected) stopSong = playSequence(this.m.phrases.flat(), this.m.bpm);
      }, 900);
  }
}

home();
