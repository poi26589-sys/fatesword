import { FX_ART, VFX_PERSUADE_CHAT } from "./assets";
import "./persuadeScene.css";

type Actor = { name: string; src: string };

/**
 * 嘴遁小劇場, above the dice of the 嘴遁檢定: hero (left, facing right) and foe
 * (right, facing left) talk past each other in turns until `result` is known.
 * The hero's last bubble shows how it went over; a persuaded foe hops off.
 */
export default function PersuadeScene({ hero, foe, result, note }: {
  hero: Actor;
  foe: Actor;
  /** null while the dice are still rolling. */
  result: "win" | "fail" | null;
  /** 「魔物(中式)好感度 +1（目前 +1）」, shown on a win. */
  note: string;
}) {
  return (
    <div className={`persuade-scene ${result ? `is-${result}` : "is-talking"}`} data-testid="persuade-scene" data-result={result ?? "talking"}>
      <div className="persuade-stage" aria-hidden="true">
        <img className="persuade-actor is-hero" src={hero.src} alt="" draggable={false} />
        <img className="persuade-actor is-foe" src={foe.src} alt="" draggable={false} />
        {result ? (
          <img
            key={result}
            className="persuade-bubble is-verdict"
            src={FX_ART[result === "win" ? "persuade-win" : "persuade-fail"]}
            alt=""
            draggable={false}
          />
        ) : (
          <>
            <img className="persuade-bubble is-hero" src={VFX_PERSUADE_CHAT} alt="" draggable={false} />
            <img className="persuade-bubble is-foe" src={VFX_PERSUADE_CHAT} alt="" draggable={false} />
          </>
        )}
      </div>
      <p className="persuade-caption" role="status">
        {result === "win" ? (
          <b>👾 {note}</b>
        ) : result === "fail" ? (
          `${foe.name}：「……所以呢？」`
        ) : (
          <>
            {hero.name}與{foe.name}雞同鴨講中
            <i className="persuade-dots" aria-hidden="true" />
          </>
        )}
      </p>
    </div>
  );
}
