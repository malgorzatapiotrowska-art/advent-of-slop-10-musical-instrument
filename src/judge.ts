// What a key press means in a lesson exercise. Kept apart from the page so it can be tested.

/**
 * - ignore: the phrase is finished, nothing to count.
 * - interrupt: the demo is still sounding; the press stops it and counts as an attempt.
 * - hit: the note the learner must play next.
 * - miss: any other note.
 */
export type Verdict = 'ignore' | 'interrupt' | 'hit' | 'miss';

/**
 * `want` is the note due next, if any. `demoing` is true while the demo plays. `finished` is true once every note is played.
 */
export function judge(note: string, want: string | undefined, demoing: boolean, finished: boolean): Verdict {
  if (finished) return 'ignore';
  if (demoing) return 'interrupt';
  return note === want ? 'hit' : 'miss';
}
