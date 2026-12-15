import React, { useState } from "react";
import { Building2, History, Pencil, Play, RefreshCw, Trash2 } from "lucide-react";
import { deleteRule, logActivity, patchRule, runRule } from "../../api.js";
import { classNames, formatDate } from "../../lib/format.js";
import { useLocale } from "../../lib/i18n.js";
import { useInfiniteSlice } from "../../hooks/useInfiniteSlice.js";
import { ScrollSentinel } from "../../components/common/ScrollSentinel.js";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog.js";
import { ResponsiveModal } from "../../components/ui/ResponsiveModal.js";
import { Button } from "../../components/ui/Button.js";
import type { ComparisonCriteria, WatchRule } from "../../types.js";

interface RuleListProps {
  rules: WatchRule[];
  onChanged: () => void;
  onEdit: (rule: WatchRule) => void;
}

export function RuleList({ rules, onChanged, onEdit }: RuleListProps) {
  const { t, locale } = useLocale();
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<WatchRule | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [keywordsModalRule, setKeywordsModalRule] = useState<WatchRule | null>(null);

  const { visibleItems, hasMore, loadMore, totalCount } = useInfiniteSlice(rules, {
    initialCount: 12,
    step: 12,
    resetKey: rules,
  });

  const comparisonLabels: Record<ComparisonCriteria, string> = {
    none: t.comparisonCriteriaNone,
    parking: t.comparisonCriteriaParking,
    large_complex: t.comparisonCriteriaLargeComplex,
    transit: t.comparisonCriteriaTransit,
    newer: t.comparisonCriteriaNewer,
    livability: t.comparisonCriteriaLivability,
  };

  async function run(id: string) {
    setBusyId(id);
    setError("");
    try {
      await runRule(id);
      const rule = rules.find((r) => r.id === id);
      void logActivity("rule_test", `알림 규칙 즉시 실행 테스트: ${rule?.name || id}`, { ruleId: id });
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "체크 실행에 실패했습니다.");
    } finally {
      setBusyId("");
    }
  }

  async function confirmRemove() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteRule(deleteTarget.id);
      void logActivity("rule_delete", `알림 규칙 삭제: ${deleteTarget.name || deleteTarget.id}`, {
        ruleId: deleteTarget.id,
      });
      setDeleteTarget(null);
      onChanged();
    } catch {
      setError("삭제에 실패했습니다.");
    } finally {
      setDeleting(false);
    }
  }

  if (rules.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-normal bg-elevated p-10 text-center text-sm text-neutral">
        {t.noRules}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {error && (
        <p className="rounded-xl bg-warn-light border border-warn/30 px-4 py-3 text-sm text-warn font-medium">
          {error}
        </p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
        {visibleItems.map((rule, idx) => {
          const keywordLen = rule.apartmentKeywords?.length ?? 0;
          return (
            <article
              key={rule.id}
              style={idx < 10 ? ({ "--stagger-idx": idx } as React.CSSProperties) : undefined}
              className={classNames(
                "rounded-2xl border border-normal bg-elevated p-3 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between gap-2.5",
                idx < 10 && "animate-stagger-in"
              )}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-bold text-strong truncate">{rule.name}</h3>
                  {(rule.kind === "auction" || rule.kind === "both") && (
                    <span className="bg-warn-light text-warn px-1.5 py-0.5 rounded text-[11px] font-bold">
                      {rule.kind === "auction" ? t.ruleKindAuction : t.ruleKindBoth}
                      {rule.maxFailedCount !== undefined
                        ? ` (≤${t.auctionFailedCount.replace("{count}", String(rule.maxFailedCount))})`
                        : ""}
                    </span>
                  )}
                  {!rule.enabled && (
                    <span className="bg-alternative text-neutral px-1.5 py-0.5 rounded text-[11px] font-bold border border-normal">
                      {t.ruleSuspended}
                    </span>
                  )}
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-neutral">
                  <span className="font-semibold text-strong bg-alternative px-2 py-0.5 rounded">
                    {rule.regionName}
                  </span>

                  {rule.apartmentKeywords && keywordLen > 0 ? (
                    keywordLen === 1 ? (
                      <span className="text-[11px] bg-primary-light text-primary px-2 py-0.5 rounded font-bold">
                        {rule.apartmentKeywords[0]}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setKeywordsModalRule(rule)}
                        className="text-[11px] bg-primary-light text-primary px-2 py-0.5 rounded font-bold hover:opacity-80 transition-opacity cursor-pointer"
                        title={t.ruleKeywordsModalTitle}
                      >
                        {locale === "ko"
                          ? `${rule.apartmentKeywords[0]} 외 ${keywordLen - 1}곳`
                          : `${rule.apartmentKeywords[0]} & ${keywordLen - 1} others`}
                      </button>
                    )
                  ) : (
                    <span className="text-[11px] bg-primary-light text-primary px-2 py-0.5 rounded font-bold">
                      {t.ruleAllComplexes}
                    </span>
                  )}

                  <span className="text-[11px] bg-primary-light text-primary px-2 py-0.5 rounded font-bold tabular-nums">
                    {locale === "ko"
                      ? `${rule.minPriceEok ?? 0}억~${rule.maxPriceEok ? rule.maxPriceEok + "억" : t.ruleUnlimited}`
                      : `${rule.minPriceEok ?? 0} Eok ~ ${rule.maxPriceEok ? rule.maxPriceEok + " Eok" : t.ruleUnlimited}`}
                  </span>

                  {(rule.minArea !== undefined || rule.maxArea !== undefined) && (
                    <span className="text-[11px] bg-signal-light text-signal px-2 py-0.5 rounded font-bold tabular-nums">
                      {rule.minArea ?? 0}㎡ ~ {rule.maxArea ? rule.maxArea + "㎡" : t.ruleUnlimited}
                      <span className="text-[10px] font-normal ml-1">
                        ({rule.minArea ? Math.round(rule.minArea / 3.3) : 0}평~
                        {rule.maxArea ? Math.round(rule.maxArea / 3.3) : "무제한"})
                      </span>
                    </span>
                  )}

                  <span className="text-[11px] text-neutral bg-alternative/70 px-2 py-0.5 rounded border border-normal/50 font-medium">
                    {t.ruleRecentTrack}
                  </span>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral">
                  <span className="bg-alternative border border-normal px-2 py-0.5 rounded leading-tight">
                    {comparisonLabels[rule.comparisonCriteria]}
                  </span>
                  <span className="tabular-nums">
                    {locale === "ko" ? `${rule.alertTime || "09:00"} 알림` : `Alert at ${rule.alertTime || "09:00"}`}
                  </span>
                  <span className="flex items-center gap-1 tabular-nums">
                    <History className="h-3 w-3" /> {formatDate(rule.lastCheckedAt)} {t.ruleLastChecked}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-1.5 pt-3 border-t border-normal/40 shrink-0 flex-wrap">
                <button
                  type="button"
                  className="p-2 min-h-[38px] min-w-[38px] flex items-center justify-center text-neutral hover:bg-alternative hover:text-strong rounded-lg transition-colors cursor-pointer"
                  title={t.ruleEdit}
                  onClick={() => onEdit(rule)}
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  className="p-2 min-h-[38px] min-w-[38px] flex items-center justify-center text-neutral hover:bg-warn-light hover:text-warn rounded-lg transition-colors cursor-pointer"
                  title={t.ruleDelete}
                  onClick={() => setDeleteTarget(rule)}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                <div className="h-5 w-px bg-normal mx-1 hidden sm:block" />
                <button
                  type="button"
                  className={classNames(
                    "whitespace-nowrap shrink-0 px-3 py-2 text-xs font-bold rounded-lg transition-colors border cursor-pointer",
                    rule.enabled
                      ? "bg-elevated border-normal text-strong hover:bg-alternative"
                      : "bg-primary border-primary text-white hover:opacity-90"
                  )}
                  onClick={async () => {
                    const nextEnabled = !rule.enabled;
                    await patchRule(rule.id, { enabled: nextEnabled });
                    void logActivity(
                      "rule_update",
                      `알림 규칙 상태 변경 (${nextEnabled ? "활성화" : "일시정지"}): ${rule.name}`,
                      { ruleId: rule.id, enabled: nextEnabled }
                    );
                    onChanged();
                  }}
                >
                  {rule.enabled ? t.rulePause : t.ruleResume}
                </button>
                <button
                  type="button"
                  className="whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 bg-strong px-3.5 py-2 text-xs font-bold text-normal rounded-lg disabled:opacity-50 hover:opacity-90 transition-opacity cursor-pointer"
                  disabled={busyId === rule.id || !rule.enabled}
                  onClick={() => void run(rule.id)}
                >
                  {busyId === rule.id ? (
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Play className="h-3.5 w-3.5" />
                  )}
                  {busyId === rule.id ? t.ruleRunProgress : t.ruleRunNow}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {totalCount > 12 && (
        <ScrollSentinel
          hasMore={hasMore}
          onLoadMore={loadMore}
          loadedCount={visibleItems.length}
          totalCount={totalCount}
        />
      )}

      {/* 삭제 확인 다이얼로그 */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void confirmRemove()}
        title={t.ruleDeleteTitle}
        message={deleteTarget ? `${deleteTarget.name}: ${t.deleteConfirm}` : t.deleteConfirm}
        confirmText={t.ruleDelete}
        tone="danger"
        loading={deleting}
      />

      {/* 대상 단지 목록 미니 모달 */}
      <ResponsiveModal
        isOpen={Boolean(keywordsModalRule)}
        onClose={() => setKeywordsModalRule(null)}
        size="sm"
        title={
          <span className="inline-flex items-center gap-2">
            <Building2 size={16} className="text-primary" />
            <span>{t.ruleKeywordsModalTitle}</span>
          </span>
        }
        description={keywordsModalRule?.name}
        footer={
          <Button size="sm" onClick={() => setKeywordsModalRule(null)}>
            {t.close}
          </Button>
        }
      >
        <div className="flex flex-wrap gap-2">
          {(keywordsModalRule?.apartmentKeywords || []).map((apt) => (
            <span
              key={apt}
              className="px-2.5 py-1 rounded-full bg-primary-light text-primary border border-primary/20 text-xs font-semibold"
            >
              {apt}
            </span>
          ))}
        </div>
      </ResponsiveModal>
    </div>
  );
}
