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
   * Bento 셀 내부용. 데스크톱 지도 옆 셀(lg=3)은 컴팩트 2×2,
   * 태블릿 지도 옆 셀(md=1)은 styles.css 컨테이너 규칙으로
   * 1열 4행으로 바꿔 좁은 폭에서도 한 줄로 읽히게 한다.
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
    ? "dashboard-stat-grid grid grid-cols-2 grid-rows-2 gap-2 lg:gap-2.5 h-full"
    : isMobile
      ? "grid grid-cols-2 gap-3"
      : "grid grid-cols-2 sm:grid-cols-4 gap-4";

  return (
    <section className={gridCls}>
      <StatCard compact={fill} className={cardCls} icon={Bell} label={t.activeRules} value={`${stats.activeRules}${t.unitCount}`} tone="good" />
      <StatCard compact={fill} className={cardCls} icon={CheckCircle2} label={t.totalMatches} value={`${stats.matches}${t.unitCount}`} />
      <StatCard
        compact={fill}
        className={cardCls}
        icon={Send}
        label={t.sentNotifications}
        value={`${stats.sent}${t.unitCount}`}
        tone={state.config.telegramConfigured ? "good" : "warn"}
        onClick={() => onNavigate && onNavigate("rules")}
      />
      <StatCard
        compact={fill}
        className={cardCls}
        icon={Database}
        label={t.systemStatus}
        value={state.config.telegramConfigured ? t.statusNormal : t.statusCheck}
      />
    </section>
  );
}
