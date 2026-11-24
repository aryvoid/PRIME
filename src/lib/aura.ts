/** Cold, composed one-liners (original copy). Style only: they never tell the user to suppress feelings. */
export const LINES = [
  'Calm is a weapon.',
  'Read the room. Then own it.',
  'No one is coming. Move.',
  'Ego is fuel. Keep it under control.',
  'Precision beats noise.',
  'One move. Then the next.',
  'Quiet work. Loud results.',
  'Be hard to read, easy to rely on.',
]

export const randomLine = () => LINES[Math.floor(Math.random() * LINES.length)]

/** Stable per calendar day, so the home screen shows the same directive all day. */
export function dailyLine(date = new Date()): string {
  const n = date.getFullYear() * 372 + date.getMonth() * 31 + date.getDate()
  return LINES[n % LINES.length]
}
