// Quaver, an eighth note with opinions.
export type Mood = 'happy' | 'cheer' | 'sad' | 'think' | 'wow';

export function mascot(mood: Mood = 'happy', size = 96): string {
  const mouth: Record<Mood, string> = {
    happy: '<path d="M40 79 Q50 88 60 79" stroke="#2b1d3a" stroke-width="3.5" fill="none" stroke-linecap="round"/>',
    cheer: '<path d="M38 77 Q50 94 62 77 Z" fill="#2b1d3a"/><path d="M44 84 Q50 89 56 84" fill="#ff7a8a"/>',
    sad: '<path d="M41 86 Q50 78 59 86" stroke="#2b1d3a" stroke-width="3.5" fill="none" stroke-linecap="round"/>',
    think: '<path d="M43 83 L57 81" stroke="#2b1d3a" stroke-width="3.5" stroke-linecap="round"/>',
    wow: '<ellipse cx="50" cy="83" rx="5" ry="6.5" fill="#2b1d3a"/>',
  };
  const eyes =
    mood === 'cheer'
      ? '<path d="M33 66 Q38 60 43 66" stroke="#2b1d3a" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M57 66 Q62 60 67 66" stroke="#2b1d3a" stroke-width="3.5" fill="none" stroke-linecap="round"/>'
      : `<ellipse cx="38" cy="66" rx="6" ry="${mood === 'sad' ? 5 : 7}" fill="#fff"/><ellipse cx="62" cy="66" rx="6" ry="${mood === 'sad' ? 5 : 7}" fill="#fff"/>
         <circle cx="${mood === 'think' ? 40 : 39}" cy="${mood === 'think' ? 63 : 67}" r="3.4" fill="#2b1d3a"/><circle cx="${mood === 'think' ? 64 : 63}" cy="${mood === 'think' ? 63 : 67}" r="3.4" fill="#2b1d3a"/>
         <circle cx="40.5" cy="64.5" r="1.2" fill="#fff"/><circle cx="64.5" cy="64.5" r="1.2" fill="#fff"/>`;
  const brows =
    mood === 'sad'
      ? '<path d="M31 56 L43 59 M69 56 L57 59" stroke="#2b1d3a" stroke-width="3" stroke-linecap="round"/>'
      : '';
  const arms =
    mood === 'cheer' || mood === 'wow'
      ? '<path d="M17 70 Q8 56 10 44" stroke="#4a3566" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M80 66 Q90 54 90 44" stroke="#4a3566" stroke-width="5" fill="none" stroke-linecap="round"/>'
      : '<path d="M17 74 Q9 84 13 92" stroke="#4a3566" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M79 78 Q88 86 84 94" stroke="#4a3566" stroke-width="5" fill="none" stroke-linecap="round"/>';
  return `<svg class="mascot mood-${mood}" viewBox="0 0 110 120" width="${size}" height="${size * 1.09}" aria-hidden="true">
    <path d="M78 66 L78 8" stroke="#4a3566" stroke-width="7" stroke-linecap="round"/>
    <path d="M78 8 Q96 18 98 34 Q99 44 92 52 Q94 38 78 30" fill="#4a3566"/>
    ${arms}
    <ellipse cx="50" cy="74" rx="34" ry="27" fill="#5b4180" transform="rotate(-14 50 74)"/>
    <ellipse cx="42" cy="62" rx="14" ry="7" fill="#7a5fa3" transform="rotate(-20 42 62)" opacity=".7"/>
    <ellipse cx="28" cy="79" rx="5" ry="3" fill="#ff8fab" opacity=".75"/><ellipse cx="72" cy="76" rx="5" ry="3" fill="#ff8fab" opacity=".75"/>
    ${brows}${eyes}${mouth[mood]}
  </svg>`;
}
