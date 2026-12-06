import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  Legend,
} from "recharts";
import {
  loadDailyCollectionStats,
  loadMonthlyCollectionStats,
  loadRegionCollectionStats
} from "../api";
import { DailyCollectStat, RegionCollectStat } from "@myhome/shared";
import { PageHeader } from "../components/PageHeader";
import { SectionCard } from "../components/SectionCard";
import { StatCard } from "../components/StatCard";
import {
  BentoGrid,
  BentoItem,
  ScrollSentinel,
} from "../components/common";
import {
  Button,
  ConfirmDialog,
  StatCardSkeleton,
  ChartSkeleton,
  CardListSkeleton,
} from "../components/ui";
import { useInfiniteSlice } from "../hooks/useInfiniteSlice";
import { useRegionCollector } from "./dashboard/useRegionCollector";
import { RegionManagerModal } from "./dashboard/RegionManagerModal";
import { RegionCollectModal } from "./dashboard/RegionCollectModal";
import { formatNumber, formatPrice } from "../lib/format";
import { useLocale } from "../lib/i18n";
import { Database, MapPin, Calendar, ClipboardList, TrendingUp, BarChart2, Building2 } from "lucide-react";
import {
  CHART_THEME,
  chartGridProps,
  useChartResponsive,
} from "../components/charts/index.js";

export function CollectPage({ embedded = false }: { embedded?: boolean }) {
  const { t, locale } = useLocale();
  const { xAxisProps, yAxisProps, secondaryYAxisProps } = useChartResponsive();
  const [periodTab, setPeriodTab] = useState<"recent30" | "all">("recent30");
  const [viewType, setViewType] = useState<"daily" | "monthly">("daily");
  const [chartData, setChartData] = useState<DailyCollectStat[]>([]);
  const [loadingChart, setLoadingChart] = useState(false);
  const [errorChart, setErrorChart] = useState<string | null>(null);

  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [regionData, setRegionData] = useState<RegionCollectStat[]>([]);
  const [loadingRegion, setLoadingRegion] = useState(false);
  const [errorRegion, setErrorRegion] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const {
    visibleItems: visibleRegionData,
    hasMore: hasMoreRegions,
    loadMore: loadMoreRegions,
  } = useInfiniteSlice(regionData, { initialCount: 30, step: 30 });

  const handleStatsChanged = useCallback(() => {
    setRefreshTick((prev) => prev + 1);
  }, []);

  const {
    dbRegions,
    loadRegions,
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
    loadingCollect,
    collectProgress,
    shouldStopCollect,
    handleStopCollect,
    openCollectModal,
    handleCollectSubmit,
    handleRegionDelete,
    deleteTarget,
    setDeleteTarget,
    confirmRegionDelete,
  } = useRegionCollector({ isAdmin: true, onChanged: handleStatsChanged });

  const handleOpenRegionManager = () => {
    void loadRegions();
    setIsManagerModalOpen(true);
  };

  // 1. 수집 데이터 로딩 (기간 및 보기 타입별)
  useEffect(() => {
    async function fetchStats() {
      setLoadingChart(true);
      setErrorChart(null);
      try {
        const days = periodTab === "recent30" ? 30 : undefined;
        const data = viewType === "daily"
          ? await loadDailyCollectionStats(days)
          : await loadMonthlyCollectionStats(days);
        setChartData(data);
        if (data.length > 0) {
          setSelectedDate(data[data.length - 1].collectDate);
        } else {
          setSelectedDate(null);
        }
      } catch (err: any) {
        console.error(`Failed to load ${viewType} stats`, err);
        setErrorChart(err?.message ?? "Failed to load statistics.");
      } finally {
        setLoadingChart(false);
      }
    }
    fetchStats();
  }, [periodTab, viewType, refreshTick]);

  // 2. 선택된 일자/월의 지역별 수집 데이터 로딩
  useEffect(() => {
    if (!selectedDate) { setRegionData([]); return; }
    async function fetchRegionStats() {
      setLoadingRegion(true);
      setErrorRegion(null);
      try {
        const data = await loadRegionCollectionStats(selectedDate!, viewType);
        setRegionData(data);
      } catch (err: any) {
        console.error(`Failed to load region stats for ${selectedDate}`, err);
        setErrorRegion(err?.message ?? `Failed to load stats for ${selectedDate}`);
      } finally {
        setLoadingRegion(false);
      }
    }
    fetchRegionStats();
  }, [selectedDate, viewType, refreshTick]);

  // 차트 클릭 핸들러
  const handleChartClick = (state: any) => {
    if (state && state.activeLabel) setSelectedDate(state.activeLabel);
  };

  // KPI 집계
  const kpi = useMemo(() => {
    if (chartData.length === 0) return { totalCount: 0, avgPrice: 0, totalComplex: 0 };
    const totalCount = chartData.reduce((s, d) => s + d.count, 0);
    const avgPrice =
      chartData.reduce((s, d) => s + d.avgPriceEok * d.count, 0) / totalCount;
    const maxComplex = Math.max(...chartData.map((d) => d.complexCount));
    return { totalCount, avgPrice, totalComplex: maxComplex };
  }, [chartData]);

  // 프리미엄 커스텀 툴팁
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload as DailyCollectStat;
      return (
        <div className="rounded-xl border border-normal bg-elevated p-4 shadow-xl text-xs space-y-2 min-w-[180px]">
          <p className="font-black text-strong border-b border-normal pb-2 mb-1 flex items-center gap-1.5">
            <Calendar size={13} className="text-primary" />
            {data.collectDate} {viewType === "monthly" && `(${t.dealMonth})`}
          </p>
          <div className="flex justify-between items-center gap-4">
            <span className="text-neutral flex items-center gap-1"><BarChart2 size={11} /> {t.collectCount}</span>
            <span className="font-bold font-mono text-primary tabular-nums">
              {formatNumber(data.count)} {t.unitCount}
            </span>
          </div>
          <div className="flex justify-between items-center gap-4">
            <span className="text-neutral flex items-center gap-1"><TrendingUp size={11} /> {t.avgDealPriceLabel}</span>
            <span className="font-bold font-mono tabular-nums text-primary">
              {formatPrice(data.avgPriceEok, locale)}
            </span>
          </div>
          <div className="flex justify-between items-center gap-4">
            <span className="text-neutral flex items-center gap-1"><Building2 size={11} /> {t.complexCountLabel}</span>
            <span className="font-bold font-mono text-strong tabular-nums">
              {formatNumber(data.complexCount)} {t.unitComplex}
            </span>
          </div>
        </div>
      );
    }
    return null;
  };

  // 범례 커스터마이저
  const CustomLegend = () => (
    <div className="flex items-center justify-center gap-5 mt-2 text-[11px] text-neutral">
      <span className="flex items-center gap-1.5">
        <span className="inline-block w-3 h-3 rounded-sm" style={{ backgroundColor: CHART_THEME.primary, opacity: 0.8 }} />
        {t.collectCount}
      </span>
      <span className="flex items-center gap-1.5">
        <span className="inline-block w-4 h-0.5 rounded-full" style={{ backgroundColor: CHART_THEME.accent }} />
        {t.avgDealPriceLabel}
      </span>
    </div>
  );

  const headerActions = (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        variant="secondary"
        size="sm"
        leftIcon={Database}
        onClick={handleOpenRegionManager}
      >
        {t.manageCollectRegions}
      </Button>

      {/* 기간 필터 탭 (최근 30일 / 전체) */}
      <div className="flex bg-alternative p-1 rounded-xl w-fit shadow-sm">
        <button
          onClick={() => {
            setPeriodTab("recent30");
            setSelectedDate(null);
            setRegionData([]);
          }}
          className={`whitespace-nowrap px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
            periodTab === "recent30"
              ? "bg-elevated text-primary shadow-xs"
              : "text-neutral hover:text-strong"
          }`}
        >
          {t.periodRecent30}
        </button>
        <button
          onClick={() => {
            setPeriodTab("all");
            setSelectedDate(null);
            setRegionData([]);
          }}
          className={`whitespace-nowrap px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
            periodTab === "all"
              ? "bg-elevated text-primary shadow-xs"
              : "text-neutral hover:text-strong"
          }`}
        >
          {t.periodAll}
        </button>
      </div>

      {/* 보기 방식 탭 (일자별 / 등록월별) */}
      <div className="flex bg-alternative p-1 rounded-xl w-fit shadow-sm">
        <button
          onClick={() => {
            setViewType("daily");
            setSelectedDate(null);
            setRegionData([]);
          }}
          className={`whitespace-nowrap px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
            viewType === "daily"
              ? "bg-elevated text-primary shadow-xs"
              : "text-neutral hover:text-strong"
          }`}
        >
          {t.dailyView}
        </button>
        <button
          onClick={() => {
            setViewType("monthly");
            setSelectedDate(null);
            setRegionData([]);
          }}
          className={`whitespace-nowrap px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
            viewType === "monthly"
              ? "bg-elevated text-primary shadow-xs"
              : "text-neutral hover:text-strong"
          }`}
        >
          {t.monthlyView}
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Title Header */}
      {!embedded ? (
        <PageHeader
          title={t.collectTitle}
          icon={ClipboardList}
          actions={headerActions}
        />
      ) : (
        <div className="flex flex-wrap items-center justify-end gap-2">
          {headerActions}
        </div>
      )}

      {/* KPI 카드 3종 */}
      {loadingChart && chartData.length === 0 ? (
        <BentoGrid stagger>
          <BentoItem md={2} lg={4}><StatCardSkeleton /></BentoItem>
          <BentoItem md={2} lg={4}><StatCardSkeleton /></BentoItem>
          <BentoItem md={2} lg={4}><StatCardSkeleton /></BentoItem>
        </BentoGrid>
      ) : chartData.length > 0 ? (
        <BentoGrid stagger>
          <BentoItem md={2} lg={4}>
            <StatCard
              icon={BarChart2}
              label={t.accumulatedCollectCount}
              value={`${formatNumber(kpi.totalCount)} ${t.unitCount}`}
            />
          </BentoItem>
          <BentoItem md={2} lg={4}>
            <StatCard
              icon={TrendingUp}
              label={t.totalAvgPrice}
              value={kpi.avgPrice > 0 ? `${kpi.avgPrice.toFixed(1)} ${t.unitDealWon}` : "-"}
              tone="good"
            />
          </BentoItem>
          <BentoItem md={2} lg={4}>
            <StatCard
              icon={Building2}
              label={t.maxComplexCount}
              value={`${formatNumber(kpi.totalComplex)} ${t.unitComplex}`}
            />
          </BentoItem>
        </BentoGrid>
      ) : null}

      {/* Main Bento Grid */}
      <BentoGrid stagger>
        {/* 복합 차트 섹션 */}
        <BentoItem md={6} lg={8}>
          <SectionCard
            title={viewType === "daily" ? t.dailyCollectChart : t.monthlyCollectChart}
            subtitle={selectedDate ? `${locale === "ko" ? (viewType === "daily" ? "선택일" : "선택월") : (viewType === "daily" ? "Date" : "Month")}: ${selectedDate}` : undefined}
          >
            {loadingChart ? (
              <ChartSkeleton heightClassName="h-[300px]" />
            ) : errorChart ? (
              <div className="flex items-center justify-center h-[300px] text-warn text-sm">
                {errorChart}
              </div>
            ) : chartData.length === 0 ? (
              <div className="flex items-center justify-center h-[300px] text-neutral text-sm">
                {t.noCollectRecords}
              </div>
            ) : (
              <div className="h-[300px] w-full mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={chartData}
                    onClick={handleChartClick}
                    margin={{ top: 12, right: 10, left: -10, bottom: 0 }}
                  >
                    <CartesianGrid {...chartGridProps} />
                    <XAxis
                      dataKey="collectDate"
                      {...xAxisProps}
                    />
                    {/* 좌측 Y: 수집 건수 */}
                    <YAxis
                      yAxisId="count"
                      {...yAxisProps}
                      tickFormatter={(v) => v.toLocaleString("ko-KR")}
                      domain={[(dataMin: number) => Math.max(0, Math.floor(dataMin * 0.9)), "auto"]}
                    />
                    {/* 우측 Y: 평균 거래가 (억) */}
                    <YAxis
                      yAxisId="price"
                      {...secondaryYAxisProps}
                      tick={{ fontSize: 11, fill: CHART_THEME.accent, fontFamily: "monospace" }}
                      tickFormatter={(v) => `${v}${locale === "ko" ? "억" : "B"}`}
                    />
                    <Tooltip
                      content={<CustomTooltip />}
                      cursor={{ fill: "var(--color-semantic-background-normal-alternative)", opacity: 0.4 }}
                    />
                    <Legend content={<CustomLegend />} />
                    {/* 막대: 수집 건수 */}
                    <Bar
                      yAxisId="count"
                      dataKey="count"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={36}
                    >
                      {chartData.map((entry, index) => {
                        const isSelected = entry.collectDate === selectedDate;
                        return (
                          <Cell
                            key={`cell-${index}`}
                            fill={CHART_THEME.primary}
                            opacity={isSelected ? 1.0 : 0.35}
                            className="transition-all duration-200 cursor-pointer hover:opacity-80"
                          />
                        );
                      })}
                    </Bar>
                    {/* 꺾은선: 평균 거래가 */}
                    <Line
                      yAxisId="price"
                      type="monotone"
                      dataKey="avgPriceEok"
                      stroke={CHART_THEME.accent}
                      strokeWidth={2.5}
                      dot={false}
                      activeDot={{ r: 5, stroke: CHART_THEME.accent, strokeWidth: 2, fill: "var(--color-semantic-background-elevated-normal)" }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            )}
          </SectionCard>
        </BentoItem>

        {/* 지역별 상세 통계 섹션 */}
        <BentoItem md={6} lg={4}>
          <SectionCard
            title={selectedDate ? `${selectedDate} ${viewType === "daily" ? t.selectedDateStats : t.selectedMonthStats}` : (viewType === "daily" ? t.selectedDateStats : t.selectedMonthStats)}
            right={<ClipboardList size={16} className="text-neutral" />}
          >
            <div className="h-[340px] flex flex-col justify-between">
              {loadingRegion ? (
                <CardListSkeleton count={4} />
              ) : errorRegion ? (
                <div className="flex items-center justify-center h-full text-warn text-xs">{errorRegion}</div>
              ) : !selectedDate ? (
                <div className="flex items-center justify-center h-full text-xs text-neutral text-center">
                  {viewType === "daily" ? t.selectDatePrompt : t.selectMonthPrompt}
                </div>
              ) : regionData.length === 0 ? (
                <div className="flex items-center justify-center h-full text-xs text-neutral">
                  {t.noDateRegionRecords}
                </div>
              ) : (
                <div className="space-y-2 h-full overflow-y-auto pr-1">
                  {visibleRegionData.map((item, idx) => (
                    <div
                      key={item.lawdCode}
                      className="flex justify-between items-center py-2.5 px-3 bg-alternative hover:bg-normal rounded-xl transition-colors border border-normal/30 animate-stagger-in"
                      style={{ "--stagger-idx": Math.min(idx, 12) } as React.CSSProperties}
                    >
                      <div className="min-w-0 flex-1 pr-3">
                        <div className="text-[13px] font-bold text-strong truncate flex items-center gap-1">
                          <span className="text-[10px] text-assistive font-mono w-4 shrink-0">{idx + 1}</span>
                          <MapPin size={11} className="text-neutral flex-shrink-0" />
                          {item.regionName}
                        </div>
                        <div className="text-[10px] text-neutral/70 font-mono mt-0.5 pl-4">
                          {item.lawdCode}
                        </div>
                      </div>
                      <div className="flex-shrink-0 text-right">
                        <span className="text-xs font-black font-mono text-primary bg-primary/10 border border-primary/20 px-2.5 py-0.5 rounded-full">
                          {item.count.toLocaleString()}{t.unitCount}
                        </span>
                      </div>
                    </div>
                  ))}
                  <ScrollSentinel
                    hasMore={hasMoreRegions}
                    onLoadMore={loadMoreRegions}
                    loadedCount={visibleRegionData.length}
                    totalCount={regionData.length}
                  />
                </div>
              )}
            </div>
          </SectionCard>
        </BentoItem>
      </BentoGrid>

      <RegionManagerModal
        isOpen={isManagerModalOpen}
        onClose={() => setIsManagerModalOpen(false)}
        dbRegions={dbRegions}
        isAdmin={true}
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
        isAdmin={true}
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
