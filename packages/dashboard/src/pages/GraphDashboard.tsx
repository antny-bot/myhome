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

interface GraphDashboardProps {
  onNavigateToRules?: (initData: { regionName: string; regionCode?: string; apartmentKeywords: string[] }) => void;
  /** 종합 현황에서 단지 클릭 시 단지 분석으로 이동하는 콜백 */
  onSelectComplex?: (complexName: string, lawdCode?: string) => void;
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
  const [activeTab, setActiveTab] = useState<"overview" | "complex" | "nearby" | "insight">(initialTab);

  const [filter, setFilter] = useState<GraphFilter>(() => {
    const defaultFilter: GraphFilter = {
      startDate: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString().substring(0, 7),
      endDate: new Date().toISOString().substring(0, 7),
      complexName: initialComplexName,
      lawdCode: initialLawdCode
    };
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
    return defaultFilter;
  });
  const [regionName, setRegionName] = useState(() => {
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
    const params = new URLSearchParams(window.location.search);
    const urlLawdCode = params.get("lawdCode");
    const urlRegionName = params.get("regionName");
    const urlStartDate = params.get("startDate");
    const urlEndDate = params.get("endDate");
    const urlComplexName = params.get("complexName");
    const urlTab = params.get("tab") as "overview" | "complex" | "nearby" | "insight";

    if (urlTab && ["overview", "complex", "nearby", "insight"].includes(urlTab)) {
      setActiveTab(urlTab);
    }

    if (urlLawdCode || urlComplexName) {
      const activeFilter: GraphFilter = {
        lawdCode: urlLawdCode || filter.lawdCode,
        complexName: urlComplexName || filter.complexName,
        startDate: urlStartDate || filter.startDate,
        endDate: urlEndDate || filter.endDate
      };
      setFilter(activeFilter);
      if (urlRegionName) {
        setRegionName(decodeURIComponent(urlRegionName));
      }
      if (activeTab === "overview") {
        void fetchTransactions(activeFilter);
      }
    } else {
      void fetchTransactions(filter);
    }
  }, []);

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
      onSelectComplex(complexName, lawdCode);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.analyticsTitle || "실거래 심층 분석"}
        icon={BarChart3}
      />

      {/* 탭 네비게이션 */}
      <ResponsiveTabs
        tabs={tabs}
        activeTab={activeTab}
        onChange={(tabId) => setActiveTab(tabId as "overview" | "complex" | "nearby" | "insight")}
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
                <StatCardSkeleton count={4} />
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
