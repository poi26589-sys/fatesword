/**
 * Chapter tree map with fog of war. Everything up to two layers ahead (and
 * the chapter boss) is clear; further nodes are glowing kind silhouettes
 * named ??? under drifting mist, which lifts one layer per step.
 */
import type { CSSProperties } from "react";
import {
  chapterNodes,
  NODE_KINDS,
  chapterInfo,
  chapterSteps,
  nextChoices,
  routeNode,
  routeStep,
  SIGHT_LAYERS,
  visibleIds,
  type RouteNode,
  type RouteState,
} from "../../systems/routeMap.js";
import { CHAPTER_MAP_BG } from "./assets";
import "./routeMap.css";

function pos(n: RouteNode, steps: number) {
  return {
    x: ((n.layer - 0.5) / steps) * 100,
    y: ((n.lane + 1) / (n.lanes + 1)) * 100,
  };
}

export default function RouteMap({
  route,
  canPick,
  onPick,
  headline,
  sight = SIGHT_LAYERS,
}: {
  route: RouteState;
  /** The current node is finished and the player may walk on. */
  canPick: boolean;
  onPick: (id: string) => void;
  headline?: string;
  /** Layers revealed ahead (森林探險家 sees one more). */
  sight?: number;
}) {
  const chapter = chapterInfo(route.chapter);
  const steps = chapterSteps(route.chapter);
  const nodes = chapterNodes(route.chapter, route.seed);
  const seen = visibleIds(route, sight);
  const here = routeNode(route);
  const step = routeStep(route);
  const choices = new Set(nextChoices(route).map(n => n.id));
  const walked = new Set(route.visited);
  // Mist covers every layer past the sight range (the boss shines through).
  const frontier = Math.min(steps, step + sight);
  const fogLeft = (frontier / steps) * 100;
  const bg = CHAPTER_MAP_BG[route.chapter];
  const entrance = { x: 0, y: 50 };

  const linkClass = (a: RouteNode, b: RouteNode) => {
    if (walked.has(a.id) && walked.has(b.id)) return "is-walked";
    if (a.id === here?.id && choices.has(b.id)) return "is-open";
    if (seen.has(a.id) && seen.has(b.id)) return "is-known";
    return "is-fogged";
  };

  return (
    <div
      className={`route-map theme-${chapter.theme} ${canPick ? "can-pick" : ""}`}
      data-testid="route-map"
      data-chapter={route.chapter}
    >
      <div
        className="route-map-bg"
        style={bg ? { backgroundImage: `url(${bg})` } : undefined}
      />
      <div className="route-map-head">
        <strong>{chapter.title}</strong>
        <span>
          {chapter.tagline} · 第 {step} / {steps} 步
        </span>
        {headline && <em>{headline}</em>}
      </div>
      <div
        className="route-map-field"
        style={{ "--col": `${100 / steps}%` } as CSSProperties}
      >
        <svg
          className="route-links"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {!here &&
            nodes
              .filter(n => n.layer === 1)
              .map(n => {
                const p = pos(n, steps);
                return (
                  <line
                    key={`in-${n.id}`}
                    className="is-open"
                    x1={entrance.x}
                    y1={entrance.y}
                    x2={p.x}
                    y2={p.y}
                  />
                );
              })}
          {nodes.flatMap(a =>
            a.links.map(id => {
              const b = nodes.find(n => n.id === id)!;
              const p = pos(a, steps);
              const q = pos(b, steps);
              return (
                <line
                  key={`${a.id}-${b.id}`}
                  className={linkClass(a, b)}
                  x1={p.x}
                  y1={p.y}
                  x2={q.x}
                  y2={q.y}
                />
              );
            })
          )}
        </svg>
        {frontier < steps && (
          <div
            className="route-fog"
            style={{ left: `${fogLeft}%` }}
            aria-hidden="true"
          >
            <i />
            <i />
            <i />
          </div>
        )}
        {nodes.map(n => {
          const p = pos(n, steps);
          const visible = seen.has(n.id);
          const pickable = canPick && choices.has(n.id);
          const kind = NODE_KINDS[n.type];
          const state = n.id === here?.id
            ? "is-current"
            : walked.has(n.id)
              ? "is-walked"
              : choices.has(n.id)
                ? "is-choice"
                : !visible
                  ? "is-silhouette"
                  : n.layer <= step
                    ? "is-skipped"
                    : "is-known";
          // Only where you stand and where you can go carry a name tag; the
          // rest show it on hover / focus so 12 layers never pile up text.
          const labeled = state === "is-current" || state === "is-choice";
          return (
            <button
              key={n.id}
              type="button"
              className={`route-node kind-${n.type} ${state} ${pickable ? "is-pickable" : ""} ${labeled ? "has-label" : ""} ${p.x < 15 ? "is-edge-left" : p.x > 85 ? "is-edge-right" : ""}`}
              style={{ left: `${p.x}%`, top: `${p.y}%` }}
              disabled={!pickable}
              onClick={() => onPick(n.id)}
              data-node-id={n.id}
              aria-label={visible ? `${kind.label}：${n.name}（${n.subtitle}）` : `未探索路線・偵測到：${kind.label}`}
              title={visible ? `${n.name}\n${n.subtitle}` : `未探索路線・偵測到：${kind.label}`}
            >
              <span className="route-node-icon">{kind.icon}</span>
              <span className="route-node-name">{visible ? n.name : "???"}</span>
            </button>
          );
        })}
      </div>
      <div className="route-map-foot">
        {canPick && choices.size > 0 ? (
          <span>
            👉 選擇下一步：
            {nextChoices(route)
              .map(n => `${NODE_KINDS[n.type].icon} ${n.name}`)
              .join("　/　")}
          </span>
        ) : (
          <span>{here ? `📍 ${here.name}：${here.subtitle}` : "📍 章節入口"}</span>
        )}
      </div>
    </div>
  );
}
