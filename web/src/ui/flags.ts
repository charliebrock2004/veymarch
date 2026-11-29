// Feature flags: localStorage `veyrmarch.ff.<name>` = "1". Off until accepted (backlog A.1).
// Active names are written to <html data-ff="..."> so styles can follow them.
const NAMES = ["u01", "u20"] as const;
export type Flag = (typeof NAMES)[number];

export function ff(name: Flag): boolean {
  try {
    return localStorage.getItem(`veyrmarch.ff.${name}`) === "1";
  } catch {
    return false;
  }
}

export function applyFlags(root: HTMLElement = document.documentElement) {
  const on = NAMES.filter(ff);
  if (on.length) root.dataset.ff = on.join(" ");
  else delete root.dataset.ff;
}
