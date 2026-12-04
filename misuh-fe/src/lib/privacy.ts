const addressPattern = /\b(?:jl\.?|jalan|gang|gg\.?)\s+[^.!?\n]+/gi;
const urlPattern = /\b(?:https?:\/\/|www\.)?[a-z0-9][a-z0-9-]*(?:\.[a-z0-9][a-z0-9-]*)+\b(?:\/[^\s]*)?/gi;

const sensitivePatterns = [
  /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
  /(?:\+?62|0)8[1-9][0-9\s-]{6,12}/g,
  /\b\d{16}\b/g,
  /\b((?:name|nama|full name|nama lengkap|company|perusahaan|address|alamat)\s*[:=]\s*)([^,\n.!?]+)/gi,
];

function mask(value: string) {
  const chars = Array.from(value.trim());
  if (chars.length < 3) return "*".repeat(chars.length);
  return `${chars[0]}${"*".repeat(chars.length - 2)}${chars[chars.length - 1]}`;
}

export function maskSensitiveText(text: string) {
  const withPatternMasks = sensitivePatterns.reduce(
    (result, pattern, index) =>
      result.replace(pattern, (...matches: string[]) =>
        index === 3 ? `${matches[1]}${mask(matches[2])}` : mask(matches[0]),
      ),
    text,
  );
  const withAddresses = withPatternMasks.replace(addressPattern, mask);
  return withAddresses.replace(urlPattern, mask);
}

export function splitPostLinks(text: string) {
  return [{ text }];
}

