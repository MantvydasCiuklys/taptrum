export const customGames = ['quiz', 'imposter', 'draw', 'mime', 'flip', 'relay', 'likely', 'punchline', 'sync']

// The host or remote must opt into this category explicitly.
export const flipAdult = 'After dark · 18+'

// Cosmetic edits shouldn't deal a question twice. Preserve meaningful
// symbols within a question (including mathematical operators).
export function questionKey(text) {
  const normalized = text.normalize('NFKC').trim().toLowerCase().replace(/\s+/gu,' ')
  return normalized.replace(/[\s?!.…¿！？]+$/u,'') || normalized
}

export const customLimits = {
  cards: 60,
  quiz: 120, choice: 60,
  imposter: 48, hint: 50,
  draw: 60, mime: 80, flip: 36, relay: 80, likely: 120, punchline: 140, sync: 80,
}
