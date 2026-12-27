/**
 * Comic battle VFX on the central arena: projectiles / beams per skill
 * family, hit bursts with floating "SLASH! -18" words, and the fusion cut-in
 * banner. Purely visual: pointer-events none, clipped to the arena (no
 * scroll). Home.tsx mounts one per cast (keyed) and unmounts it afterwards.
 */
import { useLayoutEffect, useState, type CSSProperties, type RefObject } from "react";
import { VFX_TIMING, type VfxPlan } from "../../systems/skillVfx.js";
import "./skillVfx.css";

type Point = { x: number; y: number; w: number; h: number };

function centerOf(arena: HTMLElement, el: Element | null): Point | null {
  if (!el) return null;
  const a = arena.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  return { x: r.left - a.left + r.width / 2, y: r.top - a.top + r.height / 2, w: r.width, h: r.height };
}

const SPARKS = Array.from({ length: 10 }, (_, i) => i);
const SHARDS = Array.from({ length: 6 }, (_, i) => i);

/** Burst at one hit enemy, styled by family. */
function HitBurst({ kind, at, delay, big }: { kind: string; at: Point; delay: number; big?: boolean }) {
  const style = {
    left: at.x,
    top: at.y,
    "--fx-delay": `${delay}ms`,
    "--fx-size": `${Math.max(at.w, 90) * (big ? 2.6 : 1)}px`,
  } as CSSProperties;
  return (
    <div className={`vfx-burst vfx-${kind} ${big ? "vfx-big" : ""}`} style={style} data-vfx-burst={kind}>
      {(kind === "fire" || kind === "fusion") && (
        <>
          <i className="vfx-ring" />
          {SPARKS.map(i => (
            <i key={i} className="vfx-spark" style={{ "--fx-a": `${i * 36}deg` } as CSSProperties} />
          ))}
        </>
      )}
      {kind === "ice" &&
        SHARDS.map(i => (
          <i key={i} className="vfx-hex" style={{ "--fx-a": `${i * 60}deg` } as CSSProperties} />
        ))}
      {(kind === "slash" || kind === "shadow" || kind === "poison") && (
        <>
          <i className="vfx-cut" />
          <i className="vfx-cut vfx-cut-2" />
          {kind !== "slash" && <i className="vfx-cut vfx-cut-3" />}
          {kind === "poison" && <i className="vfx-cloud" />}
          {kind === "shadow" && <i className="vfx-afterimage" />}
        </>
      )}
      {kind === "holy" && (
        <>
          <i className="vfx-pillar" />
          <i className="vfx-cross" />
        </>
      )}
      {kind === "fusion" && <i className="vfx-nova" />}
    </div>
  );
}

export default function SkillVfx({
  plan,
  arenaRef,
}: {
  plan: VfxPlan;
  arenaRef: RefObject<HTMLElement | null>;
}) {
  const [geo, setGeo] = useState<{ origin: Point; target: Point | null; hits: Record<string, Point> } | null>(null);

  useLayoutEffect(() => {
    const arena = arenaRef.current;
    if (!arena) return;
    const a = arena.getBoundingClientRect();
    const find = (id: string | null) =>
      id ? centerOf(arena, arena.querySelector(`[data-enemy-id="${CSS.escape(id)}"]`)) : null;
    const hits: Record<string, Point> = {};
    for (const h of plan.hits) {
      const p = find(h.id);
      if (p) hits[h.id] = p;
    }
    setGeo({
      // Spells fly from the hero on the left (hero-vs-monsters standoff); without
      // a hero card they rise from the skill dock below.
      origin: centerOf(arena, arena.querySelector("[data-hero-card]")) ?? {
        x: a.width * 0.5,
        y: a.height - 8,
        w: 0,
        h: 0,
      },
      target: find(plan.targetId),
      hits,
    });
  }, [plan, arenaRef]);

  if (plan.support && !plan.hits.length && plan.kind !== "fusion") return null;
  const fusion = plan.fusion;
  const hitAt = fusion ? VFX_TIMING.fusionHitAt : VFX_TIMING.hitAt;
  const burstKind = fusion ? "fusion" : plan.kind;
  const travelKind = fusion ? fusion.kind : plan.kind;
  const t = geo?.target;

  return (
    <div className="vfx-layer" aria-hidden="true" data-vfx={plan.kind}>
      {fusion && (
        <div
          className="vfx-cutin"
          style={{ "--fx-c1": fusion.colors[0], "--fx-c2": fusion.colors[1] } as CSSProperties}
          data-testid="fusion-cutin"
        >
          <span className="vfx-cutin-bolt vfx-cutin-bolt-1" />
          <strong>【{fusion.name}】</strong>
          <small>FUSION FINISHER!!</small>
          <span className="vfx-cutin-bolt vfx-cutin-bolt-2" />
        </div>
      )}
      {geo && t && travelKind === "fire" && (
        <i
          className={`vfx-projectile vfx-fireball ${fusion ? "is-fusion" : ""}`}
          style={
            {
              left: geo.origin.x,
              top: geo.origin.y,
              "--fx-dx": `${t.x - geo.origin.x}px`,
              "--fx-dy": `${t.y - geo.origin.y}px`,
              "--fx-delay": `${fusion ? VFX_TIMING.cutIn : 0}ms`,
            } as CSSProperties
          }
        />
      )}
      {geo && t && travelKind === "ice" && (
        <i
          className="vfx-projectile vfx-iceshard"
          style={
            {
              left: geo.origin.x,
              top: geo.origin.y,
              "--fx-dx": `${t.x - geo.origin.x}px`,
              "--fx-dy": `${t.y - geo.origin.y}px`,
              "--fx-delay": `${fusion ? VFX_TIMING.cutIn : 0}ms`,
            } as CSSProperties
          }
        />
      )}
      {geo &&
        plan.hits.map(h => {
          const at = geo.hits[h.id];
          if (!at) return null;
          return (
            <div key={h.id}>
              <HitBurst kind={burstKind} at={at} delay={hitAt - 120} big={!!fusion && h.id === plan.targetId} />
              {fusion && <HitBurst kind={fusion.kind} at={at} delay={hitAt - 60} />}
              <b
                className={`vfx-damage ${h.crit ? "is-crit" : ""} vfx-word-${burstKind}`}
                style={{ left: at.x, top: at.y - at.h / 2, "--fx-delay": `${hitAt}ms` } as CSSProperties}
                data-vfx-label={h.label}
              >
                {h.label}
              </b>
            </div>
          );
        })}
    </div>
  );
}

/** Hearts / feathers or a hex energy dome around the player card (top-left HUD). */
export function SupportAura({ kind, amount }: { kind: "heal" | "shield"; amount: number }) {
  return (
    <span className={`vfx-aura vfx-aura-${kind}`} aria-hidden="true" data-vfx-aura={kind}>
      {kind === "heal"
        ? SPARKS.slice(0, 8).map(i => (
            <i
              key={i}
              className={i % 2 ? "vfx-feather" : "vfx-heart"}
              style={{ "--fx-a": `${i * 12 + 6}%`, "--fx-delay": `${i * 45}ms` } as CSSProperties}
            />
          ))
        : <i className="vfx-dome" />}
      {amount > 0 && (
        <b className="vfx-aura-amount">
          {kind === "heal" ? `+${Math.round(amount)} HP` : `+${Math.round(amount)} 盾`}
        </b>
      )}
    </span>
  );
}
