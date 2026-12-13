/**
 * Displays a stored title in sentence case: "Real Estate & Construction" →
 * "Real estate & construction". Only ordinary capitalised words after the
 * first are lowered; acronyms and mixed-case names (CCTV, IT, AI, IoT, AMC,
 * InnoVigil) are kept. Already sentence-case titles pass through unchanged.
 */
export function sentenceCase(title) {
  const text = String(title ?? '');
  let first = true;
  return text.replace(/\S+/g, (word) => {
    if (first) {
      first = false;
      return word;
    }
    return /^[A-Z][a-z]+[,.;:]?$/.test(word) ? word.toLowerCase() : word;
  });
}
