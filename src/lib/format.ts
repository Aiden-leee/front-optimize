const wonFormatter = new Intl.NumberFormat('ko-KR')

export function formatWon(value: number): string {
  return `${wonFormatter.format(value)}원`
}

export function formatNumber(value: number): string {
  return wonFormatter.format(value)
}
