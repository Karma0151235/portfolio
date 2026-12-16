/**
 * Hands a room's pop-up from the plan to the room page across a client navigation: where the room's floor sat on
 * screen (insets from each edge) and a still of the plan to keep behind the page while it opens out.
 */
export type Pop = { rect: number[]; shot: string | null }
let pending: Pop | null = null
export const setPop = (p: Pop) => { pending = p }
export const takePop = () => { const p = pending; pending = null; return p }
