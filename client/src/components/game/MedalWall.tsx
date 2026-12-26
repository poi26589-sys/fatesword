import { useState } from "react";
import {
  ACHIEVEMENTS,
  ACHIEVEMENT_GROUPS,
  ROYAL_ACHIEVEMENTS,
  type Achievement,
} from "../../systems/achievements.js";
import { badgeFor } from "./badges";

/** Badge art when it was supplied, otherwise the medal's emoji. */
export function MedalBadge({ medal }: { medal: Achievement }) {
  const [broken, setBroken] = useState(false);
  const src = badgeFor(medal.code);
  if (!src || broken) return <>{medal.icon}</>;
  return (
    <img
      className="medal-badge"
      src={src}
      alt=""
      loading="lazy"
      data-badge={medal.code}
      onError={() => setBroken(true)}
    />
  );
}

export function medalCount(unlocked: readonly string[]) {
  return `${ROYAL_ACHIEVEMENTS.filter(a => unlocked.includes(a.id)).length} / ${ROYAL_ACHIEVEMENTS.length}`;
}

/** 皇家冒險者勳章牆: the 44 royal medals by series, then the souvenirs. */
export function MedalWall({ unlocked }: { unlocked: readonly string[] }) {
  return (
    <>
      {ACHIEVEMENT_GROUPS.map(group => (
        <section key={group.id} className="medal-group" data-medal-group={group.id}>
          <h3 className="medal-group-title">{group.title}</h3>
          <div className="medal-wall" data-testid="medal-wall">
            {ACHIEVEMENTS.filter(a => a.group === group.id).map(a => {
              const got = unlocked.includes(a.id);
              const secret = a.hidden && !got;
              return (
                <div
                  key={a.id}
                  className={`medal ${got ? "is-unlocked" : ""} ${a.legend ? "is-legend" : ""} ${secret ? "is-secret" : ""}`}
                  data-medal={a.id}
                >
                  {a.code && <span className="medal-code">{a.code}</span>}
                  <span className="medal-icon">
                    {got ? <MedalBadge medal={a} /> : secret ? "❓" : badgeFor(a.code) ? <MedalBadge medal={a} /> : "🔒"}
                  </span>
                  <b>【{secret ? "？？？" : a.title}】</b>
                  <em>{secret ? "隱藏成就" : a.formula}</em>
                  <small>{secret ? `謎語：${a.riddle}` : a.hint}</small>
                  {got && a.reward && <small className="medal-reward">🎁 {a.reward}</small>}
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
}
