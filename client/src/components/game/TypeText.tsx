import { useEffect, useMemo, useRef, useState } from "react";
import { isSilentChar, playBlip } from "../../systems/soundEngine.js";

const PAUSE_AFTER = /[，。！？!?…—]/;

/**
 * Typewriter text with retro RPG blips in the speaker's voice.
 *
 * - The full sentence is always in the markup (screen-reader only), and the
 *   untyped remainder is rendered invisibly so the bubble never resizes.
 * - `instant` reveals everything at once (click-to-complete).
 * - `running={false}` holds at the current character (e.g. a later panel).
 */
export default function TypeText({
  text,
  voice,
  running = true,
  instant = false,
  speed = 34,
  onDone,
  className = "",
}: {
  text: string;
  voice?: string;
  running?: boolean;
  instant?: boolean;
  speed?: number;
  onDone?: () => void;
  className?: string;
}) {
  const chars = useMemo(() => Array.from(text), [text]);
  const [count, setCount] = useState(instant ? chars.length : 0);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  // New sentence: start over (or show it whole when instant).
  useEffect(() => {
    setCount(instant ? chars.length : 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chars]);

  useEffect(() => {
    if (instant) setCount(chars.length);
  }, [instant, chars.length]);

  useEffect(() => {
    if (!running || instant || count >= chars.length) return;
    const previous = chars[count - 1];
    const delay = previous && PAUSE_AFTER.test(previous) ? speed * 5 : speed;
    const timer = window.setTimeout(() => {
      const ch = chars[count];
      if (count % 2 === 0 && !isSilentChar(ch)) playBlip(voice);
      setCount(c => c + 1);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [running, instant, count, chars, speed, voice]);

  const done = count >= chars.length;
  useEffect(() => {
    if (done) doneRef.current?.();
  }, [done, chars]);

  return (
    <span className={`type-text ${done ? "is-done" : "is-typing"} ${className}`}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {chars.slice(0, count).join("")}
        <span className="type-rest">{chars.slice(count).join("")}</span>
      </span>
    </span>
  );
}
