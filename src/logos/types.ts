export type LogoDef = {
  name: string
  /** always "0 0 w h" */
  viewBox: string
  /** brand colours; more than one becomes a left-to-right gradient stroke */
  colors: string[]
  /** closed outline paths, traced from the official artwork */
  paths: string[]
  /** our own seal: ring text and a centre glyph, drawn rather than traced */
  seal?: { text: string; glyph: string }
}
