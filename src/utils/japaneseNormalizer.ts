/**
 * Japanese text normalization utilities for low-latency voice matching.
 * Handles:
 * - Prefecture name normalization (strips trailing 都・府・県 while preserving 北海道)
 * - Katakana -> Hiragana unification
 * - Full-width -> Half-width conversion
 * - Japanese spoken/kanji/kana number extraction for Flash Anzan
 */

export function toHalfWidth(input: string): string {
  return input.replace(/[！-～]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - 0xfee0)
  );
}

export function katakanaToHiragana(input: string): string {
  return input.replace(/[\u30a1-\u30f6]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - 0x60)
  );
}

export function cleanSpeechText(input: string): string {
  return katakanaToHiragana(toHalfWidth(input))
    .toLowerCase()
    .replace(/[\s　、。,.!?！？「」『』・ー\-]/g, '');
}

/**
 * Normalizes a Japanese prefecture name by stripping trailing 都・府・県,
 * while explicitly preserving 北海道 as an exception.
 */
export function normalizePrefectureName(raw: string): string {
  const cleaned = cleanSpeechText(raw);
  if (cleaned === '北海道' || cleaned === 'ほっかいどう') {
    return cleaned;
  }
  return cleaned.replace(/[都府県]$/, '');
}

/**
 * Checks whether a live speech transcript (interim or final) matches any
 * acceptable answer for a prefecture.
 */
export function matchesPrefectureAnswer(
  transcript: string,
  acceptWords: string[]
): boolean {
  if (!transcript.trim()) return false;

  const cleanedTranscript = cleanSpeechText(transcript);
  const normalizedTranscript = normalizePrefectureName(transcript);
  // Also strip 都/府/県 anywhere inside spoken phrases like "大阪府です"
  const suffixStrippedTranscript = cleanedTranscript.replace(
    /([^北海])[都府県]/g,
    '$1'
  );

  for (const word of acceptWords) {
    const normalizedWord = normalizePrefectureName(word);
    if (!normalizedWord) continue;
    if (
      normalizedTranscript.includes(normalizedWord) ||
      cleanedTranscript.includes(normalizedWord) ||
      suffixStrippedTranscript.includes(normalizedWord)
    ) {
      return true;
    }
  }
  return false;
}

const KANJI_DIGITS: Record<string, number> = {
  '〇': 0,
  '零': 0,
  '一': 1,
  '二': 2,
  '三': 3,
  '四': 4,
  '五': 5,
  '六': 6,
  '七': 7,
  '八': 8,
  '九': 9,
};

const KANJI_UNITS: Record<string, number> = {
  '十': 10,
  '百': 100,
  '千': 1000,
};

/**
 * Parses a kanji numeral string (0 ~ 9999) into an integer.
 */
export function parseKanjiNumber(str: string): number | null {
  if (!str) return null;
  if (str.length === 1 && str in KANJI_DIGITS) {
    return KANJI_DIGITS[str];
  }

  let total = 0;
  let current = 0;
  let sawAny = false;

  for (const ch of str) {
    if (ch in KANJI_DIGITS) {
      current = KANJI_DIGITS[ch];
      sawAny = true;
    } else if (ch in KANJI_UNITS) {
      const unit = KANJI_UNITS[ch];
      total += (current === 0 ? 1 : current) * unit;
      current = 0;
      sawAny = true;
    } else {
      return null;
    }
  }

  if (!sawAny) return null;
  return total + current;
}

const KANA_NUMBER_PATTERNS: Array<[RegExp, string]> = [
  [/せん/g, '千'],
  [/ぜん/g, '千'],
  [/ひゃく/g, '百'],
  [/びゃく/g, '百'],
  [/ぴゃく/g, '百'],
  [/じゅう/g, '十'],
  [/じゅっ/g, '十'],
  [/きゅう/g, '九'],
  [/く/g, '九'],
  [/はち/g, '八'],
  [/はっ/g, '八'],
  [/なな/g, '七'],
  [/しち/g, '七'],
  [/ろく/g, '六'],
  [/ろっ/g, '六'],
  [/ご/g, '五'],
  [/よん/g, '四'],
  [/し/g, '四'],
  [/さん/g, '三'],
  [/に/g, '二'],
  [/いち/g, '一'],
  [/いっ/g, '一'],
  [/ぜろ/g, '零'],
  [/れい/g, '零'],
];

/**
 * Extracts all candidate integers from a Japanese speech transcript
 * (supports Arabic digits, full-width digits, kanji numerals, and kana readings).
 */
export function extractNumbersFromSpeech(transcript: string): number[] {
  if (!transcript.trim()) return [];
  const results = new Set<number>();

  const half = toHalfWidth(transcript);

  // 1. Arabic digits
  const digitMatches = half.match(/\d+/g);
  if (digitMatches) {
    for (const m of digitMatches) {
      const n = Number.parseInt(m, 10);
      if (!Number.isNaN(n)) results.add(n);
    }
  }

  // 2. Kanji numerals
  const kanjiMatches = half.match(/[〇零一二三四五六七八九十百千]+/g);
  if (kanjiMatches) {
    for (const m of kanjiMatches) {
      const parsed = parseKanjiNumber(m);
      if (parsed !== null) results.add(parsed);
    }
  }

  // 3. Kana readings -> convert to kanji numerals and parse
  let kanaConverted = katakanaToHiragana(half).replace(/[\s　]/g, '');
  for (const [pattern, replacement] of KANA_NUMBER_PATTERNS) {
    kanaConverted = kanaConverted.replace(pattern, replacement);
  }
  const kanaKanjiMatches = kanaConverted.match(/[〇零一二三四五六七八九十百千]+/g);
  if (kanaKanjiMatches) {
    for (const m of kanaKanjiMatches) {
      const parsed = parseKanjiNumber(m);
      if (parsed !== null) results.add(parsed);
    }
  }

  return Array.from(results);
}

/**
 * Checks if any extracted number from the transcript matches the target answer.
 */
export function matchesNumberAnswer(transcript: string, target: number): boolean {
  const candidates = extractNumbersFromSpeech(transcript);
  return candidates.includes(target);
}
