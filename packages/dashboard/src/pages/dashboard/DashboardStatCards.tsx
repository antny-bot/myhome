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
   * Bento 셀 내부용. 지도 옆 셀(lg=4)에서도 2×2로 배치해
   * 카드가 한 줄로 길게 늘어나 지도 면적을 빼앗지 않게 한다.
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
    ? "grid grid-cols-2 grid-rows-2 gap-3 lg:gap-4 h-full"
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
