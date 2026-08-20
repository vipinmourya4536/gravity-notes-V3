// Haptics utility – wraps navigator.vibrate() with graceful fallback
// iOS and some desktops don't support vibrate, so every call is no-op safe.

export function hapticTap() {
  try {
    navigator?.vibrate?.(10);
  } catch {}
}

export function hapticSuccess() {
  try {
    navigator?.vibrate?.([10, 30, 10]);
  } catch {}
}

export function hapticError() {
  try {
    navigator?.vibrate?.([50, 20, 50]);
  } catch {}
}

export function hapticLight() {
  try {
    navigator?.vibrate?.(5);
  } catch {}
}

export function hapticMedium() {
  try {
    navigator?.vibrate?.(15);
  } catch {}
}

export function hapticHeavy() {
  try {
    navigator?.vibrate?.(25);
  } catch {}
}

export function hapticSelection() {
  try {
    navigator?.vibrate?.(8);
  } catch {}
}

export function hapticDelete() {
  try {
    navigator?.vibrate?.([15, 10, 30]);
  } catch {}
}

export function hapticThemeChange() {
  try {
    navigator?.vibrate?.([5, 10, 5, 10, 5]);
  } catch {}
}
