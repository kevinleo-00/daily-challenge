import { type RefObject, useEffect, useLayoutEffect, useState } from 'react';

/** Each open modal's dialog, mapped to the element that had focus when it opened. */
const openers = new WeakMap<Element, Element | null>();

/**
 * Where focus goes when a modal closes: the element that opened it. If that element is gone because
 * it sat in a modal that has closed too (an action that opens a confirm sheet), follow that modal's
 * opener instead. A removed node still knows its old ancestors, so `closest` finds the dialog.
 * If the opener itself is gone (the row of a challenge the confirm sheet just deleted), focus goes
 * to the screen's heading rather than falling to the body.
 */
function focusTarget(opener: Element | null) {
  let target = opener;
  while (target && !target.isConnected) {
    const dialog = target.closest('[role="dialog"]');
    target = dialog ? (openers.get(dialog) ?? null) : screenHeading();
  }
  return target instanceof HTMLElement ? target : null;
}

/** The current screen's heading, made focusable by script only (it is not a Tab stop). */
function screenHeading() {
  const heading = document.querySelector<HTMLElement>('main h1');
  if (heading && !heading.hasAttribute('tabindex')) heading.tabIndex = -1;
  return heading;
}

/**
 * Makes everything on the page but `layer` inert (the app, and any modal below this one), so neither
 * Tab nor a screen reader can reach what the modal covers. Returns a function that undoes it.
 */
function inertAllBut(layer: Element) {
  const others = [...document.body.children].filter((el): el is HTMLElement => el !== layer && el instanceof HTMLElement && !el.inert);
  for (const el of others) el.inert = true;
  return () => {
    for (const el of others) el.inert = false;
  };
}

/**
 * Makes a dialog modal. `layer` must be rendered as a direct child of the body (through a portal);
 * `dialog` is the focusable `role="dialog"` element inside it, or the layer itself. While mounted, the
 * rest of the page is inert and Escape calls `onClose`. Mounting moves focus into the dialog unless it
 * is already there (a field with autoFocus); unmounting returns focus to whatever had it before.
 */
export function useModal({ layer, dialog = layer, onClose }: { layer: RefObject<HTMLElement | null>; dialog?: RefObject<HTMLElement | null>; onClose: () => void }) {
  // Read while rendering, before a field inside the dialog can take focus with autoFocus.
  const [opener] = useState(() => document.activeElement);
  useLayoutEffect(() => {
    const node = dialog.current!;
    openers.set(node, opener);
    const restore = inertAllBut(layer.current!);
    if (!node.contains(document.activeElement)) node.focus({ preventScroll: true });
    return () => {
      // The opener is behind the modal, so the page has to be live again before it can take focus.
      restore();
      focusTarget(opener)?.focus({ preventScroll: true });
      // The same update can remove the opener after this runs (Delete in a confirm sheet removes the
      // challenge's row), dropping focus to the body. Once the update is done, look again.
      queueMicrotask(() => {
        if (document.activeElement === document.body) focusTarget(opener)?.focus({ preventScroll: true });
      });
    };
  }, [layer, dialog, opener]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [onClose]);
}
