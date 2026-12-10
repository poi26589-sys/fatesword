import { useState } from "react";
import { Modal } from "./GameUI";
import type { SaveData } from "../../systems/saveGame";
import {
  FREE_SLOTS,
  MAX_SLOTS,
  formatSavedAt,
  nextSlotPrice,
  readLibrary,
  readSlot,
  slotSummary,
} from "../../systems/saveSlots.js";

/**
 * 皇家時光存檔庫: 9 slots (3 free). In an adventure (outside battle) a slot can
 * be written or the next locked one bought with gold; on the title screen it
 * only loads. The auto-save is listed on top.
 */
export function SaveVault({
  canSave,
  saveBlockedReason,
  gold,
  autoSave,
  onSave,
  onLoad,
  onUnlock,
  onClose,
}: {
  canSave: boolean;
  saveBlockedReason?: string;
  gold: number | null;
  autoSave: SaveData | null;
  onSave: (slot: number) => void;
  onLoad: (save: SaveData) => void;
  onUnlock: () => void;
  onClose: () => void;
}) {
  // Overwrite needs a second tap; every action re-reads the library.
  const [confirmSlot, setConfirmSlot] = useState<number | null>(null);
  const lib = readLibrary();
  const price = nextSlotPrice(lib.unlocked);
  const auto = slotSummary(autoSave);
  return (
    <Modal
      title="💾 皇家時光存檔庫"
      kicker={`SAVE VAULT · 已解鎖 ${lib.unlocked}/${MAX_SLOTS} 格`}
      wide
      onClose={onClose}
    >
      <div className="save-vault" data-testid="save-vault">
        {!canSave && saveBlockedReason && (
          <p className="save-vault-note">{saveBlockedReason}</p>
        )}
        {auto && autoSave && (
          <article className="save-slot is-auto" data-testid="save-slot-auto">
            <header>
              <b>⏱ 自動存檔</b>
              <small>{formatSavedAt(auto.savedAt)}</small>
            </header>
            <SlotBody s={auto} />
            <div className="save-slot-actions">
              <button type="button" className="secondary-button compact" onClick={() => onLoad(autoSave)}>
                📂 讀取
              </button>
            </div>
          </article>
        )}
        <div className="save-slot-grid">
          {Array.from({ length: MAX_SLOTS }, (_, i) => i + 1).map(n => {
            if (n > lib.unlocked) {
              const isNext = n === lib.unlocked + 1 && price != null;
              const affordable = gold != null && gold >= (price ?? Infinity);
              return (
                <article key={n} className="save-slot is-locked" data-testid={`save-slot-${n}`}>
                  <header>
                    <b>🔒 Slot {n}</b>
                  </header>
                  {isNext ? (
                    <button
                      type="button"
                      className="primary-button compact"
                      disabled={!canSave || !affordable}
                      onClick={onUnlock}
                      data-testid="unlock-slot"
                      title={
                        !canSave
                          ? "冒險途中（非戰鬥）才能用金幣擴充"
                          : affordable
                            ? undefined
                            : "金幣不足"
                      }
                    >
                      🔓 {price} 金解鎖
                    </button>
                  ) : (
                    <small>先解鎖前一格</small>
                  )}
                </article>
              );
            }
            const save = readSlot(n);
            const s = slotSummary(save);
            return (
              <article key={n} className={`save-slot ${s ? "is-filled" : "is-empty"}`} data-testid={`save-slot-${n}`}>
                <header>
                  <b>Slot {n}</b>
                  {n <= FREE_SLOTS && <small className="save-slot-free">免費</small>}
                  {s && <small>{formatSavedAt(s.savedAt)}</small>}
                </header>
                {s ? <SlotBody s={s} /> : <p className="save-slot-empty">（空白存檔格）</p>}
                <div className="save-slot-actions">
                  {canSave && (
                    <button
                      type="button"
                      className={`secondary-button compact ${confirmSlot === n ? "is-confirm" : ""}`}
                      data-testid={`save-to-${n}`}
                      onClick={() => {
                        if (s && confirmSlot !== n) {
                          setConfirmSlot(n);
                          return;
                        }
                        setConfirmSlot(null);
                        onSave(n);
                      }}
                    >
                      {s ? (confirmSlot === n ? "確定覆蓋？" : "💾 覆蓋存檔") : "💾 存到這格"}
                    </button>
                  )}
                  {save && (
                    <button
                      type="button"
                      className="secondary-button compact"
                      data-testid={`load-from-${n}`}
                      onClick={() => onLoad(save)}
                    >
                      📂 讀取
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}

function SlotBody({ s }: { s: NonNullable<ReturnType<typeof slotSummary>> }) {
  return (
    <div className="save-slot-body">
      <strong>{s.hero}</strong>
      <span className="save-slot-class">
        {s.className}
        {s.evil ? "（黑化）" : ""}
      </span>
      <small>
        {s.chapter} · {s.progress}
      </small>
      <small>
        ❤️ {s.hp} · 🪙 {s.gold}
      </small>
    </div>
  );
}
