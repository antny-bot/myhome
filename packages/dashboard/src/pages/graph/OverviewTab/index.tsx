import React, { useMemo } from "react";
import { Building2, BarChart3, TrendingUp, Award } from "lucide-react";
import { BentoGrid, BentoItem } from "../../../components/common/BentoGrid.js";
import { StatCard } from "../../../components/StatCard.js";
import { useLocale } from "../../../lib/i18n.js";
import type { OverviewTabProps } from "./types.js";
import { useOverviewData } from "./useOverviewData.js";
import { TimeSeriesSection } from "./TimeSeriesSection.js";
import { PivotTableSection } from "./PivotTableSection.js";
import { ComplexCompareSection } from "./ComplexCompareSection.js";

export function OverviewTab(props: OverviewTabProps) {
  const { t } = useLocale();
  const {
    sizeCategories,
    floorCategories,
    sizeFilter,
    setSizeFilter,
    selectedRegion,
    setSelectedRegion,
    regionOptions,
    filteredData,
    monthlyChartData,
    activeRegions,
    pivotData,
  } = useOverviewData(props);

  const kpi = useMemo(() => {
    const totalDeals = filteredData.length;
    if (totalDeals === 0) {
      return {
        totalDeals: 0,
        avgPriceText: "-",
        maxPriceText: "-",
        maxComplexHint: undefined as string | undefined,
        complexCount: 0,
      };
    }

    let sumPrice = 0;
    let maxPrice = -1;
    let maxComplex = "";
    const complexes = new Set<string>();

    for (const d of filteredData) {
      const price = Number(d.priceEok ?? 0);
      sumPrice += price;
      if (price > maxPrice) {
        maxPrice = price;
        maxComplex = d.aptName || d.complexName || "";
      }
      const key = d.complexId || d.aptName || d.complexName;
      if (key) complexes.add(String(key));
    }

    const avg = sumPrice / totalDeals;
    return {
      totalDeals,
      avgPriceText: `${avg.toFixed(2)}${t.unitDeal}`,
      maxPriceText: maxPrice > 0 ? `${maxPrice.toFixed(2)}${t.unitDeal}` : "-",
      maxComplexHint: maxComplex || undefined,
      complexCount: complexes.size,
    };
  }, [filteredData, t.unitDeal]);

  return (
    <div className="space-y-4">
      {/* 0. 핵심 요약 KPI 4종 (Bento Grid + Stagger) */}
      <BentoGrid>
        <BentoItem md={3} lg={3}>
          <StatCard
            icon={BarChart3}
            label={t.overviewKpiTotalDeals}
            value={`${kpi.totalDeals.toLocaleString("ko-KR")}${t.unitCount}`}
            tone="good"
          />
        </BentoItem>
        <BentoItem md={3} lg={3}>
          <StatCard
            icon={TrendingUp}
            label={t.overviewKpiAvgPrice}
            value={kpi.avgPriceText}
          />
        </BentoItem>
        <BentoItem md={3} lg={3}>
          <StatCard
            icon={Award}
            label={t.overviewKpiMaxPrice}
            value={kpi.maxPriceText}
          />
        </BentoItem>
        <BentoItem md={3} lg={3}>
          <StatCard
            icon={Building2}
            label={t.overviewKpiComplexCount}
            value={`${kpi.complexCount.toLocaleString("ko-KR")}${t.overviewKpiComplexUnit}`}
          />
        </BentoItem>
      </BentoGrid>

      {/* 1~3. 차트 & 피벗 & 활발 단지 Bento Grid */}
      <BentoGrid>
        <BentoItem md={6} lg={12}>
          <TimeSeriesSection
            monthlyChartData={monthlyChartData}
            selectedRegion={selectedRegion}
            setSelectedRegion={setSelectedRegion}
            regionOptions={regionOptions}
            sizeFilter={sizeFilter}
            setSizeFilter={setSizeFilter}
          />
        </BentoItem>

        <BentoItem md={6} lg={7}>
          <PivotTableSection
            sizeCategories={sizeCategories}
            floorCategories={floorCategories}
            activeRegions={activeRegions}
            pivotData={pivotData}
          />
        </BentoItem>

        <BentoItem md={6} lg={5}>
          <ComplexCompareSection
            filteredData={filteredData}
            activeRegions={activeRegions}
            onSelectComplex={props.onSelectComplex}
            filter={props.filter}
          />
        </BentoItem>
      </BentoGrid>
    </div>
  );
}

export default OverviewTab;
