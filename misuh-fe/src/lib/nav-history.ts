// Counts in-app page views in this tab, so Back can tell "came from MISUH!" from "opened a shared link".
let views = 0;

export function markView() {
  views += 1;
}

/** True when there is an earlier MISUH! page in this tab to go back to. */
export function canGoBackInApp() {
  return views > 1;
}
