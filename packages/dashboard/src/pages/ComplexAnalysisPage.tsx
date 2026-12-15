import React, { useState, useEffect } from "react";
import FilterPanel from "./graph/FilterPanel";
import ComplexTab from "./graph/ComplexTab";
import InsightTab from "./graph/InsightTab";
import { GraphFilter } from "@myhome/shared";
import { Building2, Sparkles, ArrowLeft } from "lucide-react";
import { PageHeader } from "../components/PageHeader";
import { ResponsiveTabs } from "../components/common/ResponsiveTabs";
import { useLocale } from "../lib/i18n";

interface ComplexAnalysisPageProps {
  onNavigateToRules?: (initData: { regionName: string; regionCode?: string; apartmentKeywords: string[] }) => void;
  /** 종합 현황에서 드릴다운 진입 시 초기 단지 정보 */
  initData?: { complexName: string; lawdCode?: string } | null;
  clearInitData?: () => void;
  /** 종합 현황으로 돌아가기 콜백 */
  onBackToOverview?: () => void;
  /** 진입 전 화면에서 쓰던 면적 표시 설정 (숫자가 갑자기 바뀌지 않게 승계) */
  initialAreaUnit?: "pyeong" | "m2";
  initialAreaType?: "supply" | "dedicated";
}

export default function ComplexAnalysisPage({
  initData,
  clearInitData,
  onBackToOverview,
  initialAreaUnit,
  initialAreaType,
}: ComplexAnalysisPageProps) {
  const { t, locale } = useLocale();
  const [activeTab, setActiveTab] = useState<"complex" | "insight">("complex");
  const [areaUnit, setAreaUnit] = useState<"pyeong" | "m2">(initialAreaUnit || "pyeong");
  const [areaType, setAreaType] = useState<"supply" | "dedicated">(initialAreaType || "supply");

  const tabs = [
    { id: "complex" as const, label: t.analyticsTabComplex, icon: Building2 },
    { id: "insight" as const, label: t.analyticsTabInsight, icon: Sparkles },
  ];

  const [filter, setFilter] = useState<GraphFilter>({
    startDate: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString().substring(0, 7),
    endDate: new Date().toISOString().substring(0, 7),
  });
  const [regionName, setRegionName] = useState("");

  useEffect(() => {
    if (initData) {
      setFilter((prev) => ({
        ...prev,
        complexName: initData.complexName,
        lawdCode: initData.lawdCode ?? prev.lawdCode,
      }));
      setActiveTab("complex");
      clearInitData?.();
    }
  }, [initData]);

  const handleFilterChange = (newFilter: GraphFilter, newRegionName: string) => {
    setFilter(newFilter);
    setRegionName(newRegionName);
  };

  const handleApply = () => {
    // ComplexTab은 filter prop 변경 시 자동으로 다시 조회
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        {onBackToOverview && (
          <button
            type="button"
            onClick={onBackToOverview}
            className="inline-flex items-center gap-1.5 text-sm text-neutral hover:text-primary transition-colors group cursor-pointer shrink-0"
          >
            <ArrowLeft size={15} className="group-hover:-translate-x-0.5 transition-transform" />
            <span>종합 현황으로</span>
          </button>
        )}
        <PageHeader title={t.analyticsTabComplex || "단지 분석"} icon={Building2} className="mb-0" />
      </div>

      <FilterPanel
        filter={filter}
        regionName={regionName}
        onFilterChange={handleFilterChange}
        onApply={handleApply}
        hideComplexSearch={false}
        locale={locale}
        areaType={areaType}
        onAreaTypeChange={setAreaType}
        areaUnit={areaUnit}
        onAreaUnitChange={setAreaUnit}
      />

      <ResponsiveTabs
        tabs={tabs}
        activeTab={activeTab}
        onChange={(tabId) => setActiveTab(tabId)}
        rightAction={
          activeTab === "complex" ? (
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

      <div>
        {activeTab === "complex" && (
          <ComplexTab
            initialComplexName={filter.complexName ?? ""}
            lawdCode={filter.lawdCode}
            areaUnit={areaUnit}
            areaType={areaType}
            startDate={filter.startDate}
            endDate={filter.endDate}
          />
        )}
        {activeTab === "insight" && (
          <InsightTab filter={filter} regionName={regionName} />
        )}
      </div>
    </div>
  );
}
