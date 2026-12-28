import { useState } from "react";
import { FUSIONS } from "../../data/skills.js";
import { fusionDisplayName, fusionSlots, learnable, relatedFusions, skillName } from "../../systems/fusionHints.js";
import { Modal } from "./GameUI";
import { SkillArt } from "./SkillArt";
import "./fusionBook.css";

/** 「審判之光（或靈魂虹吸）」 */
const slotText = (slot: string[]) => {
  const [first, ...others] = learnable(slot).map(skillName);
  return others.length ? `${first}（或${others.join("、")}）` : first;
};

/**
 * 混合終極技圖鑑. Opens on the recipes this hero can work towards (own class
 * skills or anything equipped now); the other tab lists all of them. Numbers
 * stay the same on both tabs.
 */
export default function FusionBook({ player, onClose }: { player: any; onClose: () => void }) {
  const [all, setAll] = useState(false);
  const mine = relatedFusions(player);
  const evil = Boolean(player?.evil);
  const tabs = [
    { all: false, label: `本職相關（${mine.length}）` },
    { all: true, label: `全部 ${FUSIONS.length} 招` },
  ];
  return (
    <Modal title="混合終極技圖鑑" kicker="FORBIDDEN RECIPES" wide onClose={onClose}>
      <div className="recipe-filter" role="group" aria-label="篩選配方">
        {tabs.map(tab => (
          <button key={tab.label} type="button" aria-pressed={all === tab.all} onClick={() => setAll(tab.all)}>
            {tab.label}
          </button>
        ))}
      </div>
      <p className="modal-intro">
        同時裝備兩招材料技能，自動解鎖。不需要轉職，也不佔技能欄。每招冷卻 3 回合。
        {!all && "這裡只列本職與目前裝備用得到的配方。"}
      </p>
      <div className="recipe-list" data-testid="recipe-list">
        {FUSIONS.map((fusion: any, i: number) =>
          all || mine.includes(fusion.id) ? (
            <article key={fusion.id} data-fusion={fusion.id}>
              <span className="recipe-number">0{i + 1}</span>
              <div>
                <h3>{fusionDisplayName(fusion, evil)}</h3>
                <p>{fusionSlots(fusion).map(slotText).join(" ＋ ")}</p>
                <small>{(evil && fusion.evilDescription) || fusion.description}</small>
              </div>
              <SkillArt id={fusion.id} className="recipe-art" />
            </article>
          ) : null
        )}
      </div>
    </Modal>
  );
}
