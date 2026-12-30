// Hosts save card numbers between parties. Tag the older cards in place,
// then append each new group in order. Gaps in the original labels are
// reserved for opt-in holiday cards, which already have their own topic.
export function taggedPrompts(originalCount, groups) {
  const topics = Array(originalCount)
  const additions = []
  for (const [topic, originalIds, prompts] of groups) {
    for (const id of originalIds) topics[id] = topic
    for (const prompt of prompts) {
      topics.push(topic)
      additions.push(prompt)
    }
  }
  return { additions, topics }
}
