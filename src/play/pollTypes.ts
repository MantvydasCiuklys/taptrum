export type PollState = {
  items: string[]
  period: string
  result?: {
    percentages: number[]
    ranks: number[]
    source: string
    url: string
    note: string
    license?: string
  }
}
