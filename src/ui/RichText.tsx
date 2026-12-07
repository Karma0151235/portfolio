import { Fragment } from 'react'

/** Renders **bold** and ==vermilion== marks; everything else is plain text. */
export function RichText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|==[^=]+==)/g).filter(Boolean)
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('**') ? <b key={i}>{p.slice(2, -2)}</b>
        : p.startsWith('==') ? <span key={i} className="red">{p.slice(2, -2)}</span>
        : <Fragment key={i}>{p}</Fragment>,
      )}
    </>
  )
}
