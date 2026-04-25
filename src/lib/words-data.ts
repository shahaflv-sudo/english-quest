// Vocab from the 4th-grade English test (פרק 2 clothes).
// Categories match the test groupings; the long-vowel groups are merged into
// one 'long_vowels' category since Letter Detective uses them all together.
export type SeedWord = { category: string; english: string; hebrew: string; image?: string | null };

export const SEED_WORDS: SeedWord[] = [
  // === Clothes (pp 78-79) ===
  { category: 'clothes', english: 'boots',   hebrew: 'מגפיים',   image: '🥾' },
  { category: 'clothes', english: 'clothes', hebrew: 'בגדים',    image: '👚' },
  { category: 'clothes', english: 'coat',    hebrew: 'מעיל',     image: '🧥' },
  { category: 'clothes', english: 'dress',   hebrew: 'שמלה',     image: '👗' },
  { category: 'clothes', english: 'pants',   hebrew: 'מכנסיים',  image: '👖' },
  { category: 'clothes', english: 'shirt',   hebrew: 'חולצה',    image: '👕' },
  { category: 'clothes', english: 'shoes',   hebrew: 'נעליים',   image: '👟' },
  { category: 'clothes', english: 'skirt',   hebrew: 'חצאית',    image: '🩱' },
  { category: 'clothes', english: 'socks',   hebrew: 'גרביים',   image: '🧦' },
  { category: 'clothes', english: 'sweater', hebrew: 'סוודר',    image: '🧶' },

  // === Long-vowel A (pp 86-87, red) ===
  { category: 'long_vowels', english: 'bake',      hebrew: 'לאפות',    image: '🍰' },
  { category: 'long_vowels', english: 'game',      hebrew: 'משחק',     image: '🎮' },
  { category: 'long_vowels', english: 'late',      hebrew: 'מאוחר',    image: '🕒' },
  { category: 'long_vowels', english: 'same',      hebrew: 'אותו דבר', image: '🟰' },
  { category: 'long_vowels', english: 'take',      hebrew: 'לקחת',     image: null },
  { category: 'long_vowels', english: 'cake',      hebrew: 'עוגה',     image: '🎂' },
  { category: 'long_vowels', english: 'name',      hebrew: 'שם',       image: '🏷️' },
  { category: 'long_vowels', english: 'snake',     hebrew: 'נחש',      image: '🐍' },
  { category: 'long_vowels', english: 'table',     hebrew: 'שולחן',    image: '🍽️' },
  { category: 'long_vowels', english: 'milkshake', hebrew: 'מילקשייק', image: '🥤' },

  // === Adjectives + verbs (pp 90-91, NOT red) ===
  { category: 'adjectives', english: 'clean',    hebrew: 'נקי',          image: '🧼' },
  { category: 'adjectives', english: 'cold',     hebrew: 'קר',           image: '🥶' },
  { category: 'adjectives', english: 'long',     hebrew: 'ארוך',         image: '📏' },
  { category: 'adjectives', english: 'warm',     hebrew: 'חם',           image: '☀️' },
  { category: 'verbs',      english: 'put on',   hebrew: 'ללבוש',        image: null },
  { category: 'verbs',      english: 'take off', hebrew: 'להוריד (בגד)', image: null },

  // === Long-vowel I (pp 94-95, red) ===
  { category: 'long_vowels', english: 'size',  hebrew: 'גודל',  image: '📐' },
  { category: 'long_vowels', english: 'smile', hebrew: 'חיוך',  image: '😊' },
  { category: 'long_vowels', english: 'write', hebrew: 'לכתוב', image: '✏️' },
  { category: 'long_vowels', english: 'five',  hebrew: 'חמש',   image: '5️⃣' },
  { category: 'long_vowels', english: 'like',  hebrew: 'לאהוב', image: '❤️' },
  { category: 'long_vowels', english: 'nine',  hebrew: 'תשע',   image: '9️⃣' },
  { category: 'long_vowels', english: 'time',  hebrew: 'זמן',   image: '⏰' },
  { category: 'long_vowels', english: 'white', hebrew: 'לבן',   image: '⬜' },

  // === Numbers (pp 98-99) ===
  { category: 'numbers', english: 'ten',         hebrew: 'עשר',    image: null },
  { category: 'numbers', english: 'twenty',      hebrew: 'עשרים',  image: null },
  { category: 'numbers', english: 'thirty',      hebrew: 'שלושים', image: null },
  { category: 'numbers', english: 'forty',       hebrew: 'ארבעים', image: null },
  { category: 'numbers', english: 'fifty',       hebrew: 'חמישים', image: null },
  { category: 'numbers', english: 'sixty',       hebrew: 'שישים',  image: null },
  { category: 'numbers', english: 'seventy',     hebrew: 'שבעים',  image: null },
  { category: 'numbers', english: 'eighty',      hebrew: 'שמונים', image: null },
  { category: 'numbers', english: 'ninety',      hebrew: 'תשעים',  image: null },
  { category: 'numbers', english: 'one hundred', hebrew: 'מאה',    image: null },

  // === Long-vowel O (p 102, red) ===
  { category: 'long_vowels', english: 'close', hebrew: 'סגור', image: null },
  { category: 'long_vowels', english: 'home',  hebrew: 'בית',  image: '🏠' },
  { category: 'long_vowels', english: 'more',  hebrew: 'עוד',  image: '➕' },
  { category: 'long_vowels', english: 'nose',  hebrew: 'אף',   image: '👃' },
  { category: 'long_vowels', english: 'store', hebrew: 'חנות', image: '🏪' },

  // === Other basics (p 106) ===
  { category: 'verbs',      english: 'buy', hebrew: 'לקנות', image: '💰' },
  { category: 'adjectives', english: 'new', hebrew: 'חדש',  image: '✨' },
  { category: 'adjectives', english: 'old', hebrew: 'ישן',  image: '👴' },

  // === Long-vowel U (p 110, red) ===
  { category: 'long_vowels', english: 'flute', hebrew: 'חליל', image: '🪈' },
  { category: 'long_vowels', english: 'rule',  hebrew: 'סרגל', image: '📏' },

  // === Rooms (p 114) ===
  { category: 'rooms', english: 'bathroom',    hebrew: 'אמבטיה',    image: '🛁' },
  { category: 'rooms', english: 'bedroom',     hebrew: 'חדר שינה',  image: '🛏️' },
  { category: 'rooms', english: 'living room', hebrew: 'סלון',       image: '🛋️' },
  { category: 'rooms', english: 'closet',      hebrew: 'ארון בגדים', image: '🚪' },
  { category: 'rooms', english: 'door',        hebrew: 'דלת',        image: '🚪' },
  { category: 'rooms', english: 'mirror',      hebrew: 'מראה',       image: '🪞' },
  { category: 'rooms', english: 'sleep',       hebrew: 'לישון',      image: '😴' },
];
