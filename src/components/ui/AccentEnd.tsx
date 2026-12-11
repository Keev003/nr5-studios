/**
 * Prints a headline with its closing punctuation (. ? !) in burnt orange –
 * a small energy point that echoes the dot in NR.5. Use only on dark
 * backgrounds (brand book: orange is an accent, about 5 % of a surface).
 */
export function AccentEnd({ text }: { text: string }) {
  const m = text.match(/^(.*?)([.?!]+)$/s)
  if (!m) return <>{text}</>
  return (
    <>
      {m[1]}
      <span className="text-orange">{m[2]}</span>
    </>
  )
}
