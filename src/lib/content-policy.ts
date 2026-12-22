/**
 * Automatic check that runs before any public text is saved. It blocks the claims TradeLearn never
 * allows (guaranteed returns, risk-free trading, paid-signal and account-management solicitations).
 * It is a first line only: reports and human moderators handle everything it cannot catch.
 */
type Rule = { pattern: RegExp; message: string };

const GUARANTEE = "Promises of guaranteed or risk-free returns are not allowed. No one can guarantee a trading result.";
const RATE = "Win-rate and accuracy claims this high are not allowed, because they mislead beginners.";
const SOLICIT = "Offering paid signals, managed accounts or off-platform contact for trading is not allowed.";
const RETURNS = "Advertising a return over a set period is not allowed.";

const GAIN = "(?:profits?|returns?|income|gains?|wins?|winners?|money|results?|success|roi)";

const RULES: Rule[] = [
  { pattern: new RegExp(`\\b(?:guarantee(?:d|s)?|assured|sure[- ]?fire|certain)\\b(?:\\W+\\w+){0,3}?\\W+${GAIN}\\b`), message: GUARANTEE },
  { pattern: new RegExp(`\\b${GAIN}\\b(?:\\W+\\w+){0,2}?\\W+(?:is|are|guaranteed|assured)?\\W*(?:guaranteed|assured)\\b`), message: GUARANTEE },
  { pattern: /\b(?:risk[- ]?free(?! rate)|zero[- ]risk|(?:profits?|money|income|returns?) without (?:any )?risk|(?:can(?:no|')?t|never) lose[sd]?(?! (?:more|sight|track|your|focus|discipline|patience)))\b/, message: GUARANTEE },
  { pattern: /\b(?:9\d|100)(?:\.\d+)?\s?(?:%|percent)\s?(?:\w+\s){0,2}?(?:win|accura|success|profit|strike|hit)/, message: RATE },
  { pattern: /\b(?:win|accuracy|success|strike|hit)[- ]?(?:rate)?\s?(?:of|is|:)?\s?(?:9\d|100)(?:\.\d+)?\s?(?:%|percent)/, message: RATE },
  { pattern: /\b\d{1,4}\s?(?:%|percent)\s?(?:profits?|returns?|roi|gains?)\s?(?:per|a|every|each|in a|daily|weekly|monthly)\b/, message: RETURNS },
  { pattern: /\b(?:make|makes|made|making|earn|earns|earned|earning|gain|profits?|returns?)\b(?:\W+\w+){0,3}?\W+\d{1,4}\s?(?:%|percent)\s?(?:(?:per|a|every|each|in a) (?:day|week|month)|daily|weekly|monthly)\b/, message: RETURNS },
  { pattern: /\b(?:double|triple|10x|flip) (?:your|ur|the) (?:account|money|deposit|capital|investment)\b/, message: RETURNS },
  { pattern: /\b(?:vip|paid|premium) (?:signals?|group|channel)\b/, message: SOLICIT },
  { pattern: /\b(?:i|we)(?: will|'ll| can)? (?:manage|trade) (?:your|ur) (?:account|money|funds|capital)\b/, message: SOLICIT },
  { pattern: /\b(?:dm|message|whatsapp|telegram|text|contact|inbox) (?:me|us)\b(?:\W+\w+){0,4}?\W+(?:signals?|invest|profits?|accounts?|mentorship|copy)/, message: SOLICIT },
  { pattern: /(?:t\.me\/|wa\.me\/|chat\.whatsapp\.com|telegram\.me\/)/, message: SOLICIT },
];

/** Words that turn a match into a warning about the claim ("there are no guaranteed profits"). */
const NEGATION = /\b(?:no|not|never|nobody|no one|cannot|can't|isn't|aren't|don't|doesn't|without|avoid|beware|ignore|anyone|anybody|claims?|claiming|promis(?:e|es|ing)|scams?|scammers?)\b[^.!?\n]{0,40}$/;
const NEGATABLE = new Set([GUARANTEE, RATE, RETURNS]);

const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "@": "a", $: "s" };

function normalise(input: string) {
  return (
    input
      .normalize("NFKD")
      .replace(/[\u0300-\u036f\u200b-\u200f\u2060\ufeff]/g, "")
      .replace(/[\u2018\u2019]/g, "'")
      .toLowerCase()
      // Undo digit-for-letter swaps, but only inside words so that real numbers survive.
      .replace(/(?<=[a-z])[01345@$](?=[a-z])/g, (c) => LEET[c] ?? c)
  );
}

export function checkContent(...parts: (string | null | undefined)[]): string | null {
  for (const part of parts) {
    if (!part) continue;
    const text = normalise(part);
    for (const { pattern, message } of RULES) {
      for (const match of text.matchAll(new RegExp(pattern.source, "g"))) {
        const before = text.slice(0, match.index);
        if (NEGATABLE.has(message) && NEGATION.test(before)) continue;
        return message;
      }
    }
  }
  return null;
}
