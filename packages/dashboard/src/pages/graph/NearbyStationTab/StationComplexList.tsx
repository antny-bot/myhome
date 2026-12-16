import React, { useRef } from "react";
import {
  Database,
  Zap,
  Bell,
  ArrowRight,
  Download,
  Loader2,
} from "lucide-react";
import { useLocale } from "../../../lib/i18n.js";
import { useInfiniteSlice } from "../../../hooks/useInfiniteSlice.js";
import { ScrollSentinel } from "../../../components/common/ScrollSentinel.js";
import type { NearbyStationDataState } from "./useNearbyStationData.js";
import type { MergedStationComplex } from "./types.js";

interface StationComplexListProps {
  state: NearbyStationDataState;
  /** 목록 항목 클릭: 우측 상세 패널(모바일 시트 peek)을 연다. */
  onSelectStationComplex: (complex: MergedStationComplex) => void;
  selectedName?: string | null;
  onSelectComplex: (complexName: string, lawdCode?: string) => void;
  onNavigateToRules?: (initData: {
    regionName: string;
    regionCode?: string;
    apartmentKeywords: string[];
  }) => void;
  onPanTo?: (lat: number, lng: number) => void;
}

export function StationComplexList({
  state,
  onSelectStationComplex,
  selectedName,
  onSelectComplex,
  onNavigateToRules,
  onPanTo,
}: StationComplexListProps) {
  const { t } = useLocale();
  const listRef = useRef<HTMLDivElement>(null);

  const { mergedComplexes, searchResult, fetchingComplex } = state;
  const { visibleItems, hasMore, loadMore, totalCount } = useInfiniteSlice(mergedComplexes, {
    initialCount: 20,
    step: 20,
    resetKey: mergedComplexes,
  });

  return (
    <div className="bg-elevated border border-normal rounded-2xl shadow-xl flex flex-col h-full min-h-0 overflow-hidden">
      {/* 타이틀 헤더 */}
      <div className="flex items-center justify-between border-b border-normal px-4 py-3 shrink-0 select-none">
        <span className="text-xs font-black text-strong flex items-center gap-1.5">
          <Database size={13} className="text-primary" />
          {t.nearbyComplexesTitle || "반경 내 단지 정보"}
        </span>
        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-primary-light text-primary tabular-nums">
          {mergedComplexes.length} {t.unitComplex || "개"}
        </span>
      </div>

      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {mergedComplexes.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center px-4 py-8">
            <Zap className="text-assistive h-8 w-8 mb-2" />
            <p className="text-xs font-semibold text-neutral">반경 내 단지 정보가 없습니다.</p>
          </div>
        ) : (
          <div className="flex-1 flex flex-col min-h-0">
            {onNavigateToRules && searchResult && searchResult.complexes.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const first = searchResult.complexes[0];
                  onNavigateToRules({
                    regionName: first.regionName,
                    regionCode: first.lawdCode,
                    apartmentKeywords: searchResult.complexes.map((c) => c.name),
                  });
                }}
                className="w-full py-2 bg-signal hover:opacity-90 text-white text-xs font-bold flex items-center justify-center gap-2 transition-opacity shrink-0 cursor-pointer"
                title={t.alertRegisterTip || "반경 내 모든 단지를 관심 조건 알림 규칙으로 등록합니다."}
              >
                <Bell size={13} />
                {t.allComplexAlertRegister || "전체 단지 알림 등록"} ({searchResult.complexes.length}
                {t.unitComplex || "개"})
              </button>
            )}

            {/* 통합 스크롤 리스트 */}
            <div ref={listRef} className="flex-1 overflow-y-auto p-2 space-y-1.5">
              {visibleItems.map((c: any, idx: number) => (
                <div
                  key={idx}
                  onClick={() => {
                    onSelectStationComplex(c);
                    if (c.lat && c.lng && onPanTo) {
                      onPanTo(c.lat, c.lng);
                    }
                  }}
                  className={`group p-2.5 rounded-xl border cursor-pointer transition-all duration-200 ${
                    selectedName === c.name
                      ? "border-primary bg-primary/5"
                      : "border-normal bg-elevated/40 hover:bg-elevated hover:border-primary/50"
                  }`}
                >
                  <div className="flex justify-between items-center gap-2">
                    <div className="space-y-0.5 min-w-0 pr-2 flex-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <h4 className="font-bold text-strong text-xs min-w-0 flex-1 truncate">
                          {c.name}
                        </h4>
                        {c.hasDbData ? (
                          <span className="shrink-0 px-1.5 py-0.5 rounded-full text-[9px] font-black bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                            DB ✓
                          </span>
                        ) : (
                          <span className="shrink-0 px-1.5 py-0.5 rounded-full text-[9px] font-black bg-blue-500/10 text-blue-500 border border-blue-500/20">
                            실시간
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-neutral truncate">
                        {c.regionName ? `${c.regionName} ` : ""}
                        {c.dongName || ""} {c.jibun || ""}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className="text-right">
                        <span className="text-xs font-black text-primary tracking-tight">
                          {c.distanceM !== null ? `${c.distanceM}m` : "-"}
                        </span>
                        <p className="text-[8px] text-neutral uppercase font-bold tracking-wider mt-0.5">
                          {t.distance || "거리"}
                        </p>
                      </div>

                      {c.hasDbData ? (
                        <>
                          {onNavigateToRules && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onNavigateToRules({
                                  regionName: c.regionName || `${c.dongName}`,
                                  regionCode: c.lawdCode,
                                  apartmentKeywords: [c.name],
                                });
                              }}
                              className="p-2 min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg bg-alternative hover:bg-emerald-500 hover:text-white transition-all active:scale-90 text-neutral"
                              title={t.alertRegisterBtn || "알림 규칙 등록"}
                            >
                              <Bell size={13} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectComplex(c.name, c.lawdCode);
                            }}
                            className="p-2 min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg bg-alternative hover:bg-primary hover:text-white transition-all active:scale-90 text-neutral"
                            title={t.complexAnalysisLink || "단지 분석으로 이동"}
                          >
                            <ArrowRight size={13} />
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={!!fetchingComplex}
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectStationComplex(c);
                          }}
                          className="p-2 min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg bg-blue-500/10 hover:bg-blue-500 hover:text-white transition-all active:scale-90 text-blue-500 disabled:opacity-50"
                          title="실거래 데이터 수집 (최근 12개월)"
                        >
                          {fetchingComplex === c.name ? (
                            <Loader2 size={13} className="animate-spin" />
                          ) : (
                            <Download size={13} />
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              <ScrollSentinel
                hasMore={hasMore}
                onLoadMore={loadMore}
                rootRef={listRef}
                loadedCount={visibleItems.length}
                totalCount={totalCount}
              />
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
