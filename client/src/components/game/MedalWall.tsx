import { useState } from "react";
import {
  ACHIEVEMENTS,
  ACHIEVEMENT_GROUPS,
  ROYAL_ACHIEVEMENTS,
  type Achievement,
} from "../../systems/achievements.js";
import { medalReplay, type EndingId } from "../../systems/endings.js";
import { badgeFor } from "./badges";

/** Badge art when it was supplied, otherwise the medal's emoji. */
export function MedalBadge({ medal }: { medal: Achievement }) {
  const [broken, setBroken] = useState(false);
  const src = badgeFor(medal.code ?? medal.badge);
  if (!src || broken) return <>{medal.icon}</>;
  return (
    <img
      className="medal-badge"
      src={src}
      alt=""
      loading="lazy"
      data-badge={medal.code ?? medal.badge}
      onError={() => setBroken(true)}
    />
  );
}

export function medalCount(unlocked: readonly string[]) {
  return `${ROYAL_ACHIEVEMENTS.filter(a => unlocked.includes(a.id)).length} / ${ROYAL_ACHIEVEMENTS.length}`;
}

/**
 * 皇家冒險者勳章牆: the 44 royal medals by series, then the souvenirs. An
 * unlocked ending medal is a button that replays its ending (view only).
 */
export function MedalWall({
  unlocked,
  endings = [],
  onReplay,
}: {
  unlocked: readonly string[];
  endings?: readonly EndingId[];
  onReplay?: (target: EndingId | "gallery") => void;
}) {
  return (
    <>
      {ACHIEVEMENT_GROUPS.map(group => (
        <section key={group.id} className="medal-group" data-medal-group={group.id}>
          <h3 className="medal-group-title">{group.title}</h3>
          <div className="medal-wall" data-testid="medal-wall">
            {ACHIEVEMENTS.filter(a => a.group === group.id).map(a => {
              const got = unlocked.includes(a.id);
              const secret = a.hidden && !got;
              const replay = onReplay ? medalReplay(a.id, unlocked, endings) : null;
              const Tag = replay ? "button" : "div";
              return (
                <Tag
                  key={a.id}
                  {...(replay ? { type: "button" as const, onClick: () => onReplay!(replay) } : {})}
                  className={`medal ${replay ? "is-replay" : ""} ${got ? "is-unlocked" : ""} ${a.legend ? "is-legend" : ""} ${secret ? "is-secret" : ""}`}
                  data-medal={a.id}
                >
                  {a.code && <span className="medal-code">{a.code}</span>}
                  <span className="medal-icon">
                    {got ? <MedalBadge medal={a} /> : secret ? "❓" : badgeFor(a.code ?? a.badge) ? <MedalBadge medal={a} /> : "🔒"}
                  </span>
                  <b>【{secret ? "？？？" : a.title}】</b>
                  <em>{secret ? "隱藏成就" : a.formula}</em>
                  <small>{secret ? `謎語：${a.riddle}` : a.hint}</small>
                  {got && a.reward && <small className="medal-reward">🎁 {a.reward}</small>}
                  {replay && <span className="medal-replay">{replay === "gallery" ? "🎬 選擇要重溫的結局" : "▶ 重溫結局"}</span>}
                </Tag>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
}
