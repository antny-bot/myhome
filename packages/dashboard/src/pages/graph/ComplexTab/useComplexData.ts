import React, { useState, useEffect, useMemo } from "react";
import { loadComplexDetail, loadComplexAuctions } from "../../../api/index.js";
import type { ComplexTabProps } from "./types.js";
import type { AuctionWithMatch } from "@myhome/shared";
import {
  deriveAvailableSizes,
  formatSizeLabel,
  type AreaBreakdownEntry,
} from "../../../lib/complexSize.js";

export function useComplexData({
  initialComplexName,
  lawdCode,
  areaUnit = "pyeong",
  areaType = "supply",
  startDate,
  endDate,
}: ComplexTabProps) {
  const [complexName, setComplexName] = useState(initialComplexName || "");
  const [selectedArea, setSelectedArea] = useState<number | undefined>(undefined);
  const [availableSizes, setAvailableSizes] = useState<string[]>([]);
  // 전체 평형 조회 시점의 스냅샷. 탭 라벨은 항상 이걸로 계산해야
  // 선택 평형으로 필터링된 응답 때문에 분양 숫자가 바뀌지 않는다.
  const [sizeBreakdown, setSizeBreakdown] = useState<AreaBreakdownEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [detailData, setDetailData] = useState<any>(null);
  const [auctions, setAuctions] = useState<AuctionWithMatch[]>([]);
  const [error, setError] = useState("");
  const [cache, setCache] = useState<Record<string, any>>({});

  const formatSizeString = (sizeStr: string, unit: "pyeong" | "m2") =>
    formatSizeLabel(sizeStr, unit, areaType, sizeBreakdown);

  const applySizeSnapshot = (res: any) => {
    if (res?.areaBreakdown) {
      setSizeBreakdown(res.areaBreakdown);
      setAvailableSizes(deriveAvailableSizes(res.areaBreakdown));
    }
  };

  const fetchDetail = async (name: string, area?: number) => {
    if (!name.trim()) return;
    const cacheKey = `${name}_${lawdCode ?? ""}_${area !== undefined ? area : "all"}_${startDate ?? ""}_${endDate ?? ""}`;

    if (cache[cacheKey]) {
      setDetailData(cache[cacheKey].detail);
      setAuctions(cache[cacheKey].auctions || []);
      setComplexName(name);
      if (area === undefined) applySizeSnapshot(cache[cacheKey].detail);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const [res, auctionList] = await Promise.all([
        loadComplexDetail(name, lawdCode, area, startDate, endDate),
        loadComplexAuctions(name).catch(() => [] as AuctionWithMatch[]),
      ]);
      setCache((prev) => ({ ...prev, [cacheKey]: { detail: res, auctions: auctionList } }));
      setDetailData(res);
      setAuctions(auctionList);
      setComplexName(name);

      if (area === undefined) applySizeSnapshot(res);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "단지 상세 데이터를 불러오지 못했습니다.");
      setDetailData(null);
      setAuctions([]);
    } finally {
      setLoading(false);
    }
  };

  // 단지가 바뀌면 이전 단지의 평수 선택·탭을 버린다.
  // 남겨 두면 새 단지에 없는 평형이 선택된 채로 조회된다.
  const prevComplexKeyRef = React.useRef<string>("");
  useEffect(() => {
    const key = `${initialComplexName || ""}|${lawdCode || ""}`;
    if (prevComplexKeyRef.current && prevComplexKeyRef.current !== key) {
      setSelectedArea(undefined);
      setAvailableSizes([]);
      setSizeBreakdown([]);
    }
    prevComplexKeyRef.current = key;
  }, [initialComplexName, lawdCode]);

  useEffect(() => {
    if (initialComplexName) {
      fetchDetail(initialComplexName, selectedArea);
    } else {
      setDetailData(null);
      setAuctions([]);
      setComplexName("");
    }
  }, [initialComplexName, selectedArea, lawdCode, startDate, endDate]);

  const kpiData = useMemo(() => {
    // 1. 백엔드에서 전수 계산된 단지 KPI가 제공되면 최우선 사용
    if (detailData?.kpi) {
      return detailData.kpi;
    }

    if (!detailData?.trend || detailData.trend.length === 0) return null;
    const trend = detailData.trend;
    const latest = trend[trend.length - 1];
    if (!latest) return null;

    const latestAvg = latest.평균가 || 0;
    const latestMonth = latest.month || "";

    let yoyDiff = 0;
    let yoyPercent = 0;
    let hasYoy = false;
    let yoyMonthStr = "";

    if (latestMonth) {
      const [year, month] = latestMonth.split("-").map(Number);
      yoyMonthStr = `${year - 1}-${String(month).padStart(2, "0")}`;
      const prevYearData = trend.find((d: any) => d.month === yoyMonthStr);
      if (prevYearData && prevYearData.평균가) {
        yoyDiff = Number((latestAvg - prevYearData.평균가).toFixed(2));
        yoyPercent = Number(((yoyDiff / prevYearData.평균가) * 100).toFixed(1));
        hasYoy = true;
      }
    }

    let pastYearVolume = 0;
    if (latestMonth) {
      const [year, month] = latestMonth.split("-").map(Number);
      let startYear = year;
      let startMonth = month - 11;
      if (startMonth <= 0) {
        startYear -= 1;
        startMonth += 12;
      }
      const startMonthStr = `${startYear}-${String(startMonth).padStart(2, "0")}`;
      pastYearVolume = trend
        .filter((d: any) => d.month >= startMonthStr && d.month <= latestMonth)
        .reduce((sum: number, d: any) => sum + (d.거래량 || 0), 0);
    }

    let maxPrice = 0;
    let maxMonth = "";
    trend.forEach((d: any) => {
      const price = d.최고가 || d.최대가 || d.max || d.평균가 || 0;
      if (price > maxPrice) {
        maxPrice = price;
        maxMonth = d.month;
      }
    });

    return {
      latestAvg,
      latestMonth,
      hasYoy,
      yoyDiff,
      yoyPercent,
      yoyMonthStr,
      pastYearVolume,
      maxPrice,
      maxMonth,
    };
  }, [detailData?.trend, detailData?.kpi]);

  const groupedTx = useMemo(() => {
    if (!detailData?.recentTx || detailData.recentTx.length === 0) return [];
    const groups: { dealDate: string; items: any[] }[] = [];
    detailData.recentTx.forEach((tx: any) => {
      let g = groups.find((x) => x.dealDate === tx.dealDate);
      if (!g) {
        g = { dealDate: tx.dealDate, items: [] };
        groups.push(g);
      }
      g.items.push(tx);
    });
    return groups;
  }, [detailData?.recentTx]);

  const recentTxStats = useMemo(() => {
    if (!detailData?.recentTx || detailData.recentTx.length === 0) return null;
    const prices = detailData.recentTx.map((t: any) => t.priceEok);
    const maxPrice = Math.max(...prices);
    const minPrice = Math.min(...prices);
    const sum = prices.reduce((acc: number, p: number) => acc + p, 0);
    return {
      maxPrice,
      minPrice,
      avgPrice: sum / prices.length,
      totalCount: detailData.recentTx.length,
    };
  }, [detailData?.recentTx]);

  return {
    complexName,
    selectedArea,
    setSelectedArea,
    availableSizes,
    loading,
    error,
    detailData,
    auctions,
    kpiData,
    groupedTx,
    recentTxStats,
    formatSizeString,
  };
}

export type ComplexDataState = ReturnType<typeof useComplexData>;
