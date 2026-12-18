// Question generators per kid. Difficulty adapts: 3 right in a row -> level up, 2 wrong in a row -> level down.
// Every question: { topic, prompt, visual, choices[4], answer, speak }

const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function numberChoices(ans, spread = 3, min = 0) {
  const s = new Set([ans]);
  let guard = 0;
  while (s.size < 4 && guard++ < 100) {
    const d = ri(1, spread) * (Math.random() < 0.5 ? -1 : 1);
    const v = ans + d;
    if (v >= min) s.add(v);
  }
  while (s.size < 4) s.add(ans + s.size + 1);
  return pack(Array.from(s).map(String), String(ans));
}
function pack(choices, correct) {
  const c = shuffle(choices);
  return { choices: c, answer: c.indexOf(correct) };
}

// ---------- math ----------
function mathQ(level, kid) {
  if (kid === 'shai') {
    const n = ri(1, Math.min(5, 2 + level));
    const thing = pick(['🍎', '🐟', '⭐', '🌸', '🐞', '🎈']);
    const c = numberChoices(n, 2, 1);
    return { topic: 'math', prompt: 'כמה יש?', visual: thing.repeat(n), ...c, speak: 'כמה יש?' };
  }
  // level 1..6
  const L = Math.max(1, Math.min(6, level));
  let a, b, op, ans;
  const r = Math.random();
  if (kid === 'or') {
    if (L <= 2 || r < 0.45) { a = ri(5, 20 + L * 10); b = ri(1, 10 + L * 5); op = '+'; ans = a + b; }
    else if (r < 0.85) { a = ri(10, 30 + L * 10); b = ri(1, Math.min(a, 9 + L * 4)); op = '−'; ans = a - b; }
    else { a = pick([2, 5, 10]); b = ri(1, 10); op = '×'; ans = a * b; }
  } else { // gal
    if (r < 0.5 || L <= 1) { a = ri(2, Math.min(10, 4 + L)); b = ri(2, 10); op = '×'; ans = a * b; }
    else if (r < 0.75) { b = ri(2, Math.min(10, 4 + L)); ans = ri(2, 10); a = b * ans; op = '÷'; }
    else if (r < 0.88) { a = ri(20, 99); b = ri(11, 60); op = '+'; ans = a + b; }
    else { a = ri(40, 120); b = ri(11, Math.min(a, 70)); op = '−'; ans = a - b; }
  }
  const c = numberChoices(ans, op === '×' || op === '÷' ? 6 : 4, 0);
  return { topic: 'math', prompt: `${a} ${op} ${b} = ?`, visual: '', ...c, speak: null, ltr: true };
}

// ---------- reading (Hebrew) ----------
const HEB_WORDS = [
  ['🐶', 'כלב'], ['🐱', 'חתול'], ['🌳', 'עץ'], ['🏠', 'בית'], ['☀️', 'שמש'], ['🍎', 'תפוח'], ['🐟', 'דג'], ['🌸', 'פרח'],
  ['🚗', 'מכונית'], ['📚', 'ספר'], ['🌙', 'ירח'], ['⭐', 'כוכב'], ['🐦', 'ציפור'], ['🍌', 'בננה'], ['🎈', 'בלון'], ['🐢', 'צב'],
  ['🦋', 'פרפר'], ['🌊', 'ים'], ['⚽', 'כדור'], ['🍰', 'עוגה'], ['🐴', 'סוס'], ['🦁', 'אריה'], ['🐘', 'פיל'], ['🌈', 'קשת'],
];
const HEB_SENTENCES = [
  ['הַכֶּלֶב רָץ אֶל ___', 'הַגִּנָּה', ['הַגִּנָּה', 'הַשֶּׁמֶשׁ', 'הַצִּפּוֹר', 'הַיָּרֵחַ']],
  ['בַּלַּיְלָה רוֹאִים אֶת ___', 'הַיָּרֵחַ', ['הַיָּרֵחַ', 'הַשֶּׁמֶשׁ', 'הַכִּסֵּא', 'הַדָּג']],
  ['הַדָּג שׂוֹחֶה בְּתוֹךְ ___', 'הַמַּיִם', ['הַמַּיִם', 'הַחוֹל', 'הֶעָנָן', 'הַסֵּפֶר']],
  ['אוֹר אוֹכֶלֶת ___ צְהֻבָּה', 'בָּנָנָה', ['בָּנָנָה', 'מְכוֹנִית', 'מִטָּה', 'מְנוֹרָה']],
  ['גַּל קוֹרֵא ___ מְעַנְיֵן', 'סֵפֶר', ['סֵפֶר', 'תַּפּוּחַ', 'גֶּשֶׁם', 'כַּדּוּר']],
  ['הַצִּפּוֹר ___ בַּשָּׁמַיִם', 'עָפָה', ['עָפָה', 'שׂוֹחָה', 'יְשֵׁנָה', 'אוֹכֶלֶת']],
];
function readingQ(level, kid) {
  if (kid === 'shai') return colorQ();
  if (kid === 'or' && level >= 3 && Math.random() < 0.45) {
    const [s, ans, opts] = pick(HEB_SENTENCES);
    return { topic: 'reading', prompt: 'אֵיזוֹ מִלָּה חֲסֵרָה?', visual: s, ...pack(opts, ans), speak: null, bigText: true };
  }
  const [emoji, word] = pick(HEB_WORDS);
  const others = shuffle(HEB_WORDS.filter((w) => w[1] !== word)).slice(0, 3).map((w) => w[1]);
  return { topic: 'reading', prompt: 'מה כתוב?', visual: emoji, ...pack([word, ...others], word), speak: null };
}

// ---------- English ----------
const EN_WORDS = [
  ['🐶', 'dog', 1], ['🐱', 'cat', 1], ['🍎', 'apple', 1], ['☀️', 'sun', 1], ['🐟', 'fish', 1], ['🏠', 'house', 1], ['🚗', 'car', 1], ['⭐', 'star', 1],
  ['🌳', 'tree', 2], ['📚', 'book', 2], ['🐦', 'bird', 2], ['🌙', 'moon', 2], ['🍌', 'banana', 2], ['⚽', 'ball', 2], ['🐢', 'turtle', 3], ['🦋', 'butterfly', 3],
  ['🐘', 'elephant', 3], ['🌈', 'rainbow', 3], ['🍰', 'cake', 2], ['🐴', 'horse', 2], ['🦁', 'lion', 2], ['🌊', 'sea', 2], ['🚲', 'bicycle', 3], ['🏰', 'castle', 3],
];
const EN_VERBS = [['🏃', 'run'], ['🏊', 'swim'], ['😴', 'sleep'], ['🍽️', 'eat'], ['📖', 'read'], ['💃', 'dance'], ['✍️', 'write'], ['🎤', 'sing']];
function englishQ(level, kid) {
  if (kid === 'shai') return shapeQ();
  const maxTier = kid === 'or' ? (level >= 3 ? 2 : 1) : (level >= 3 ? 3 : 2);
  if (kid === 'gal' && level >= 4 && Math.random() < 0.4) {
    const [emoji, verb] = pick(EN_VERBS);
    const others = shuffle(EN_VERBS.filter((w) => w[1] !== verb)).slice(0, 3).map((w) => w[1]);
    return { topic: 'english', prompt: 'What are they doing?', visual: emoji, ...pack([verb, ...others], verb), speak: null, ltr: true };
  }
  const pool = EN_WORDS.filter((w) => w[2] <= maxTier);
  const [emoji, word] = pick(pool);
  const others = shuffle(pool.filter((w) => w[1] !== word)).slice(0, 3).map((w) => w[1]);
  return { topic: 'english', prompt: 'Which word is it?', visual: emoji, ...pack([word, ...others], word), speak: null, ltr: true };
}

// ---------- science & nature ----------
const SCIENCE = [
  // [question, correct, wrong..., minKid('or'|'gal')]
  ['איפה גר הדג?', 'בַּמַּיִם', ['בָּעֵץ', 'בַּמִּדְבָּר', 'בָּעָנָן'], 'or', '🐟'],
  ['מה צמח צריך כדי לגדול?', 'מים ואור שמש', ['שוקולד', 'רק חושך', 'מוזיקה'], 'or', '🌱'],
  ['כמה רגליים יש לעכביש?', '8', ['6', '4', '10'], 'or', '🕷️'],
  ['כמה רגליים יש לחרק?', '6', ['8', '4', '2'], 'or', '🐞'],
  ['איזו חיה מטילה ביצים?', 'תרנגולת', ['פרה', 'כלב', 'סוס'], 'or', '🥚'],
  ['מה קורה למים במקפיא?', 'הם הופכים לקרח', ['הם נעלמים', 'הם הופכים לאדים', 'הם נהיים מתוקים'], 'or', '🧊'],
  ['מאיפה מגיע הגשם?', 'מהעננים', ['מהעצים', 'מהים ישר', 'מהירח'], 'or', '🌧️'],
  ['באיזו עונה נושרים העלים?', 'בסתיו', ['בקיץ', 'באביב', 'אף פעם'], 'or', '🍂'],
  ['מה זה זחל כשהוא גדל?', 'פרפר', ['ציפור', 'דבורה', 'צפרדע'], 'or', '🐛'],
  ['מה הכוכב הכי קרוב לכדור הארץ?', 'השמש', ['הירח', 'מאדים', 'כוכב הצפון'], 'gal', '☀️'],
  ['איזה כוכב לכת הכי גדול?', 'צדק', ['מאדים', 'כדור הארץ', 'נוגה'], 'gal', '🪐'],
  ['מה הצמחים מוציאים לאוויר?', 'חמצן', ['עשן', 'פחמן', 'חול'], 'gal', '🌳'],
  ['באיזו טמפרטורה רותחים מים?', '100 מעלות', ['50 מעלות', '0 מעלות', '200 מעלות'], 'gal', '♨️'],
  ['איזו חיה היא יונק?', 'דולפין', ['כריש', 'תמנון', 'צב ים'], 'gal', '🐬'],
  ['כמה ימים בשבוע?', '7', ['5', '10', '6'], 'or', '📅'],
  ['מה מושך דברים לכיוון האדמה?', 'כוח המשיכה', ['הרוח', 'החשמל', 'האור'], 'gal', '🍎'],
  ['איזה איבר שואב דם בגוף?', 'הלב', ['הקיבה', 'הריאות', 'העור'], 'gal', '❤️'],
  ['מה הדבורה מכינה?', 'דבש', ['חלב', 'משי', 'שעווה בלבד'], 'or', '🐝'],
];
function scienceQ(level, kid) {
  if (kid === 'shai') return animalSoundQ();
  const pool = SCIENCE.filter((q) => kid === 'gal' || q[3] === 'or');
  const [q, ans, wrong, , emoji] = pick(pool);
  return { topic: 'science', prompt: q, visual: emoji, ...pack([ans, ...wrong], ans), speak: q };
}

// ---------- puzzles ----------
function puzzleQ(level, kid) {
  if (kid === 'shai') return shapeQ();
  const kinds = ['seq', 'odd', 'pattern'];
  const k = pick(kinds);
  if (k === 'seq') {
    const step = kid === 'gal' ? ri(2, 3 + level) : ri(1, 2 + Math.floor(level / 2));
    const start = ri(1, 20);
    const seq = [0, 1, 2, 3].map((i) => start + i * step);
    const ans = start + 4 * step;
    return { topic: 'puzzle', prompt: 'מה המספר הבא?', visual: seq.join(' , ') + ' , ?', ...numberChoices(ans, step, 0), speak: null, ltr: true, bigText: true };
  }
  if (k === 'odd') {
    const groups = [
      [['🍎', '🍌', '🍇'], '🚗'], [['🐶', '🐱', '🐴'], '🌳'], [['🚗', '🚲', '🚌'], '🐟'], [['⚽', '🏀', '🎾'], '🍰'], [['☀️', '🌙', '⭐'], '🐢'],
    ];
    const [same, odd] = pick(groups);
    return { topic: 'puzzle', prompt: 'מי לא שייך?', visual: '', ...pack([...same, odd], odd), speak: null, emojiChoices: true };
  }
  const a = pick(['🔴', '🟢', '🔵', '🟡']), b = pick(['⭐', '🌸', '🍀', '💎']);
  const seq = [a, b, a, b, a];
  return { topic: 'puzzle', prompt: 'מה ממשיך את הדפוס?', visual: seq.join(' ') + ' ?', ...pack([b, a, '🍌', '🐟'], b), speak: null, emojiChoices: true };
}

// ---------- toddler (Shai) ----------
const COLORS3 = [['אדום', '🔴'], ['כחול', '🔵'], ['ירוק', '🟢'], ['צהוב', '🟡'], ['סגול', '🟣'], ['כתום', '🟠']];
function colorQ() {
  const [name, e] = pick(COLORS3);
  const others = shuffle(COLORS3.filter((c) => c[1] !== e)).slice(0, 3).map((c) => c[1]);
  return { topic: 'color', prompt: `איפה ה${name}?`, visual: '', ...pack([e, ...others], e), speak: `איפה ה${name}?`, emojiChoices: true };
}
const SHAPES3 = [['עיגול', '⚪'], ['משולש', '🔺'], ['ריבוע', '🟦'], ['כוכב', '⭐'], ['לב', '❤️']];
function shapeQ() {
  const [name, e] = pick(SHAPES3);
  const others = shuffle(SHAPES3.filter((c) => c[1] !== e)).slice(0, 3).map((c) => c[1]);
  return { topic: 'shape', prompt: `איפה ה${name}?`, visual: '', ...pack([e, ...others], e), speak: `איפה ה${name}?`, emojiChoices: true };
}
const SOUNDS = [['הב הב', '🐶'], ['מיאו', '🐱'], ['מוּ', '🐮'], ['קוקוריקו', '🐓'], ['בָּה', '🐑'], ['גע גע', '🦆']];
function animalSoundQ() {
  const [snd, e] = pick(SOUNDS);
  const others = shuffle(SOUNDS.filter((c) => c[1] !== e)).slice(0, 3).map((c) => c[1]);
  return { topic: 'sound', prompt: `מי עושה ${snd}?`, visual: '', ...pack([e, ...others], e), speak: `מי עושה ${snd}?`, emojiChoices: true };
}

export const TOPICS = { math: mathQ, reading: readingQ, english: englishQ, science: scienceQ, puzzle: puzzleQ };

export class Learner {
  constructor(kid, saved = {}) {
    this.kid = kid;
    this.levels = { math: 2, reading: 2, english: 2, science: 2, puzzle: 2, ...(saved.levels || {}) };
    this.streak = saved.streak || {};                 // kept between sessions, so a level doesn't reset every time the game opens
    this.stats = saved.stats || { right: 0, wrong: 0 };
    this.seen = new Set();                            // questions asked in this session
    this.recent = saved.recent || [];                 // the last questions from earlier sessions
  }
  // never the same question twice in a session (and not one of the last 60 from earlier days): draw again up to 25 times
  next(topic) {
    let q;
    for (let i = 0; i < 25; i++) {
      q = TOPICS[topic](this.levels[topic], this.kid);
      const id = `${topic}:${q.prompt}|${q.visual || ''}|${q.choices && q.choices[q.answer]}`;
      if (!this.seen.has(id) && !this.recent.includes(id)) { this.seen.add(id); this.recent.push(id); if (this.recent.length > 60) this.recent.shift(); break; }
    }
    return q;
  }
  record(topic, ok) {
    const s = this.streak[topic] || 0;
    if (ok) { this.stats.right++; this.streak[topic] = s > 0 ? s + 1 : 1; if (this.streak[topic] >= 3) { this.levels[topic] = Math.min(6, this.levels[topic] + 1); this.streak[topic] = 0; } }
    else { this.stats.wrong++; this.streak[topic] = s < 0 ? s - 1 : -1; if (this.streak[topic] <= -2) { this.levels[topic] = Math.max(1, this.levels[topic] - 1); this.streak[topic] = 0; } }
  }
  toJSON() { return { levels: this.levels, stats: this.stats, streak: this.streak, recent: this.recent }; }
}

// For race gates: a quick arithmetic question with a numeric answer
export function raceQuestion(kid, level) {
  if (kid === 'shai') { const n = ri(1, 4); return { prompt: '⭐'.repeat(n), answer: n }; }
  if (kid === 'or') { const a = ri(2, 15), b = ri(1, 10); return Math.random() < 0.6 ? { prompt: `${a} + ${b}`, answer: a + b } : { prompt: `${a + b} − ${b}`, answer: a }; }
  const a = ri(2, Math.min(10, 4 + level)), b = ri(2, 10); return { prompt: `${a} × ${b}`, answer: a * b };
}

// ---------- temple letter hunt: one word (or color) per kid ----------
const SPELL_HE = HEB_WORDS.filter(([, w]) => w.length >= 2 && w.length <= 4);
const COLOR_TABLETS = [['אדום', '#e5484d'], ['כחול', '#3e7bfa'], ['ירוק', '#30a46c'], ['צהוב', '#f5c400'], ['סגול', '#8e4ec6'], ['כתום', '#f76b15']];
export function letterWord(kid, level = 2, avoid = []) {
  if (kid === 'shai') {
    const [name, color] = pick(COLOR_TABLETS.filter(([n]) => !avoid.includes(n)));
    return { mode: 'color', emoji: '🎨', word: name, letters: [color, color, color], colors: COLOR_TABLETS.map((c) => c[1]), rtl: true, speak: `מצאי שלוש אבנים בצבע ${name}` };
  }
  if (kid === 'gal') {
    const maxLen = level <= 1 ? 3 : level === 2 ? 4 : level === 3 ? 5 : 8;
    const pool = EN_WORDS.filter(([, w]) => w.length <= maxLen && !avoid.includes(w));
    const [emoji, w] = pick(pool.length ? pool : EN_WORDS);
    return { mode: 'spell', emoji, word: w.toUpperCase(), letters: w.toUpperCase().split(''), rtl: false, alphabet: 'ABCDEFGHIJKLMNOPRSTUW' };
  }
  const pool = SPELL_HE.filter(([, w]) => (level <= 1 ? w.length <= 2 : level === 2 ? w.length <= 3 : true) && !avoid.includes(w));
  const [emoji, w] = pick(pool.length ? pool : SPELL_HE);
  return { mode: 'spell', emoji, word: w, letters: w.split(''), rtl: true, alphabet: 'אבגדהוזחטיכלמנסעפצקרשת' };
}
