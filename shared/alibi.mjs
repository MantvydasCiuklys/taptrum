export function validQuestions(value) {
  return typeof value === 'string' && /^[0-5]{3}$/.test(value) && new Set(value).size === 3
}

export function validInterview(value, suspect) {
  return typeof value === 'string' && (suspect ? /^[0-3]{3}$/ : /^[01]{3}$/).test(value)
}

// Predict whether BOTH independently chose the original detail. Matching
// each other's wrong answer doesn't make that part of their story true.
export function alibiResult(facts, suspects, statements, predictions) {
  const complete = suspects.every(id => statements[id])
  /** @type {Record<string,number>} */
  const points = {}
  const report = facts.map(({ topic, question, original }, i) => {
    const replies = suspects.map(id => statements[id]?.[i] ?? null)
    const both = replies.every(value => value === original)
    for (const [j, id] of suspects.entries()) {
      if (replies[j] === original) points[id] = (points[id] ?? 0) + (both ? 300 : 100)
    }
    const calls = Object.entries(predictions)
    if (complete) {
      for (const [id, picks] of calls) {
        if (picks[i] === Number(both)) points[id] = (points[id] ?? 0) + 300
      }
    }
    return { topic, question, original, replies, both, predicted:calls.filter(([,p])=>p[i]).length }
  })
  for (const id of Object.keys(points)) if (points[id] === 900) points[id] = 1000
  return { complete, report, points, detectives:Object.keys(predictions).length }
}
