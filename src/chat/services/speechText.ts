import type { VoiceLanguageCode } from '../hooks/useVoiceInput';

export interface IncrementalSpeechResult {
  sentences: string[];
  nextCursor: number;
}

const HINGLISH_MARKERS = new Set([
  'hai',
  'hain',
  'hoon',
  'hun',
  'kya',
  'kaise',
  'kaun',
  'kyun',
  'mera',
  'meri',
  'mere',
  'tum',
  'tumhe',
  'tumhara',
  'tumhari',
  'aap',
  'aapka',
  'aapki',
  'mujhe',
  'maine',
  'hum',
  'humne',
  'kisne',
  'kiya',
  'banaya',
  'malik',
  'nahi',
  'nahin',
  'haan',
  'samajh',
  'samjha',
  'madad',
  'chahiye',
  'karo',
  'batao',
  'bataya',
  'iska',
  'iske',
  'unki',
  'unka',
  'unke',
  'aur',
  'lekin',
  'bhi',
  'mein',
  'liye',
  'raha',
  'rahi',
  'rahe',
  'bilkul',
  'zaroor',
  'namaste',
  'shukriya',
  'achha',
  'accha',
  'theek',
  'thik',
  'sahi',
  'galat',
  'kuch',
  'baat',
  'kaam',
  'ne',
  'ko',
  'se',
  'ke',
  'ki',
  'ka',
]);

/**
 * Infers the best BCP-47 speech language tag for a given utterance text.
 */
export function detectResponseLanguage(
  text: string,
  preferredInputLang: VoiceLanguageCode
): 'hi-IN' | 'en-IN' | 'en-US' {
  // Devanagari script -> Hindi voice
  const devanagariMatches = text.match(/[\u0900-\u097F]/g);
  if (devanagariMatches && devanagariMatches.length >= 2) {
    return 'hi-IN';
  }

  // Romanized Hindi / Hinglish heuristics -> Indian English voice pronounces it naturally
  const words = text.toLowerCase().match(/[a-z]+/g) || [];
  let hinglishHits = 0;
  for (const w of words) {
    if (HINGLISH_MARKERS.has(w)) {
      hinglishHits++;
      if (hinglishHits >= 2) return 'en-IN';
    }
  }

  if (preferredInputLang === 'en-IN' || preferredInputLang === 'hi-IN') {
    return 'en-IN';
  }
  return 'en-US';
}

/**
 * Converts Markdown content into clean, natural spoken text without
 * markdown symbols, raw URLs, decorative characters, or unwanted code syntax.
 */
export function sanitizeMarkdownForSpeech(
  rawMarkdown: string,
  options: { speakCodeBlocks: boolean }
): string {
  let text = rawMarkdown;

  // Handle fenced code blocks
  if (options.speakCodeBlocks) {
    text = text.replace(/```[^\n]*\n([\s\S]*?)```/g, ' $1 ');
  } else {
    text = text.replace(/```[\s\S]*?```/g, ' ');
  }

  // Markdown images: ![alt](url) -> alt
  text = text.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1');

  // Markdown links: [label](url) -> label
  text = text.replace(/\[([^\]]+)\]\((?:[^)]+)\)/g, '$1');

  // Raw URLs (http/https/www) -> omitted so TTS doesn't spell out query strings
  text = text.replace(/\bhttps?:\/\/[^\s)>\]]+/gi, '');
  text = text.replace(/\bwww\.[^\s)>\]]+/gi, '');

  // Inline code backticks -> keep inner words
  text = text.replace(/`([^`]+)`/g, '$1');

  // LaTeX delimiters -> clean text
  text = text.replace(/\$\$([\s\S]*?)\$\$/g, ' $1 ');
  text = text.replace(/\$([^$\n]+)\$/g, '$1');

  // Markdown table divider rows (| --- | --- |) and pipes
  text = text.replace(/^\s*\|?(?:\s*:?-+:?\s*\|)+\s*$/gm, ' ');
  text = text.replace(/\|/g, ', ');

  // Horizontal rules
  text = text.replace(/^\s*(?:[-*_]){3,}\s*$/gm, ' ');

  // Headings (# Title -> Title:) so TTS flows smoothly without choppy standalone heading pauses
  text = text.replace(/^\s{0,3}#{1,6}\s+(.+?)\s*$/gm, (_m, title: string) =>
    /[.!?:।,]$/.test(title) ? title : `${title}:`
  );

  // Blockquotes
  text = text.replace(/^\s{0,3}>\s?/gm, '');

  // Bulleted / numbered list items -> add subtle punctuation pause if line doesn't end with punctuation
  text = text.replace(/^\s*(?:[-*+]|\d+\.)\s+(.+?)\s*$/gm, (_m, item: string) => {
    if (/[.!?,;:।]$/.test(item)) return item;
    return item.length > 55 ? `${item}.` : `${item},`;
  });

  // Emphasis & strikethrough markers
  text = text.replace(/(\*\*|__|~~|\*|_)/g, '');

  // Remove decorative emojis/pictographs and stray markdown punctuation
  text = text.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '');
  text = text.replace(/[#~^*_<>]/g, ' ');

  // Clean extra spaces / line breaks and stray punctuation spacing
  text = text.replace(/\s+/g, ' ').replace(/\s+([.,!?;:])/g, '$1').trim();

  // Ignore fragments that contain no letters or digits
  if (!/[\p{L}\p{N}]/u.test(text)) {
    return '';
  }

  return text;
}

const ABBREVIATIONS = /(?:e\.g|i\.e|vs|etc|mr|mrs|ms|dr|prof|sr|jr|st|no|fig|approx|v\d+)\.$/i;

function isListPrefixBeforeDot(segment: string, dotIdx: number): boolean {
  const lineStart = segment.lastIndexOf('\n', dotIdx - 1) + 1;
  const beforeDot = segment.slice(lineStart, dotIdx + 1);
  return /^\s*\d+\.$/.test(beforeDot);
}

function isDecimalOrVersion(segment: string, dotIdx: number): boolean {
  const prev = segment[dotIdx - 1] ?? '';
  const next = segment[dotIdx + 1] ?? '';
  return /\d/.test(prev) && /\d/.test(next);
}

function findSafeSplitEnd(pending: string, isFinal: boolean, minChars: number): number {
  if (!pending) return 0;

  // Never split inside an unclosed fenced code block or unclosed markdown link
  let limit = pending.length;
  let searchPos = 0;
  while (searchPos < pending.length) {
    const openFence = pending.indexOf('```', searchPos);
    if (openFence === -1) break;
    const closeFence = pending.indexOf('```', openFence + 3);
    if (closeFence === -1) {
      if (!isFinal) {
        limit = openFence;
      }
      break;
    }
    searchPos = closeFence + 3;
  }

  if (!isFinal) {
    // Wait for unclosed markdown link syntax [text](url at tail
    const lastBracketOpen = pending.lastIndexOf('[', limit);
    if (lastBracketOpen !== -1) {
      const hasParen = pending.indexOf('](', lastBracketOpen);
      const closeParen = hasParen !== -1 ? pending.indexOf(')', hasParen + 2) : -1;
      if (hasParen !== -1 && (closeParen === -1 || closeParen >= limit)) {
        limit = Math.min(limit, lastBracketOpen);
      }
    }
  }

  if (limit <= 0) return 0;
  if (isFinal) return limit;

  const slice = pending.slice(0, limit);
  let lastBoundary = 0;

  for (let i = 0; i < slice.length; i++) {
    const ch = slice[i];
    const next = slice[i + 1] ?? '';

    if (ch === '\n' && next === '\n') {
      if (i + 2 >= minChars || lastBoundary > 0) {
        lastBoundary = i + 2;
      }
      continue;
    }

    const isTerminator = ch === '.' || ch === '!' || ch === '?' || ch === '।';
    if (isTerminator && (next === ' ' || next === '\n' || next === '\r')) {
      if (ch === '.') {
        if (isDecimalOrVersion(slice, i) || isListPrefixBeforeDot(slice, i)) {
          continue;
        }
        const tail = slice.slice(Math.max(0, i - 10), i + 1);
        if (ABBREVIATIONS.test(tail)) {
          continue;
        }
      }
      if (i + 1 >= minChars || lastBoundary > 0) {
        lastBoundary = i + 2;
      }
    }
  }

  if (lastBoundary > 0) {
    return lastBoundary;
  }

  // Only split a long single-sentence run (> 240 chars) at a natural clause boundary
  if (slice.length > 240) {
    for (let i = slice.length - 2; i >= 95; i--) {
      const ch = slice[i];
      const next = slice[i + 1] ?? '';
      if ((ch === ',' || ch === ';' || ch === ':') && (next === ' ' || next === '\n')) {
        return i + 2;
      }
    }
  }

  return 0;
}

const TARGET_PHRASE_GROUP_CHARS = 180;

function splitSanitizedSentences(cleanText: string): string[] {
  if (!cleanText) return [];

  // Split at sentence boundaries while avoiding splits after common abbreviations
  const rawParts: string[] = [];
  let start = 0;
  for (let i = 0; i < cleanText.length; i++) {
    const ch = cleanText[i];
    const next = cleanText[i + 1] ?? '';
    if ((ch === '.' || ch === '!' || ch === '?' || ch === '।') && next === ' ') {
      if (ch === '.') {
        const tail = cleanText.slice(Math.max(start, i - 10), i + 1);
        if (ABBREVIATIONS.test(tail)) continue;
        if (isDecimalOrVersion(cleanText, i)) continue;
      }
      const part = cleanText.slice(start, i + 1).trim();
      if (part && /[\p{L}\p{N}]/u.test(part)) {
        rawParts.push(part);
      }
      start = i + 2;
    }
  }
  const tailPart = cleanText.slice(start).trim();
  if (tailPart && /[\p{L}\p{N}]/u.test(tailPart)) {
    rawParts.push(tailPart);
  }

  if (rawParts.length === 0) return [];

  // Coalesce consecutive short sentences into natural ~180-char breath groups
  // so SpeechSynthesis reads with fluid OS prosody rather than pausing every few words.
  const grouped: string[] = [];
  for (const part of rawParts) {
    if (grouped.length === 0) {
      grouped.push(part);
      continue;
    }
    const prev = grouped[grouped.length - 1];
    if (prev.length + 1 + part.length <= TARGET_PHRASE_GROUP_CHARS) {
      grouped[grouped.length - 1] = `${prev} ${part}`;
    } else {
      grouped.push(part);
    }
  }
  return grouped;
}

/**
 * Extracts completed speakable sentence groups from an incrementally streamed markdown
 * message starting from `cursor`, advancing `nextCursor` monotonically so previously
 * committed content is never repeated.
 */
export function extractIncrementalSpeech(
  fullMarkdown: string,
  cursor: number,
  isFinal: boolean,
  options: { speakCodeBlocks: boolean; minChars?: number }
): IncrementalSpeechResult {
  if (!fullMarkdown || cursor >= fullMarkdown.length) {
    return { sentences: [], nextCursor: cursor };
  }

  const pending = fullMarkdown.slice(cursor);
  const splitLen = findSafeSplitEnd(pending, isFinal, options.minChars ?? 24);
  if (splitLen <= 0) {
    return { sentences: [], nextCursor: cursor };
  }

  const chunkRaw = pending.slice(0, splitLen);
  const cleaned = sanitizeMarkdownForSpeech(chunkRaw, options);
  const sentences = splitSanitizedSentences(cleaned);

  return {
    sentences,
    nextCursor: cursor + splitLen,
  };
}
