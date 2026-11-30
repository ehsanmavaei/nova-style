/** GSM-7 basic set (simplified): non-GSM chars force UCS-2. */
const GSM7_EXTRA = new Set(["\f", "^", "{", "}", "\\", "[", "~", "]", "|", "€"]);

function isGsm7Char(ch: string): boolean {
  const code = ch.charCodeAt(0);
  if (code <= 127 && code !== 12) {
    if (ch >= " " && ch <= "~") return true;
    if (ch === "\n" || ch === "\r") return true;
  }
  return GSM7_EXTRA.has(ch);
}

export function smsUsesUcs2(body: string): boolean {
  for (const ch of body) {
    if (!isGsm7Char(ch)) return true;
  }
  return false;
}

export type SmsSegmentInfo = {
  charCount: number;
  encoding: "gsm7" | "ucs2";
  segmentCount: number;
  singleSegmentLimit: number;
  multipartSegmentLimit: number;
  overSingleSegment: boolean;
};

export function smsSegmentInfo(body: string): SmsSegmentInfo {
  const ucs2 = smsUsesUcs2(body);
  const charCount = [...body].length;
  const singleSegmentLimit = ucs2 ? 70 : 160;
  const multipartSegmentLimit = ucs2 ? 67 : 153;
  let segmentCount = 1;
  if (charCount > singleSegmentLimit) {
    segmentCount = Math.ceil(charCount / multipartSegmentLimit);
  }
  return {
    charCount,
    encoding: ucs2 ? "ucs2" : "gsm7",
    segmentCount,
    singleSegmentLimit,
    multipartSegmentLimit,
    overSingleSegment: charCount > singleSegmentLimit,
  };
}