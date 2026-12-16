import React from "react";
import {
  X,
  ArrowRight,
  Bell,
  Download,
  Loader2,
  CheckCircle2,
  ChevronRight,
  AlertTriangle,
  MapPin,
} from "lucide-react";
import { useLocale } from "../../../lib/i18n.js";
import type { MergedStationComplex } from "./types.js";
import type { NearbyStationDataState } from "./useNearbyStationData.js";

interface StationDetailPanelProps {
  complex: MergedStationComplex;
  stationName?: string;
  state: NearbyStationDataState;
  onClose: () => void;
  onSelectComplex: (complexName: string, lawdCode?: string) => void;
  onNavigateToRules?: (initData: {
    regionName: string;
    regionCode?: string;
    apartmentKeywords: string[];
  }) => void;
  /** panel: 우측 상세 패널. sheet: 모바일 바텀시트 peek. */
  variant?: "panel" | "sheet";
}

/**
 * 선택 단지 상세. 목록 안에 도킹하지 않고 우측 패널(모바일은 시트 peek)로
 * 분리해 목록·지도와 겹치지 않게 한다. 단지 지도 SelectedComplexCard 패턴.
 */
export function StationDetailPanel({
  complex,
  stationName,
  state,
  onClose,
  onSelectComplex,
  onNavigateToRules,
  variant = "panel",
}: StationDetailPanelProps) {
  const { t } = useLocale();
  const { fetchingComplex, fetchResult, fetchError } = state;
  const isFetching = fetchingComplex === complex.name;
  // 수집 결과는 선택 단지와 같은 경우에만 보여준다.
  const showFetchResult = fetchResult && fetchResult.complexName === complex.name;

  return (
    <div
      className={
        variant === "panel"
          ? "h-full overflow-y-auto scrollbar-thin bg-elevated rounded-2xl p-3.5 border border-primary/25 shadow-xl animate-fade-in-up"
          : "bg-primary/5 rounded-2xl p-2.5 border border-primary/25 shadow-sm animate-fade-in-up"
      }
      aria-label="선택 단지 상세"
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h3 className="text-sm font-black text-strong">{complex.name}</h3>
            {complex.dongName && (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-primary-light text-primary">
                {complex.dongName}
              </span>
            )}
            {complex.hasDbData ? (
              <span className="px-1.5 py-0.5 rounded-full text-[9px] font-black bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                DB ✓
              </span>
            ) : (
              <span className="px-1.5 py-0.5 rounded-full text-[9px] font-black bg-blue-500/10 text-blue-500 border border-blue-500/20">
                실시간
              </span>
            )}
          </div>
          <p className="text-[11px] text-neutral mt-0.5 truncate">
            {complex.regionName} {complex.dongName || ""} {complex.jibun || ""}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-assistive hover:text-strong p-2 -m-1 shrink-0 cursor-pointer"
          title={t.close || "Close"}
          aria-label={t.close || "Close"}
        >
          <X size={16} />
        </button>
      </div>

      <div className="flex items-center gap-1.5 py-2 my-1.5 border-y border-normal text-xs">
        <MapPin size={13} className="text-primary shrink-0" />
        <span className="text-neutral truncate">
          {stationName ? `${stationName}에서 ` : ""}
          <span className="font-black text-primary tabular-nums">
            {complex.distanceM !== null ? `${complex.distanceM}m` : "-"}
          </span>
        </span>
      </div>

      {/* 실시간 단지: 온디맨드 실거래 수집 */}
      {!complex.hasDbData && (
        <div className="space-y-2 mb-2">
          <p className="text-[11px] text-neutral">
            <span className="font-bold text-strong">{complex.name}</span> 단지의 최근 12개월
            실거래 데이터를 수집합니다.
          </p>
          {isFetching && (
            <div className="flex items-center gap-2 p-2 rounded-lg bg-blue-500/5 border border-blue-500/20">
              <Loader2 size={14} className="animate-spin text-blue-500 shrink-0" />
              <span className="text-xs font-semibold text-blue-600">
                국토부 API 호출 및 DB 적재 중...
              </span>
            </div>
          )}
          {showFetchResult && (
            <div className="p-2 rounded-lg bg-emerald-500/5 border border-emerald-500/20 space-y-1.5">
              <p className="text-xs font-bold text-emerald-600 flex items-center gap-1.5">
                <CheckCircle2 size={13} />
                수집 완료! ({fetchResult.inserted}건 적재)
              </p>
              <button
                type="button"
                onClick={() => onSelectComplex(complex.name, complex.lawdCode)}
                className="w-full py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1 transition-all cursor-pointer"
              >
                <ChevronRight size={13} />
                단지 분석으로 이동
              </button>
            </div>
          )}
          {fetchError && !isFetching && (
            <div className="p-2 rounded-lg bg-red-500/5 border border-red-500/20">
              <p className="text-xs font-semibold text-red-500 flex items-center gap-1.5">
                <AlertTriangle size={13} />
                {fetchError}
              </p>
            </div>
          )}
        </div>
      )}

      {/* 하단 액션 버튼 */}
      <div className="flex items-center gap-2 mt-2 pt-1">
        {complex.hasDbData && onNavigateToRules && (
          <button
            type="button"
            onClick={() =>
              onNavigateToRules({
                regionName: complex.regionName || `${complex.dongName}`,
                regionCode: complex.lawdCode,
                apartmentKeywords: [complex.name],
              })
            }
            className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold transition-all active:scale-98 cursor-pointer whitespace-nowrap"
          >
            <Bell size={13} className="text-amber-500" />
            <span>알림 등록</span>
          </button>
        )}
        {complex.hasDbData ? (
          <button
            type="button"
            onClick={() => onSelectComplex(complex.name, complex.lawdCode)}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-primary text-white hover:bg-primary/90 text-xs font-bold shadow-md shadow-primary/20 transition-all active:scale-98 cursor-pointer whitespace-nowrap"
          >
            <span>심층 분석</span>
            <ArrowRight size={13} />
          </button>
        ) : (
          <button
            type="button"
            disabled={!!fetchingComplex}
            onClick={() => state.handleFetchComplexData(complex)}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-blue-500 text-white hover:bg-blue-600 text-xs font-bold shadow-md shadow-blue-500/20 transition-all active:scale-98 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            {isFetching ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <Download size={13} />
            )}
            <span>실거래 수집</span>
          </button>
        )}
      </div>
    </div>
  );
}
