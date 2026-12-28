/** A short buzz to confirm a log. Browsers without vibration (iPhone Safari) or that block it get nothing. */
export function tap(): void {
  try {
    navigator.vibrate?.(10);
  } catch {
    // Vibration is a nicety: a browser that refuses it must never break logging.
  }
}
