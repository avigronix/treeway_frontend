// When the user last tapped, typed or scrolled. Sent with every request (X-Idle-Seconds) so the server can log an
// admin out after 1 hour with no use (bhaiya, 7 Dec), while the screens' own 60 s refreshes never count as use.
let last = Date.now();

export function markActive() {
  last = Date.now();
}

/** Whole seconds since the last tap / key / scroll (0 or more). */
export function idleSeconds(now = Date.now()): number {
  return Math.max(0, Math.floor((now - last) / 1000));
}

if (typeof window !== 'undefined') {
  for (const type of ['pointerdown', 'keydown', 'touchstart', 'wheel'] as const) {
    window.addEventListener(type, markActive, { capture: true, passive: true });
  }
}
