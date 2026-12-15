import React, { useState, useEffect } from "react";
import FilterPanel from "./graph/FilterPanel";
import OverviewTab from "./graph/OverviewTab";
import ComplexTab from "./graph/ComplexTab";
import NearbyStationTab from "./graph/NearbyStationTab";
import InsightTab from "./graph/InsightTab";
import { GraphFilter } from "@myhome/shared";
import { searchGraphTransactions } from "../api";
import { BarChart3, Building2, Compass, Sparkles } from "lucide-react";
import { useLocale } from "../lib/i18n";
import { PageHeader } from "../components/PageHeader";
import { classNames } from "../lib/format";
import { ResponsiveTabs } from "../components/common/ResponsiveTabs";
import { CardListSkeleton, ChartSkeleton, StatCardSkeleton } from "../components/ui/Skeleton";
import type { AppConfig } from "../types";
import { parseAnalyticsUrlParams } from "../lib/navigationUrl";

interface GraphDashboardProps {
  onNavigateToRules?: (initData: { regionName: string; regionCode?: string; apartmentKeywords: string[] }) => void;
  /** 종합 현황에서 단지 클릭 시 단지 분석으로 이동하는 콜백 */
  onSelectComplex?: (
    complexName: string,
    lawdCode?: string,
    areaPrefs?: { areaUnit?: "pyeong" | "m2"; areaType?: "supply" | "dedicated" }
  ) => void;
  config?: AppConfig;
  initialTab?: "overview" | "complex" | "nearby" | "insight";
  initialComplexName?: string;
  initialLawdCode?: string;
}

export default function GraphDashboard({
  onNavigateToRules,
  onSelectComplex,
  config,
  initialTab = "overview",
  initialComplexName,
  initialLawdCode
}: GraphDashboardProps) {
  const { t, locale } = useLocale();
  const tabs = [
    { id: "overview" as const, label: t.analyticsTabOverview || "종합 현황", icon: BarChart3 },
    { id: "complex" as const, label: t.analyticsTabComplex || "단지 분석", icon: Building2 },
    { id: "nearby" as const, label: t.nearbyStationTitle || "역세권 검색", icon: Compass },
    { id: "insight" as const, label: t.analyticsTabInsight || "AI 인사이트", icon: Sparkles },
  ];
  const [activeTab, setActiveTab] = useState<"overview" | "complex" | "nearby" | "insight">(() => {
    const urlTab = parseAnalyticsUrlParams(window.location.search).tab;
    return urlTab || initialTab;
  });

  const [filter, setFilter] = useState<GraphFilter>(() => {
    // 지도에서 누른 지역(URL 파라미터)이 저장된 이전 선택보다 우선한다.
    // 우선순위가 반대면 종합현황이 다른 지역으로 열린다.
    const url = parseAnalyticsUrlParams(window.location.search);
    const defaultFilter: GraphFilter = {
      startDate: url.startDate || new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString().substring(0, 7),
      endDate: url.endDate || new Date().toISOString().substring(0, 7),
      complexName: url.complexName || initialComplexName,
      lawdCode: url.lawdCode || initialLawdCode
    };
    if (!defaultFilter.lawdCode) {
      const saved = localStorage.getItem("myhome_selected_regions");
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            defaultFilter.lawdCodes = parsed.map((item: any) => item.lawdCode);
          }
        } catch (e) {
          console.error("Failed to parse saved regions", e);
        }
      }
    }
    return defaultFilter;
  });
  const [regionName, setRegionName] = useState(() => {
    const url = parseAnalyticsUrlParams(window.location.search);
    if (url.lawdCode && url.regionName) return url.regionName;
    if (url.lawdCode) return "";
    const saved = localStorage.getItem("myhome_selected_regions");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((item: any) => item.regionName || "").filter(Boolean).join(", ");
        }
      } catch (e) {
        console.error("Failed to parse saved region names", e);
      }
    }
    return "";
  });
  const [areaUnit, setAreaUnit] = useState<"pyeong" | "m2">("pyeong");
  const [areaType, setAreaType] = useState<"supply" | "dedicated">("supply");

  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchTransactions = async (currentFilter: GraphFilter = filter) => {
    setLoading(true);
    try {
      const data = await searchGraphTransactions(currentFilter);
      setTransactions(data);
    } catch (err) {
      console.error("Failed to load transactions for overview", err);
      setTransactions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // 초기 필터는 이미 URL 기준으로 만들어졌으므로 그대로 조회한다.
    void fetchTransactions(filter);

    // 뒤로/앞으로 가기로 다른 지역·탭 URL에 돌아오면 화면도 따라간다.
    const handlePopState = () => {
      const url = parseAnalyticsUrlParams(window.location.search);
      if (url.tab) setActiveTab(url.tab);
      if (url.lawdCode || url.complexName) {
        const nextFilter: GraphFilter = {
          lawdCode: url.lawdCode,
          complexName: url.complexName,
          startDate: url.startDate,
          endDate: url.endDate,
        };
        setFilter(nextFilter);
        setRegionName(url.regionName || "");
        void fetchTransactions(nextFilter);
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleTabChange = (tabId: "overview" | "complex" | "nearby" | "insight") => {
    setActiveTab(tabId);
    // 새로고침·뒤로가기에도 같은 탭이 열리도록 URL에 남긴다 (관리자 sub 탭과 같은 패턴).
    const url = new URL(window.location.href);
    url.searchParams.set("tab", tabId);
    window.history.replaceState({ ...window.history.state, tab: tabId }, "", url.toString());
  };

  const handleFilterChange = (newFilter: GraphFilter, newRegionName: string) => {
    setFilter(newFilter);
    setRegionName(newRegionName);
  };

  const handleApply = (appliedFilter?: GraphFilter) => {
    const targetFilter = appliedFilter || filter;
    if (activeTab === "overview") {
      void fetchTransactions(targetFilter);
    }
  };

  const handleSelectComplex = (complexName: string, lawdCode?: string) => {
    setFilter(prev => ({
      ...prev,
      complexName,
      lawdCode: lawdCode ?? prev.lawdCode
    }));
    setActiveTab("complex");
    if (onSelectComplex) {
      // 보던 면적 표시(전용/분양·평/㎡)를 그대로 넘겨 숫자가 바뀌지 않게 한다.
      onSelectComplex(complexName, lawdCode, { areaUnit, areaType });
    }
  };

  return (
    <div className="space-y-3">
      <PageHeader
        title={t.analyticsTitle || "실거래 심층 분석"}
        icon={BarChart3}
      />

      {/* 탭 네비게이션 */}
      <ResponsiveTabs
        tabs={tabs}
        activeTab={activeTab}
        onChange={(tabId) => handleTabChange(tabId as "overview" | "complex" | "nearby" | "insight")}
        rightAction={
          (activeTab === "overview" || activeTab === "complex") ? (
            <button
              type="button"
              onClick={() => setAreaUnit((prev) => (prev === "pyeong" ? "m2" : "pyeong"))}
              className="hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-normal bg-alternative text-[11px] font-semibold text-neutral hover:text-strong transition-colors whitespace-nowrap cursor-pointer"
              title={t.areaDisplaySettingsTitle}
            >
              <span>{areaType === "supply" ? t.areaTypeSupply : t.areaTypeDedicated}</span>
              <span className="text-assistive">·</span>
              <span className="text-primary font-bold">
                {areaUnit === "pyeong" ? t.areaUnitPyeong : t.areaUnitM2}
              </span>
            </button>
          ) : undefined
        }
      />

      {/* 종합 현황 및 단지 분석 전용 조회 카드 */}
      {(activeTab === "overview" || activeTab === "complex") && (
        <FilterPanel
          filter={filter}
          regionName={regionName}
          onFilterChange={handleFilterChange}
          onApply={handleApply}
          hideComplexSearch={activeTab === "overview"}
          areaType={areaType}
          onAreaTypeChange={setAreaType}
          areaUnit={areaUnit}
          onAreaUnitChange={setAreaUnit}
        />
      )}

      <div>
        {activeTab === "overview" && (
          <>
            {loading ? (
              <div className="space-y-4">
                <StatCardSkeleton count={4} className="md:grid-cols-4" />
                <div className="rounded-2xl border border-normal bg-elevated p-4">
                  <ChartSkeleton />
                </div>
                <CardListSkeleton count={3} />
              </div>
            ) : (
              <OverviewTab
                data={transactions}
                onSelectComplex={handleSelectComplex}
                areaUnit={areaUnit}
                areaType={areaType}
                locale={locale}
                startDate={filter.startDate}
                endDate={filter.endDate}
                filter={filter}
              />
            )}
          </>
        )}

        {activeTab === "complex" && (
          <ComplexTab
            initialComplexName={filter.complexName || "은마"}
            lawdCode={filter.lawdCode}
            areaUnit={areaUnit}
            areaType={areaType}
            startDate={filter.startDate}
            endDate={filter.endDate}
            metaFilter={{
              minHouseholds: filter.minHouseholds,
              minTotalParking: filter.minTotalParking,
              minParkingPerHousehold: filter.minParkingPerHousehold,
              minBuildYear: filter.minBuildYear,
              maxBuildYear: filter.maxBuildYear,
            }}
          />
        )}

        {activeTab === "nearby" && (
          <NearbyStationTab
            onSelectComplex={handleSelectComplex}
            onNavigateToRules={onNavigateToRules}
            hideHeader={true}
          />
        )}

        {activeTab === "insight" && (
          <InsightTab filter={filter} regionName={regionName} geminiConfigured={config?.geminiConfigured} />
        )}
      </div>
    </div>
  );
}
