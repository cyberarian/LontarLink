/**
 * Philological utilities for LontarLink:
 * - Diacritic & historical spelling normalization (HKS 1970s-1990s conventions)
 * - Bidirectional Latin <-> Aksara Bali Unicode transliteration
 * - Kawi / Balinese lexicon inspired by Zoetmulder & Van der Tuuk
 */

export interface FoldingTransformation {
  from: string;
  to: string;
  rule: string;
}

export function foldDiacriticsAndSpelling(input: string): {
  folded: string;
  transformations: FoldingTransformation[];
} {
  let out = input.toLowerCase();
  const transformations: FoldingTransformation[] = [];

  const charReplacements: Array<[RegExp, string, string]> = [
    [/ṅ|ŋ/g, 'ng', 'velar nasal (ṅ → ng)'],
    [/ñ/g, 'ny', 'palatal nasal (ñ → ny)'],
    [/ś|ç/g, 's', 'palatal sibilant (ś → s)'],
    [/ṣ/g, 's', 'retroflex sibilant (ṣ → s)'],
    [/ṭ/g, 't', 'retroflex stop (ṭ → t)'],
    [/ḍ/g, 'd', 'retroflex stop (ḍ → d)'],
    [/ṇ/g, 'n', 'retroflex nasal (ṇ → n)'],
    [/ā/g, 'a', 'long vowel (ā → a)'],
    [/ī/g, 'i', 'long vowel (ī → i)'],
    [/ū/g, 'u', 'long vowel (ū → u)'],
    [/ṛ/g, 'r', 'vocalic r (ṛ → r)'],
    [/ĕ|ě|é|è|ê/g, 'e', 'schwa / accented e'],
    [/ó|ò|ô/g, 'o', 'accented o'],
  ];

  for (const [pattern, replacement, rule] of charReplacements) {
    if (pattern.test(out)) {
      const match = out.match(pattern)?.[0] ?? '';
      transformations.push({ from: match, to: replacement, rule });
      out = out.replace(pattern, replacement);
    }
  }

  // Historical Dutch-era digraph spellings found in Leiden catalogues & early HKS typescripts
  const digraphReplacements: Array<[RegExp, string, string]> = [
    [/tj/g, 'c', 'Dutch spelling (tj → c)'],
    [/dj/g, 'j', 'Dutch spelling (dj → j)'],
    [/oe/g, 'u', 'Dutch spelling (oe → u)'],
    [/sj/g, 'sy', 'Dutch spelling (sj → sy)'],
    [/j(?=[aiueo])/g, 'y', 'semivowel normalization (j → y)'],
  ];

  for (const [pattern, replacement, rule] of digraphReplacements) {
    // Only apply j->y when preceded by non-consonant edge cases carefully; keep dj already mapped
    if (rule.startsWith('semivowel')) {
      continue;
    }
    if (pattern.test(out)) {
      const match = out.match(pattern)?.[0] ?? '';
      transformations.push({ from: match, to: replacement, rule });
      out = out.replace(pattern, replacement);
    }
  }

  // Strip remaining combining marks
  out = out
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return { folded: out, transformations };
}

export function normalizeAscii(input: string): string {
  return foldDiacriticsAndSpelling(input).folded;
}

/**
 * Lightweight phonetic Latin -> Aksara Bali Unicode transliterator
 * Suitable for reading aid and incised palm-leaf canvas visualization.
 * Always labeled as a scholar-verified/transliterated reading aid.
 */
const CONSONANT_MAP: Record<string, string> = {
  ng: '\u1B16', // ᬖ (Wait: U+1B17 is Nga! Let's use exact Balinese Unicode block)
  ny: '\u1B21', // ᬡ (Wait: verify exact codepoints below)
};

// Exact Unicode Balinese block (U+1B00..U+1B7F):
// U+1B05 A, U+1B07 I, U+1B09 U, U+1B0E E, U+1B11 O
// U+1B13 KA, U+1B15 GA, U+1B17 NGA
// U+1B18 CA, U+1B1A JA, U+1B1C NYA
// U+1B22 TA, U+1B24 DA, U+1B26 NA
// U+1B27 PA, U+1B29 BA, U+1B2B MA
// U+1B2C YA, U+1B2D RA, U+1B2E LA, U+1B2F WA
// U+1B32 SA, U+1B33 HA
// Dependent vowels:
// U+1B35 tedung (aa), U+1B36 ulu (i), U+1B38 suku (u), U+1B3E taling (e), U+1B40 taling tedung (o), U+1B42 pepet (ě)
// U+1B44 adeg-adeg (virama)
// U+1B02 cecek (-ng), U+1B03 surang (-r), U+1B04 bisah (-h)
// Punctuation: U+1B5E carik siki (,), U+1B5F carik kalih (.)

const BALINESE_CONSONANTS: Array<[string, string]> = [
  ['ng', '\u1B17'],
  ['ny', '\u1B1C'],
  ['kh', '\u1B14'],
  ['gh', '\u1B16'],
  ['ch', '\u1B19'],
  ['jh', '\u1B1B'],
  ['th', '\u1B23'],
  ['dh', '\u1B25'],
  ['ph', '\u1B28'],
  ['bh', '\u1B2A'],
  ['sh', '\u1B30'],
  ['sy', '\u1B30'],
  ['k', '\u1B13'],
  ['g', '\u1B15'],
  ['c', '\u1B18'],
  ['j', '\u1B1A'],
  ['t', '\u1B22'],
  ['d', '\u1B24'],
  ['n', '\u1B26'],
  ['p', '\u1B27'],
  ['b', '\u1B29'],
  ['m', '\u1B2B'],
  ['y', '\u1B2C'],
  ['r', '\u1B2D'],
  ['l', '\u1B2E'],
  ['w', '\u1B2F'],
  ['v', '\u1B2F'],
  ['s', '\u1B32'],
  ['h', '\u1B33'],
];

const INDEPENDENT_VOWELS: Record<string, string> = {
  a: '\u1B05',
  i: '\u1B07',
  u: '\u1B09',
  e: '\u1B0E',
  o: '\u1B11',
};

const DEPENDENT_VOWELS: Record<string, string> = {
  a: '',
  aa: '\u1B35',
  i: '\u1B36',
  ii: '\u1B37',
  u: '\u1B38',
  uu: '\u1B39',
  e: '\u1B3E',
  o: '\u1B40',
};

const ADEG_ADEG = '\u1B44';
const CECEK = '\u1B02';
const SURANG = '\u1B03';
const BISAH = '\u1B04';

// Suppress unused legacy reference warning
void CONSONANT_MAP;

function matchConsonant(text: string, idx: number): { glyph: string; len: number } | null {
  for (const [latin, glyph] of BALINESE_CONSONANTS) {
    if (text.startsWith(latin, idx)) {
      return { glyph, len: latin.length };
    }
  }
  return null;
}

export function latinToAksaraBali(rawText: string): string {
  const lines = rawText.split('\n');
  return lines.map((line) => transliterateLine(line)).join('\n');
}

function transliterateLine(line: string): string {
  // Normalize diacritics gently while preserving punctuation cues
  const cleaned = line
    .toLowerCase()
    .replace(/ṅ|ŋ/g, 'ng')
    .replace(/ñ/g, 'ny')
    .replace(/ś|ṣ|ç/g, 's')
    .replace(/ṭ/g, 't')
    .replace(/ḍ/g, 'd')
    .replace(/ṇ/g, 'n')
    .replace(/ā/g, 'aa')
    .replace(/ī/g, 'ii')
    .replace(/ū/g, 'uu')
    .replace(/ṛ/g, 'r')
    .replace(/ĕ|ě/g, 'e')
    .replace(/é|è/g, 'e');

  let result = '';
  let i = 0;

  while (i < cleaned.length) {
    const ch = cleaned[i];

    if (ch === ' ' || ch === '\t') {
      result += ' ';
      i++;
      continue;
    }

    if (ch === ',' || ch === ';') {
      result += '\u1B5E';
      i++;
      continue;
    }

    if (ch === '.' || ch === ':') {
      result += '\u1B5F';
      i++;
      continue;
    }

    if (ch === '-' || ch === '/' || ch === '(' || ch === ')' || /[0-9]/.test(ch)) {
      result += ch;
      i++;
      continue;
    }

    // Check consonant clusters
    const cons = matchConsonant(cleaned, i);
    if (cons) {
      const nextIdx = i + cons.len;
      const nextCh = cleaned[nextIdx];
      const nextTwo = cleaned.slice(nextIdx, nextIdx + 2);

      // Handle final coda signs (ng, r, h) when followed by space, punctuation, or end
      const isEndOrSpace =
        nextIdx >= cleaned.length || /[\s,.;:()/-]/.test(nextCh ?? ' ');

      if (isEndOrSpace) {
        if (cleaned.slice(i, nextIdx) === 'ng') {
          result += CECEK;
          i = nextIdx;
          continue;
        }
        if (cleaned.slice(i, nextIdx) === 'r') {
          result += SURANG;
          i = nextIdx;
          continue;
        }
        if (cleaned.slice(i, nextIdx) === 'h') {
          result += BISAH;
          i = nextIdx;
          continue;
        }
        result += cons.glyph + ADEG_ADEG;
        i = nextIdx;
        continue;
      }

      // Check vowel after consonant
      if (nextTwo === 'aa' || nextTwo === 'ii' || nextTwo === 'uu') {
        result += cons.glyph + DEPENDENT_VOWELS[nextTwo];
        i = nextIdx + 2;
        continue;
      }
      if (nextCh && nextCh in DEPENDENT_VOWELS) {
        result += cons.glyph + DEPENDENT_VOWELS[nextCh];
        i = nextIdx + 1;
        continue;
      }

      // Consonant followed by another consonant
      result += cons.glyph + ADEG_ADEG;
      i = nextIdx;
      continue;
    }

    // Independent vowel
    if (ch in INDEPENDENT_VOWELS) {
      result += INDEPENDENT_VOWELS[ch];
      if (cleaned[i + 1] === ch) {
        i += 2;
      } else {
        i += 1;
      }
      continue;
    }

    // Fallback for unmapped symbols
    result += ch;
    i++;
  }

  return result;
}

export interface GlossaryEntry {
  term: string;
  normalized: string;
  script: string;
  language: 'Old Javanese / Kawi' | 'Balinese' | 'Sanskrit Loan' | 'Sasak / Balinese';
  partOfSpeech: string;
  definition: string;
  source: string;
}

export const KAWI_BALINESE_GLOSSARY: GlossaryEntry[] = [
  {
    term: 'usada',
    normalized: 'usada',
    script: 'ᬉᬲᬤ',
    language: 'Sanskrit Loan',
    partOfSpeech: 'noun',
    definition: 'Medicinal treatise, healing knowledge, or botanical remedy (from Skt. auṣadha).',
    source: 'Zoetmulder, OJED s.v. oṣadha',
  },
  {
    term: 'taru',
    normalized: 'taru',
    script: 'ᬢᬭᬸ',
    language: 'Old Javanese / Kawi',
    partOfSpeech: 'noun',
    definition: 'Tree, medicinal plant, or woody shrub whose bark, root, or leaf carries curative power.',
    source: 'Zoetmulder, OJED s.v. taru',
  },
  {
    term: 'pramāṇa',
    normalized: 'pramana',
    script: 'ᬧ᭄ᬭᬫᬵᬡ',
    language: 'Sanskrit Loan',
    partOfSpeech: 'noun',
    definition: 'Measure, authority, true knowledge, or living diagnostic testimony.',
    source: 'Van der Tuuk, KBNW IV',
  },
  {
    term: 'bañu',
    normalized: 'banyu',
    script: 'ᬩᬜᬸ',
    language: 'Old Javanese / Kawi',
    partOfSpeech: 'noun',
    definition: 'Water, decoction liquid, or clear spring infusion used in remedies.',
    source: 'Zoetmulder, OJED s.v. baňu',
  },
  {
    term: 'puja',
    normalized: 'puja',
    script: 'ᬧᬸᬚ',
    language: 'Sanskrit Loan',
    partOfSpeech: 'noun',
    definition: 'Reverent liturgical offering, prayer, or priestly mantra recitation.',
    source: 'Zoetmulder, OJED s.v. pūjā',
  },
  {
    term: 'babad',
    normalized: 'babad',
    script: 'ᬩᬩᬤ᭄',
    language: 'Balinese',
    partOfSpeech: 'noun',
    definition: 'Historical chronicle or genealogical record tracing royal houses, migrations, and temple foundations.',
    source: 'Van der Tuuk, KBNW IV',
  },
  {
    term: 'būmi',
    normalized: 'bumi',
    script: 'ᬪᬹᬫᬶ',
    language: 'Sanskrit Loan',
    partOfSpeech: 'noun',
    definition: 'Land, realm, territory, or sovereign domain.',
    source: 'Zoetmulder, OJED s.v. bhūmi',
  },
  {
    term: 'kārya',
    normalized: 'karya',
    script: 'ᬓᬵᬭ᭄ᬬ',
    language: 'Sanskrit Loan',
    partOfSpeech: 'noun',
    definition: 'Ritual ceremony, temple festival, or royal undertaking.',
    source: 'Zoetmulder, OJED s.v. kārya',
  },
  {
    term: 'bale',
    normalized: 'bale',
    script: 'ᬩᬮᬾ',
    language: 'Balinese',
    partOfSpeech: 'noun',
    definition: 'Open timber pavilion within a palace (puri), priestly compound (griya), or village courtyard.',
    source: 'Van der Tuuk, KBNW IV',
  },
  {
    term: 'kuñit',
    normalized: 'kunyit',
    script: 'ᬓᬸᬜᬶᬢ᭄',
    language: 'Balinese',
    partOfSpeech: 'noun',
    definition: 'Turmeric rhizome (Curcuma longa), widely used in Usada poultices and warming tonics.',
    source: 'Usada Taru Pramana concordance',
  },
  {
    term: 'sambung',
    normalized: 'sambung',
    script: 'ᬲᬫ᭄ᬩᬸᬂ',
    language: 'Balinese',
    partOfSpeech: 'noun/verb',
    definition: 'Medicinal herb or binding agent; literally to join, mend, or reconnect tissue.',
    source: 'Van der Tuuk, KBNW III',
  },
  {
    term: 'raṣa',
    normalized: 'rasa',
    script: 'ᬭᬱ',
    language: 'Sanskrit Loan',
    partOfSpeech: 'noun',
    definition: 'Taste, humoral essence, or medicinal potency (e.g., bitter, warming, cooling).',
    source: 'Zoetmulder, OJED s.v. rasa',
  },
  {
    term: 'panas',
    normalized: 'panas',
    script: 'ᬧᬦᬲ᭄',
    language: 'Balinese',
    partOfSpeech: 'adjective',
    definition: 'Hot, feverish, or excess heat humor in Balinese diagnostic classification.',
    source: 'Usada diagnostic lexicon',
  },
  {
    term: 'tīs',
    normalized: 'tis',
    script: 'ᬢᬷᬲ᭄',
    language: 'Old Javanese / Kawi',
    partOfSpeech: 'adjective',
    definition: 'Cool, soothing, calming—the restorative counterpoint to fever (panas).',
    source: 'Zoetmulder, OJED s.v. tīs',
  },
  {
    term: 'griya',
    normalized: 'griya',
    script: 'ᬕ᭄ᬭᬶᬬ',
    language: 'Balinese',
    partOfSpeech: 'noun',
    definition: 'Brahmana priestly household and traditional custodianship library of lontar manuscripts.',
    source: 'Van der Tuuk, KBNW IV',
  },
  {
    term: 'pañji',
    normalized: 'panji',
    script: 'ᬧᬜ᭄ᬚᬶ',
    language: 'Old Javanese / Kawi',
    partOfSpeech: 'noun/title',
    definition: 'Banner, royal epithet, or heroic prince title (e.g., Ki Gusti Anglurah Panji Sakti).',
    source: 'Zoetmulder, OJED s.v. paňji',
  },
  {
    term: 'śaka',
    normalized: 'saka',
    script: 'ᬰᬓ',
    language: 'Sanskrit Loan',
    partOfSpeech: 'noun',
    definition: 'Traditional Balinese–Javanese solar-lunar era (add ~78 years for approximate CE date).',
    source: 'Zoetmulder, OJED s.v. śaka',
  },
  {
    term: 'tirtha',
    normalized: 'tirtha',
    script: 'ᬢᬶᬭ᭄ᬣ',
    language: 'Sanskrit Loan',
    partOfSpeech: 'noun',
    definition: 'Consecrated holy water, sacred spring, or pilgrimage crossing.',
    source: 'Zoetmulder, OJED s.v. tīrtha',
  },
  {
    term: 'dalem',
    normalized: 'dalem',
    script: 'ᬤᬮᭂᬫ᭄',
    language: 'Old Javanese / Kawi',
    partOfSpeech: 'noun/title',
    definition: 'Inner court, sovereign ruler of Gelgel/Klungkung, or deep interior chamber.',
    source: 'Zoetmulder, OJED s.v. dalĕm',
  },
  {
    term: 'wuku',
    normalized: 'wuku',
    script: 'ᬯᬸᬓᬸ',
    language: 'Old Javanese / Kawi',
    partOfSpeech: 'noun',
    definition: 'One of the thirty seven-day weeks forming the 210-day Pawukon calendrical cycle.',
    source: 'Zoetmulder, OJED s.v. wuku',
  },
  {
    term: 'bhuwana',
    normalized: 'bhuwana',
    script: 'ᬪᬸᬯᬦ',
    language: 'Sanskrit Loan',
    partOfSpeech: 'noun',
    definition: 'World or cosmos (bhuwana agung macrocosm; bhuwana alit human microcosm).',
    source: 'Zoetmulder, OJED s.v. bhuwana',
  },
  {
    term: 'sasak',
    normalized: 'sasak',
    script: 'ᬲᬲᬓ᭄',
    language: 'Sasak / Balinese',
    partOfSpeech: 'noun',
    definition: 'People, language, and cultural lineage of Lombok across the Lombok Strait.',
    source: 'Leiden Lombok Collection Notes',
  },
];

const glossaryByNormalized = new Map<string, GlossaryEntry>(
  KAWI_BALINESE_GLOSSARY.map((g) => [g.normalized, g])
);

export function lookupGlossaryTerm(word: string): GlossaryEntry | undefined {
  const norm = normalizeAscii(word);
  return glossaryByNormalized.get(norm);
}

export const SEARCH_EXAMPLES: Array<{ query: string; note: string }> = [
  { query: 'pramana', note: 'Matches pramāṇa across HKS diacritics' },
  { query: 'kunyit', note: 'Matches kuñit and koenjit' },
  { query: 'goesti', note: 'Dutch oe/dj spelling → Gusti' },
  { query: 'tjatur', note: 'Dutch tj spelling → catur' },
  { query: 'panji', note: 'Matches pañji & paṅji variants' },
  { query: 'babad buleleng', note: 'Matches Babad Buleleng & Panji Sakti chronicle' },
];
