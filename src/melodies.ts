// Melodies, all public domain. A phrase is written as "NOTE:beats", beats defaulting to 1.

export type Note = { name: string; beats: number };

export type Melody = {
  id: string;
  title: string;
  by: string;
  level: 'Beginner' | 'Easy' | 'Medium' | 'Tricky';
  color: string;
  dark: string;
  emoji: string;
  bpm: number;
  /** The whole song, phrase by phrase, in order. */
  phrases: Note[][];
  /** Which phrases each lesson teaches. A final "Full song" lesson is added after these. */
  lessons: number[][];
};

const p = (s: string): Note[] =>
  s
    .trim()
    .split(/\s+/)
    .map((tok) => {
      const [name, beats] = tok.split(':');
      return { name: name ?? 'C4', beats: beats ? Number(beats) : 1 };
    });

export const MELODIES: Melody[] = [
  {
    id: 'mary',
    title: 'Mary Had a Little Lamb',
    by: 'Traditional, 1830s',
    level: 'Beginner',
    color: '#58cc8b',
    dark: '#3a9e66',
    emoji: '🐑',
    bpm: 112,
    phrases: [
      p('E4 D4 C4 D4 E4 E4 E4:2'),
      p('D4 D4 D4:2 E4 G4 G4:2'),
      p('E4 D4 C4 D4 E4 E4 E4 E4'),
      p('D4 D4 E4 D4 C4:4'),
    ],
    lessons: [[0, 1], [2, 3]],
  },
  {
    id: 'twinkle',
    title: 'Twinkle Twinkle Little Star',
    by: 'French folk tune, 1761',
    level: 'Beginner',
    color: '#4fb3f6',
    dark: '#2a87c7',
    emoji: '⭐',
    bpm: 104,
    phrases: [
      p('C4 C4 G4 G4 A4 A4 G4:2'),
      p('F4 F4 E4 E4 D4 D4 C4:2'),
      p('G4 G4 F4 F4 E4 E4 D4:2'),
      p('G4 G4 F4 F4 E4 E4 D4:2'),
      p('C4 C4 G4 G4 A4 A4 G4:2'),
      p('F4 F4 E4 E4 D4 D4 C4:2'),
    ],
    lessons: [[0, 1], [2, 3]],
  },
  {
    id: 'jingle',
    title: 'Jingle Bells',
    by: 'James Lord Pierpont, 1857',
    level: 'Easy',
    color: '#ff6b6b',
    dark: '#d14646',
    emoji: '🔔',
    bpm: 150,
    phrases: [
      p('E4 E4 E4:2 E4 E4 E4:2'),
      p('E4 G4 C4:1.5 D4:.5 E4:4'),
      p('F4 F4 F4:1.5 F4:.5 F4 E4 E4 E4:.5 E4:.5'),
      p('E4 D4 D4 E4 D4:2 G4:2'),
      p('E4 E4 E4:2 E4 E4 E4:2'),
      p('E4 G4 C4:1.5 D4:.5 E4:4'),
      p('F4 F4 F4:1.5 F4:.5 F4 E4 E4 E4:.5 E4:.5'),
      p('G4 G4 F4 D4 C4:4'),
    ],
    lessons: [[0, 1], [2, 3], [6, 7]],
  },
  {
    id: 'ode',
    title: 'Ode to Joy',
    by: 'Ludwig van Beethoven, 1824',
    level: 'Easy',
    color: '#ffb347',
    dark: '#d68a1f',
    emoji: '🎻',
    bpm: 116,
    phrases: [
      p('E4 E4 F4 G4 G4 F4 E4 D4'),
      p('C4 C4 D4 E4 E4:1.5 D4:.5 D4:2'),
      p('E4 E4 F4 G4 G4 F4 E4 D4'),
      p('C4 C4 D4 E4 D4:1.5 C4:.5 C4:2'),
    ],
    lessons: [[0, 1], [3]],
  },
  {
    id: 'silent',
    title: 'Silent Night',
    by: 'Franz Xaver Gruber, 1818',
    level: 'Medium',
    color: '#9b7bff',
    dark: '#7052d6',
    emoji: '🌙',
    bpm: 96,
    phrases: [
      p('G4:1.5 A4:.5 G4 E4:3 G4:1.5 A4:.5 G4 E4:3'),
      p('D5:2 D5 B4:3 C5:2 C5 G4:3'),
      p('A4:2 A4 C5:1.5 B4:.5 A4 G4:1.5 A4:.5 G4 E4:3'),
      p('A4:2 A4 C5:1.5 B4:.5 A4 G4:1.5 A4:.5 G4 E4:3'),
      p('D5:2 D5 F5:1.5 D5:.5 B4 C5:3 E5:3'),
      p('C5:1.5 G4:.5 E4 G4:1.5 F4:.5 D4 C4:6'),
    ],
    lessons: [[0, 1], [2], [4, 5]],
  },
  {
    id: 'elise',
    title: 'Für Elise (opening)',
    by: 'Ludwig van Beethoven, 1810',
    level: 'Tricky',
    color: '#ff7eb6',
    dark: '#d6518e',
    emoji: '🎀',
    bpm: 72,
    phrases: [
      p('E5:.5 D#5:.5 E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 A4:1.5'),
      p('C4:.5 E4:.5 A4:.5 B4:1.5'),
      p('E4:.5 G#4:.5 B4:.5 C5:1.5'),
      p('E4:.5 E5:.5 D#5:.5 E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 A4:1.5'),
      p('C4:.5 E4:.5 A4:.5 B4:1.5'),
      p('E4:.5 C5:.5 B4:.5 A4:2'),
    ],
    lessons: [[0, 1], [2, 3], [4, 5]],
  },
];

export const letter = (name: string): string => name.replace(/\d/g, '').replace('#', '♯');

export const NOTE_COLORS: Record<string, string> = {
  C: '#ff5d5d',
  D: '#ff9f43',
  E: '#f6c90e',
  F: '#3ecf6e',
  G: '#20c5c5',
  A: '#4b8bff',
  B: '#a66bff',
};

export const noteColor = (name: string): string => NOTE_COLORS[name.charAt(0)] ?? '#999';

const SEMI: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function midi(name: string): number {
  const m = /^([A-G])(#?)(\d)$/.exec(name);
  if (!m) throw new Error(`Bad note ${name}`);
  return 12 * (Number(m[3]) + 1) + (SEMI[m[1] ?? 'C'] ?? 0) + (m[2] ? 1 : 0);
}

export const freq = (name: string): number => 440 * Math.pow(2, (midi(name) - 69) / 12);
