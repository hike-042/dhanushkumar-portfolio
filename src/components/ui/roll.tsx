/* Rolling-letter label: on hover of the link or button it sits in, each
   letter rolls up and a copy rolls in from below, one after another.
   Screen readers get the plain text once. */
export default function Roll({ children }: { children: string }) {
  return (
    <span className="roll">
      <span className="sr-only">{children}</span>
      <span className="roll-in" aria-hidden="true">
        {Array.from(children).map((ch, i) => (
          <span key={i} className="roll-l" style={{ '--i': i } as React.CSSProperties}>
            {ch === ' ' ? ' ' : ch}
          </span>
        ))}
      </span>
    </span>
  )
}
