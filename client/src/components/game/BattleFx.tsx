import { lastingFx, type FxFlash } from "../../systems/battleFx.js";
import { FX_ART } from "./assets";
import "./battleFx.css";

/**
 * Status pictures over a fighter's portrait (the parent is position: relative).
 * Decorative: the status pills under the HP bar carry the words.
 */
export default function BattleFx({ fighter, side, flashes }: {
  fighter: any;
  side: "hero" | "enemy";
  flashes: FxFlash[];
}) {
  const lasting = lastingFx(fighter);
  return (
    <span className={`battle-fx is-${side}`} aria-hidden="true">
      {lasting.map(kind => (
        <img key={kind} className={`fx-${kind}`} data-fx={kind} src={FX_ART[kind]} alt="" draggable={false} />
      ))}
      {flashes
        .filter(f => !(lasting as string[]).includes(f.kind))
        .map(f => (
          <img key={`flash-${f.kind}`} className={`fx-${f.kind} is-flash`} data-fx={f.kind} src={FX_ART[f.kind]} alt="" draggable={false} />
        ))}
    </span>
  );
}
