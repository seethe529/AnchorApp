// Detects self-harm or suicide language in a user's message so the app can
// show crisis resources immediately, without depending on the AI, the
// internet, or the daily message limit.
//
// This errs on the side of showing resources. A false positive just shows
// phone numbers; a missed crisis is far worse.

const CRISIS_PATTERNS = [
  /suicid/,                                  // suicide, suicidal
  /\bkill(ing)? myself\b/,
  /\bend(ing)? (my life|it all)\b/,
  /\btake my (own )?life\b/,
  /\b(want|wanna|going) to die\b/,
  /\bwish i (was|were) dead\b/,
  /\bbetter off dead\b/,
  /\bdon'?t want to (live|be alive|be here anymore|wake up)\b/,
  /\bno reason to live\b/,
  /\b(hurt|hurting|harm|harming) myself\b/,
  /\bself[- ]?harm/,
  /\bcut(ting)? myself\b/,
  /\boverdos/,                               // overdose, overdosing
];

export function detectCrisis(text) {
  if (!text || typeof text !== 'string') return false;
  const normalized = text
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")        // curly apostrophes from iOS keyboards
    .replace(/\s+/g, ' ');
  return CRISIS_PATTERNS.some((pattern) => pattern.test(normalized));
}

export const CRISIS_MESSAGE =
  "It sounds like you might be in a lot of pain right now, and I'm really glad you said something. " +
  "I'm an AI and can't provide crisis support, but trained people are available right now, any time of day:";
