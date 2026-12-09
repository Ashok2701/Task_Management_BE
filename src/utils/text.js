'use strict';

const STOP_WORDS = new Set(
  'a an and are as at be by for from has have in is it its of on or please pls the to with we our you your this that kindly hi hello team regards thanks thank'.split(
    ' '
  )
);

function normalise(text = '') {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w))
    .join(' ');
}

/** Fingerprint used to detect duplicate main tasks. */
function fingerprint(title, description = '') {
  return normalise(`${title} ${String(description).slice(0, 500)}`);
}

/** Jaccard similarity between two fingerprints (0..1). */
function similarity(a, b) {
  const A = new Set(String(a).split(' ').filter(Boolean));
  const B = new Set(String(b).split(' ').filter(Boolean));
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const w of A) if (B.has(w)) inter += 1;
  return inter / (A.size + B.size - inter);
}

module.exports = { normalise, fingerprint, similarity };
