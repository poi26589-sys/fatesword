/**
 * The ❓ nodes' event pool: v7 has 36 side quests + 3 fixed wedding events, all
 * declared in sideQuests.js. This module only groups them by chapter.
 */
import { SIDE_QUESTS } from "./sideQuests.js";

export const ROAD_EVENTS = SIDE_QUESTS;

export const ROAD_EVENTS_BY_ID = Object.freeze(
  Object.fromEntries(ROAD_EVENTS.map(event => [event.id, event]))
);

/** 固定大型事件: one wedding rehearsal per chapter, on its first ❓ node. */
export const WEDDING_EVENTS = Object.freeze(
  Object.fromEntries(ROAD_EVENTS.filter(e => e.wedding).map(e => [e.wedding, e.id]))
);
/** SQ-12 only shows up through its chain. */
export const HERALD_ID = "herald";
/** SQ-20 稀有彩蛋: chance that a run's decks contain the goddess herself. */
export const RARE_EVENT_CHANCE = 0.35;

/** Ordinary event ids by chapter (no weddings, no herald, no rare egg). */
export const CHAPTER_EVENT_POOLS = Object.freeze(
  Object.fromEntries(
    [1, 2, 3].map(ch => [
      ch,
      Object.freeze(
        ROAD_EVENTS.filter(
          e => e.chapters.includes(ch) && !e.wedding && !e.rare && e.id !== HERALD_ID
        ).map(e => e.id)
      ),
    ])
  )
);
