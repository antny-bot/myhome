import React, { useEffect, useMemo } from "react";
import { useBreakpoint } from "../../useBreakpoint.js";
import type { DashboardState } from "../../types.js";
import { BentoGrid, BentoItem } from "../../components/common/BentoGrid.js";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog.js";
import { CardListSkeleton, ChartSkeleton, StatCardSkeleton } from "../../components/ui/Skeleton.js";
import { DesktopDashboardView } from "./DesktopDashboardView.js";
import { MobileDashboardView } from "./MobileDashboardView.js";
import { RegionCollectModal } from "./RegionCollectModal.js";
import { RegionManagerModal } from "./RegionManagerModal.js";
import { DASHBOARD_BENTO_SPANS } from "../../lib/dashboardLayout.js";
import { useDashboardMap } from "./useDashboardMap.js";
import { useRegionCollector } from "./useRegionCollector.js";

interface DashboardPageProps {
  state: DashboardState | undefined;
  onChanged?: () => void;
  onNavigate?: (view: any) => void;
  isAdmin?: boolean;
}

export function DashboardPage({ state, onChanged, onNavigate, isAdmin = false }: DashboardPageProps) {
  const { isMobile } = useBreakpoint();

  const collector = useRegionCollector({ isAdmin, onChanged });
  const {
    dbRegions,
    loadingCollect,
    collectProgress,
    shouldStopCollect,
    uiFeedback,
    setUiFeedback,
    isModalOpen,
    setIsModalOpen,
    isManagerModalOpen,
    setIsManagerModalOpen,
    modalData,
    startMonth,
    setStartMonth,
    endMonth,
    setEndMonth,
    modalError,
    deleteTarget,
    setDeleteTarget,
    loadRegions,
    openCollectModal,
    handleStopCollect,
    handleCollectSubmit,
    handleRegionDelete,
    confirmRegionDelete,
  } = collector;

  useEffect(() => {
    void loadRegions();
  }, []);

  const mapState = useDashboardMap({
    dbRegions,
    isAdmin,
    onNavigate,
    openCollectModal,
    onDeleteRegion: handleRegionDelete,
    setUiFeedback,
  });

  const {
    mapContainerRef,
    mapLoaded,
    mapError,
    searchRegionName,
    setSearchRegionName,
    handleSearchSelect,
  } = mapState;

  const stats = useMemo(() => {
    if (!state) return { activeRules: 0, matches: 0, sent: 0 };
    const rules = state.rules ?? [];
    const runs = state.checkRuns ?? [];
    const notifications = state.notifications ?? [];
    return {
      activeRules: rules.filter((rule) => rule.enabled).length,
      matches: runs.reduce((sum, run) => sum + run.matches.length, 0),
      sent: notifications.filter((item) => item.status === "sent").length,
    };
  }, [state]);

  if (!state) {
    return (
      <BentoGrid stagger={false} className="dashboard-bento">
        <BentoItem md={DASHBOARD_BENTO_SPANS.map.md} lg={DASHBOARD_BENTO_SPANS.map.lg} rows={2}>
          <div className="rounded-2xl border border-normal bg-elevated p-4 h-full">
            <ChartSkeleton heightClassName="h-[288px] lg:h-[388px] xl:h-[468px]" />
          </div>
        </BentoItem>
        <BentoItem md={DASHBOARD_BENTO_SPANS.stats.md} lg={DASHBOARD_BENTO_SPANS.stats.lg} rows={2}>
          <StatCardSkeleton count={4} className="lg:grid-cols-2 lg:h-full" />
        </BentoItem>
        <BentoItem md={DASHBOARD_BENTO_SPANS.recentRuns.md} lg={DASHBOARD_BENTO_SPANS.recentRuns.lg}>
          <CardListSkeleton count={3} />
        </BentoItem>
        <BentoItem md={DASHBOARD_BENTO_SPANS.alertHistory.md} lg={DASHBOARD_BENTO_SPANS.alertHistory.lg}>
          <CardListSkeleton count={3} />
        </BentoItem>
      </BentoGrid>
    );
  }

  const commonProps = {
    state,
    stats,
    mapLoaded,
    mapError,
    mapContainerRef,
    searchRegionName,
    setSearchRegionName,
    handleSearchSelect,
    uiFeedback,
    setUiFeedback,
    onChanged,
    onNavigate,
    dbRegionsCount: dbRegions.length,
    onOpenRegionManager: () => setIsManagerModalOpen(true),
    isAdmin,
  };

  return (
    <div className="space-y-6">
      {isMobile ? <MobileDashboardView {...commonProps} /> : <DesktopDashboardView {...commonProps} />}

      <RegionManagerModal
        isOpen={isManagerModalOpen}
        onClose={() => setIsManagerModalOpen(false)}
        dbRegions={dbRegions}
        isAdmin={isAdmin}
        onOpenCollectModal={openCollectModal}
        onDeleteRegion={handleRegionDelete}
        loadingCollect={loadingCollect}
      />

      <RegionCollectModal
        isOpen={isModalOpen}
        modalData={modalData}
        onClose={() => setIsModalOpen(false)}
        startMonth={startMonth}
        setStartMonth={setStartMonth}
        endMonth={endMonth}
        setEndMonth={setEndMonth}
        modalError={modalError}
        loadingCollect={loadingCollect}
        collectProgress={collectProgress}
        shouldStopCollect={shouldStopCollect}
        onStopCollect={handleStopCollect}
        onSubmit={handleCollectSubmit}
        onDelete={handleRegionDelete}
        isAdmin={isAdmin}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void confirmRegionDelete()}
        title="수집 지역 삭제"
        message={
          deleteTarget
            ? `${deleteTarget.regionName} (${deleteTarget.lawdCode}) 지역의 수집을 중단하고 적재된 실거래 데이터를 모두 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.`
            : ""
        }
        confirmText="수집 중지 및 삭제"
        tone="danger"
        loading={loadingCollect}
      />
    </div>
  );
}

export * from "./AlertHistorySection.js";
export * from "./DashboardStatCards.js";
export * from "./RegionCollectModal.js";
export * from "./RegionManagerModal.js";
export * from "./useDashboardMap.js";
export * from "./useRegionCollector.js";
