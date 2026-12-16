export const customGames = ['quiz', 'imposter', 'draw', 'mime', 'relay', 'likely', 'punchline', 'sync']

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
  draw: 60, mime: 80, relay: 80, likely: 120, punchline: 140, sync: 80,
}
