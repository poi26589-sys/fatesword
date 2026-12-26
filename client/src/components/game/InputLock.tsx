/**
 * One input lock for the altar and its trials. Controls are locked
 *  - "busy":   while something plays or covers them (dice tumbling, a pop-up);
 *  - "settle": right after the screen changed, until the pointer has rested, so
 *    the rest of a click spree never lands on whatever appeared under it.
 */
import { useEffect, useState, type ReactNode, type SyntheticEvent } from "react";
import "./inputLock.css";

/** How long the pointer must rest on a new screen before it accepts clicks. */
export const INPUT_SETTLE_MS = 350;
/** Timed trials change question mid-countdown: shorter pause there. */
export const TRIAL_SETTLE_MS = 220;

export type InputLock = {
  locked: boolean;
  state: "busy" | "settle" | undefined;
  /** Capture-phase guard: a locked area swallows the event before any handler. */
  guard: Record<
    "onClickCapture" | "onDoubleClickCapture" | "onPointerDownCapture" | "onMouseDownCapture" | "onContextMenuCapture",
    (event: SyntheticEvent) => void
  >;
};

export function useInputLock(screen: string, busy = false, settleMs = INPUT_SETTLE_MS): InputLock {
  const [openScreen, setOpenScreen] = useState<string | null>(null);
  const settling = openScreen !== screen;
  useEffect(() => {
    if (!settling) return;
    let timer = 0;
    const restart = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setOpenScreen(screen), settleMs);
    };
    restart();
    // Still clicking? Wait until it stops.
    window.addEventListener("pointerdown", restart, true);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pointerdown", restart, true);
    };
  }, [settling, screen, settleMs]);
  const locked = busy || settling;
  const swallow = (event: SyntheticEvent) => {
    if (!locked) return;
    event.preventDefault();
    event.stopPropagation();
  };
  return {
    locked,
    state: busy ? "busy" : settling ? "settle" : undefined,
    guard: {
      onClickCapture: swallow,
      onDoubleClickCapture: swallow,
      onPointerDownCapture: swallow,
      onMouseDownCapture: swallow,
      onContextMenuCapture: swallow,
    },
  };
}

/** Really disables every button inside (a disabled fieldset), plus the guard. */
export function InputGate({ lock, children }: { lock: InputLock; children: ReactNode }) {
  return (
    <fieldset className="input-gate" disabled={lock.locked} data-input-lock={lock.state} {...lock.guard}>
      {children}
    </fieldset>
  );
}
