import { Bell, CheckCircle2, Database, Send } from "lucide-react";
import { StatCard } from "../../components/StatCard";
import { useLocale } from "../../lib/i18n";
import type { DashboardState } from "../../types";

interface DashboardStatCardsProps {
  state: DashboardState;
  stats: {
    activeRules: number;
    matches: number;
    sent: number;
  };
  onNavigate?: (view: any) => void;
  isMobile?: boolean;
  /**
   * Bento 셀 내부용.
   * - 태블릿(md): 2×2 (4열 1줄이면 카드 폭이 좁아 텍스트가 세로로 떨어진다)
   * - 데스크톱(lg): 셀 높이를 채우는 카드
   */
  fill?: boolean;
}

export function DashboardStatCards({
  state,
  stats,
  onNavigate,
  isMobile = false,
  fill = false,
}: DashboardStatCardsProps) {
  const { t } = useLocale();
  const cardCls = fill ? "h-full flex flex-col justify-between" : undefined;

  const gridCls = fill
    ? "grid grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 xl:grid-rows-2 gap-3 lg:gap-4 h-full"
    : isMobile
      ? "grid grid-cols-2 gap-3"
      : "grid grid-cols-2 sm:grid-cols-4 gap-4";

  return (
    <section className={gridCls}>
      <StatCard className={cardCls} icon={Bell} label={t.activeRules} value={`${stats.activeRules}${t.unitCount}`} tone="good" />
      <StatCard className={cardCls} icon={CheckCircle2} label={t.totalMatches} value={`${stats.matches}${t.unitCount}`} />
      <StatCard
        className={cardCls}
        icon={Send}
        label={t.sentNotifications}
        value={`${stats.sent}${t.unitCount}`}
        tone={state.config.telegramConfigured ? "good" : "warn"}
        onClick={() => onNavigate && onNavigate("rules")}
      />
      <StatCard
        className={cardCls}
        icon={Database}
        label={t.systemStatus}
        value={state.config.telegramConfigured ? t.statusNormal : t.statusCheck}
      />
    </section>
  );
}
