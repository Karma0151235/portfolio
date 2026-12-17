export const WANDERED = 'pf.hello.wandered'

/** a page other than the plan has been opened in this tab (whatever way the visitor then comes back) */
export function noteWander(path: string) {
  if (path !== '/') try { sessionStorage.setItem(WANDERED, '1') } catch {}
}
