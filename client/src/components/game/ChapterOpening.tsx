import { ArrowRight } from "lucide-react";
import { chapterInfo } from "../../systems/routeMap.js";
import { CHAPTER_CG } from "./assets";
import { SafeImage } from "./RoyalUI";
import "./v7.css";

const LINES: Record<number, string> = {
  1: "晨霧裡，歪掉的路標指著四個方向。遠處有人在野餐，還有人在小聲練習《甜蜜情話 100 句》……",
  2: "整條溫泉街都飄著粉紅色的愛心泡泡。VIP 湯屋門口掛著一塊木牌：「今日包場，撒旦。」",
  3: "雙喜燈籠、哥德石柱和鳥居擠在同一條走廊上。大門後面，就是別西卜的寢宮了。",
};

/** 章節開場 CG (CG-CH1～3). */
export default function ChapterOpening({ chapter, onStart }: { chapter: number; onStart: () => void }) {
  const info = chapterInfo(chapter);
  return (
    <section className="chapter-opening" role="dialog" aria-modal="true" aria-label={info.title} data-testid="chapter-opening" data-chapter={chapter}>
      <SafeImage className="chapter-opening-art" src={CHAPTER_CG[chapter]} alt={`${info.title}開場插畫`} />
      <div className="chapter-opening-copy">
        <h2>{info.title}</h2>
        <p>{LINES[chapter] ?? info.tagline}</p>
        <button type="button" className="primary-button" onClick={onStart} data-testid="chapter-opening-start" autoFocus>
          踏入{info.short} <ArrowRight size={18} />
        </button>
      </div>
    </section>
  );
}
