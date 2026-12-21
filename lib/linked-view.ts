import { useEffect, useState } from "react";

const DRAFT_SYNC_DELAY = 250;

/**
 * Page state that a shared link, reload or Back restores. `linked` is the view read from the current URL and
 * `toHref` writes one. `change` adds a history entry; `draft` is for keystrokes and slider steps, which replace
 * the current entry after a pause. `settled` is false while the URL still trails the view.
 */
export function useLinkedView<View extends object>(linked: View, toHref: (view: View) => string) {
  const linkedHref = toHref(linked);
  // The view lives here and the URL follows it. Next applies history writes in a transition, so
  // useSearchParams lags them; it replaces the view only when the URL changes to one this component
  // did not write (Back, Forward, or a link elsewhere on the page).
  const [state, setState] = useState(() => ({ view: linked, seen: linkedHref, written: linkedHref }));
  if (linkedHref !== state.seen) {
    setState({ view: linkedHref === state.written ? state.view : linked, seen: linkedHref, written: linkedHref });
  }
  const { view, written } = state;
  const href = toHref(view);

  useEffect(() => {
    if (href === written) return;
    const timer = setTimeout(() => {
      setState((current) => ({ ...current, written: href }));
      history.replaceState(null, "", href);
    }, DRAFT_SYNC_DELAY);
    return () => clearTimeout(timer);
  }, [href, written]);

  const change = (next: Partial<View>) => {
    const target = { ...view, ...next };
    const targetHref = toHref(target);
    if (targetHref === href) return;
    // Settle a pending keystroke or slider step into the current entry so Back returns to it.
    if (href !== written) history.replaceState(null, "", href);
    setState((current) => ({ ...current, view: target, written: targetHref }));
    history.pushState(null, "", targetHref);
  };

  const draft = (next: Partial<View>) => setState((current) => ({ ...current, view: { ...current.view, ...next } }));

  return { view, settled: linkedHref === written, draft, change };
}
