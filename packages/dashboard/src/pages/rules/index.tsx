import React, { useEffect, useMemo, useState } from "react";
import { Bell, CheckCircle2, PauseCircle, Plus, ShieldAlert, ChevronRight, Gauge } from "lucide-react";
import { PageHeader } from "../../components/PageHeader.js";
import { StatCard } from "../../components/StatCard.js";
import { BentoGrid, BentoItem } from "../../components/common/BentoGrid.js";
import { TelegramGuideModal } from "../../components/TelegramGuideModal.js";
import { ResponsiveModal } from "../../components/ui/ResponsiveModal.js";
import { Button } from "../../components/ui/Button.js";
import { SegmentedControl } from "../../components/ui/SegmentedControl.js";
import { CardListSkeleton, StatCardSkeleton } from "../../components/ui/Skeleton.js";
import { useLocale } from "../../lib/i18n.js";
import type { DashboardState, WatchRule } from "../../types.js";
import { RuleForm } from "./RuleForm.js";
import { RuleList } from "./RuleList.js";

interface RulesPageProps {
  state: DashboardState | undefined;
  onChanged: () => void;
  initData?: { regionName: string; regionCode?: string; apartmentKeywords: string[] } | null;
  clearInitData?: () => void;
  onNavigate?: (view: any) => void;
  isAdmin?: boolean;
}

export function RulesPage({
  state,
  onChanged,
  initData,
  clearInitData,
  onNavigate,
  isAdmin = false,
}: RulesPageProps) {
  const { t, locale } = useLocale();
  const [editingRule, setEditingRule] = useState<WatchRule | undefined>();
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "paused">("all");
  const [isTelegramGuideOpen, setIsTelegramGuideOpen] = useState(false);

  // 지도/분석 페이지에서 initData를 가지고 진입하면 자동으로 모달 오픈
  useEffect(() => {
    if (initData) {
      setEditingRule(undefined);
      setIsFormModalOpen(true);
    }
  }, [initData]);

  const rules = state?.rules ?? [];
  const activeCount = useMemo(() => rules.filter((r) => r.enabled).length, [rules]);
  const pausedCount = useMemo(() => rules.filter((r) => !r.enabled).length, [rules]);

  const filteredRules = useMemo(() => {
    if (statusFilter === "active") return rules.filter((r) => r.enabled);
    if (statusFilter === "paused") return rules.filter((r) => !r.enabled);
    return rules;
  }, [rules, statusFilter]);

  const telegramNotConfigured = state && !state.config.telegramConfigured;

  if (!state) {
    return (
      <div className="space-y-6">
        <PageHeader title={t.rulesTitle} icon={Bell} />
        <StatCardSkeleton count={4} />
        <CardListSkeleton count={4} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.rulesTitle}
        icon={Bell}
        actions={
          !telegramNotConfigured ? (
            <Button
              size="sm"
              onClick={() => {
                setEditingRule(undefined);
                setIsFormModalOpen(true);
              }}
              disabled={!isAdmin && rules.length >= 5}
            >
              <Plus size={15} />
              <span>{t.addRuleBtn}</span>
            </Button>
          ) : undefined
        }
      />

      {telegramNotConfigured ? (
        <div className="rounded-2xl border border-warn/40 bg-warn-light p-6 shadow-xs space-y-4 animate-fade-in">
          <div className="flex items-start gap-4">
            <div className="p-2.5 bg-warn/15 text-warn rounded-xl shrink-0">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <div className="flex-1 space-y-1.5">
              <h3 className="text-sm font-bold text-strong">📬 텔레그램 알림 채널 미설정</h3>
              <p className="text-xs text-neutral leading-relaxed">
                실거래가 감시 조건 충족 시 실시간 알림을 수신하기 위한 텔레그램 연동이 설정되지 않았습니다.
                <br />
                알림 규칙을 등록하고 실행하기 전에 텔레그램 봇 토큰 및 대화방 ID를 먼저 입력해야 알림을 정상적으로
                수신하실 수 있습니다.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5 pl-0 sm:pl-12 pt-2">
            <Button size="sm" onClick={() => onNavigate?.("settings")}>
              <span>환경 설정으로 이동하여 등록하기</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setIsTelegramGuideOpen(true)}>
              <span>설정 방법 가이드 보기</span>
            </Button>
          </div>
          <TelegramGuideModal
            isOpen={isTelegramGuideOpen}
            onClose={() => setIsTelegramGuideOpen(false)}
            locale={locale}
          />
        </div>
      ) : (
        <>
          {/* 상단 요약 Bento */}
          <BentoGrid>
            <BentoItem md={3} lg={3}>
              <StatCard
                icon={CheckCircle2}
                label={t.ruleSummaryActive}
                value={`${activeCount}${t.unitCount}`}
                tone="good"
              />
            </BentoItem>
            <BentoItem md={3} lg={3}>
              <StatCard
                icon={PauseCircle}
                label={t.ruleSummaryPaused}
                value={`${pausedCount}${t.unitCount}`}
              />
            </BentoItem>
            <BentoItem md={3} lg={3}>
              <StatCard
                icon={Gauge}
                label={t.ruleSummaryQuota}
                value={isAdmin ? t.ruleSummaryUnlimited : `${rules.length} / 5`}
                tone={!isAdmin && rules.length >= 5 ? "warn" : "default"}
              />
            </BentoItem>
            <BentoItem md={3} lg={3}>
              <StatCard
                icon={Bell}
                label={t.ruleSummaryChannel}
                value={state.config.telegramConfigured ? t.ruleChannelConnected : t.ruleChannelUnconfigured}
                tone={state.config.telegramConfigured ? "good" : "warn"}
                onClick={() => onNavigate?.("settings")}
              />
            </BentoItem>
          </BentoGrid>

          {/* 목록 헤더 & 상태 필터 */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-strong tracking-tight">{t.ruleListTitle}</h2>
                <span className="text-xs font-bold text-neutral bg-elevated border border-normal px-2 py-0.5 rounded-full tabular-nums">
                  {filteredRules.length}
                  {t.unitCount}
                </span>
              </div>

              <SegmentedControl
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  { value: "all", label: `${t.ruleFilterAll} (${rules.length})` },
                  { value: "active", label: `${t.ruleFilterActive} (${activeCount})` },
                  { value: "paused", label: `${t.ruleFilterPaused} (${pausedCount})` },
                ]}
              />
            </div>

            <RuleList
              rules={filteredRules}
              onChanged={onChanged}
              onEdit={(rule) => {
                setEditingRule(rule);
                setIsFormModalOpen(true);
              }}
            />
          </div>
        </>
      )}

      {/* 3단계 위저드 모달 */}
      <ResponsiveModal
        isOpen={isFormModalOpen}
        onClose={() => {
          setIsFormModalOpen(false);
          setEditingRule(undefined);
        }}
        size="lg"
        title={editingRule ? t.ruleFormEdit : t.ruleFormCreate}
      >
        <RuleForm
          editingRule={editingRule}
          initData={initData}
          clearInitData={clearInitData}
          onSave={() => {
            setIsFormModalOpen(false);
            setEditingRule(undefined);
            onChanged();
          }}
          onCancel={() => {
            setIsFormModalOpen(false);
            setEditingRule(undefined);
          }}
          isAdmin={isAdmin}
          currentRulesCount={rules.length}
        />
      </ResponsiveModal>
    </div>
  );
}

export { RuleForm } from "./RuleForm.js";
export { RuleList } from "./RuleList.js";
export * from "./types.js";
