import { Trash2, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import { deleteCheckRun } from "../api";
import { SectionCard } from "./SectionCard";
import { ConfirmDialog, useToast } from "./ui";
import { classNames, formatDate } from "../lib/format";
import type { CheckRun } from "../types";

export function RecentRuns({
  runs,
  onChanged,
  isOpen,
  onToggle
}: {
  runs: CheckRun[];
  onChanged?: () => void;
  isOpen: boolean;
  onToggle: () => void;
}) {
  const toast = useToast();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const openConfirmModal = (id: string) => setConfirmDeleteId(id);
  const closeConfirmModal = () => setConfirmDeleteId(null);

  async function handleConfirmDelete() {
    if (!confirmDeleteId) return;
    const id = confirmDeleteId;
    closeConfirmModal();
    setBusyId(id);
    try {
      await deleteCheckRun(id);
      onChanged?.();
    } catch {
      toast.error("삭제에 실패했습니다.");
    } finally {
      setBusyId("");
    }
  }

  return (
    <>
      <SectionCard
        compact
        title="최근 체크 결과"
        subtitle="최근 5건의 자동/수동 실행 이력"
        right={
          <button
            onClick={onToggle}
            className="flex items-center justify-center p-1.5 rounded-lg border border-normal/60 bg-elevated text-neutral hover:text-strong hover:bg-alternative transition-all"
            title={isOpen ? "접기" : "펼치기"}
          >
            {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        }
      >
        {isOpen ? (
          <div className="space-y-2.5 animate-fade-in">
            {runs.slice(0, 5).map((run) => (
              <div key={run.id} className="group flex flex-col gap-1.5 p-2.5 rounded-xl border border-normal/40 bg-alternative/40 hover:border-primary/40 transition-all">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[14px] font-bold text-strong group-hover:text-primary transition-colors truncate">{run.ruleName}</p>
                    <p className="mt-1 text-xs text-neutral leading-relaxed">{run.summary}</p>
                  </div>
                  <span
                    className={classNames(
                      "shrink-0 px-2 py-0.5 rounded text-[10px] font-bold",
                      run.matched ? "bg-emerald-500/10 text-emerald-500" : "bg-neutral/10 text-neutral"
                    )}
                  >
                    {run.matched ? `${run.matches.length}건 매칭` : "없음"}
                  </span>
                </div>

                {run.matched && (
                  <div className="mt-1">
                    <button
                      onClick={() => setExpandedId(expandedId === run.id ? null : run.id)}
                      className="text-[11px] font-bold text-primary flex items-center gap-1 hover:underline"
                    >
                      {expandedId === run.id ? "상세 내역 닫기" : "매칭 상세 내역 보기"}
                    </button>

                    {expandedId === run.id && (
                      <div className="mt-2 space-y-2 animate-fade-in">
                        {run.matches.map((m, idx) => (
                          <div key={idx} className="bg-elevated/70 p-2 rounded-lg border border-normal/40 text-[11px] flex justify-between items-center">
                            <div>
                              <span className="font-bold text-strong">{m.apartmentName}</span>
                              <span className="ml-2 text-neutral">{m.floor ? `${m.floor}층` : ""} | {m.areaM2 ? `${m.areaM2}㎡` : ""}</span>
                            </div>
                            <div className="text-right">
                              <p className="font-bold text-primary">{m.priceEok.toFixed(1)}억</p>
                              <p className="text-[10px] text-assistive">{m.dealDate}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="mt-1 flex items-center justify-between text-[10px] text-assistive pt-2 border-t border-normal/20">
                   <span>{formatDate(run.createdAt)}</span>
                   <div className="flex items-center gap-1.5">
                     <span className="bg-alternative px-1.5 py-0.5 rounded">ID: {run.id.slice(0, 6)}</span>
                     <button
                       onClick={() => openConfirmModal(run.id)}
                       disabled={busyId === run.id}
                       title="삭제"
                       className="p-1 text-neutral hover:bg-red-500/10 hover:text-red-500 rounded transition-colors disabled:opacity-50"
                     >
                       <Trash2 className="h-3 w-3" />
                     </button>
                   </div>
                </div>
              </div>
            ))}
            {runs.length === 0 && (
              <p className="text-center py-4 text-sm text-neutral">체크 실행 이력이 없습니다.</p>
            )}
          </div>
        ) : (
          <div className="text-center py-3 text-xs text-neutral cursor-pointer hover:text-strong transition-colors" onClick={onToggle}>
            이력이 접혀 있습니다. 클릭하여 실행 결과를 확인하세요. (최근 {runs.length}건)
          </div>
        )}
      </SectionCard>

      <ConfirmDialog
        isOpen={Boolean(confirmDeleteId)}
        onClose={closeConfirmModal}
        onConfirm={() => void handleConfirmDelete()}
        title="이력 삭제"
        message="이 체크 실행 결과를 삭제하시겠습니까? 삭제 후에는 복구할 수 없습니다."
        confirmText="삭제하기"
        cancelText="취소"
        tone="danger"
        loading={Boolean(busyId)}
      />
    </>
  );
}
