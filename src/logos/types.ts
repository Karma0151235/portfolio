export type LogoDef = {
  name: string
  /** always "0 0 w h" */
  viewBox: string
  /** brand colours; more than one becomes a left-to-right gradient stroke, unless `tones` gives each path its own */
  colors: string[]
  /** closed outline paths, traced from the official artwork */
  paths: string[]
  /** each path's colour, as an index into `colors`, in place of the gradient */
  tones?: number[]
}
