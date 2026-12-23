// Six tins, three balls: what falls when one is hit. Pure, so it can be tested without a fair.
export const TINS: readonly [x: number, row: number][] = [[-1, 0], [0, 0], [1, 0], [-0.5, 1], [0.5, 1], [0, 2]]
export const BALLS = 3, REACH = 0.36
/** What is still standing after a ball at `x` (tins are one apart). A tin with nothing under one side of it comes down too. */
export function thrown(up: readonly number[], x: number): number[] {
  const hit = up.filter((i) => TINS[i][1] === Math.min(...up.map((j) => TINS[j][1]))).map((i) => [i, Math.abs(TINS[i][0] - x)] as const).filter(([, d]) => d <= REACH).sort((a, b) => a[1] - b[1])[0]
  let left = hit ? up.filter((i) => i !== hit[0]) : [...up]
  for (const row of [1, 2]) left = left.filter((i) => TINS[i][1] !== row || TINS.filter(([a, r]) => r === row - 1 && Math.abs(a - TINS[i][0]) === 0.5).every(([a, r]) => left.some((j) => TINS[j][0] === a && TINS[j][1] === r)))
  return left
}
/** Where the aim is after `ms`, a little quicker with every ball. */
export const aimAt = (ms: number, ball: number): number => Math.sin((ms / 1000) * (1.9 + ball * 0.55)) * 1.45
