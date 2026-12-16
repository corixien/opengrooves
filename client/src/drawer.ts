import { useSyncExternalStore } from "react";

/**
 * Which folding panel is open on phones: the top bar's menu, the player dock, or none.
 * Portrait: the dock's "more" button folds its options. Landscape: the top bar and dock are narrow
 * icon rails on the right, and at most one of them unfolds at a time.
 */
export type Drawer = "closed" | "menu" | "dock";

let current: Drawer = "closed";
const subs = new Set<() => void>();
const subscribe = (cb: () => void) => (subs.add(cb), () => void subs.delete(cb));

export function toggleDrawer(d: Exclude<Drawer, "closed">) {
  current = current === d ? "closed" : d;
  subs.forEach((f) => f());
}

export function useDrawer(): Drawer {
  return useSyncExternalStore(subscribe, () => current);
}
