import React from "react";
import { AlertCircle, Loader2, Maximize, Minimize, PanelLeftClose, PanelLeftOpen, SlidersHorizontal } from "lucide-react";
import type { RegionMapData } from "@myhome/shared";
import { MapLegend } from "../../components/MapLegend.js";
import { useLocale } from "../../lib/i18n.js";

interface RegionMapViewProps {
  mapData: RegionMapData | null;
  mapLoaded: boolean;
  mapError: any;
  mapContainerRef: React.RefObject<HTMLDivElement | null>;
  avoidCollision: boolean;
  setAvoidCollision: React.Dispatch<React.SetStateAction<boolean>>;
  quartiles: any;
  hasSelected: boolean;
  /** 목록 패널 토글 (스플릿 접힘/오버레이 열기) */
  listOpen?: boolean;
  onToggleList?: () => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  /** 지도 하단 중앙 슬롯 (영역 필터 칩 등) */
  bottomSlot?: React.ReactNode;
  /** 바텀시트 peek 높이만큼 범례를 올린다 */
  legendBottomOffset?: number;
}

export function RegionMapView({
  mapData,
  mapLoaded,
  mapError,
  mapContainerRef,
  avoidCollision,
  setAvoidCollision,
  quartiles,
  hasSelected,
  listOpen = true,
  onToggleList,
  isFullscreen = false,
  onToggleFullscreen,
  bottomSlot,
  legendBottomOffset = 12,
}: RegionMapViewProps) {
  const { t } = useLocale();

  return (
    <div className="absolute inset-0 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm bg-slate-100 dark:bg-slate-800">
      {/* touch-none: pan/핀치 제스처를 브라우저 스크롤·페이지 줌이 아닌 지도 SDK가 받게 한다 */}
      <div ref={mapContainerRef} className="absolute inset-0 touch-none" />

      {/* 상단 도구: 목록 토글 / 겹침 방지 / 전체화면 (지역명은 상단 툴바와 중복이라 제거) */}
      <div className="absolute top-3 inset-x-3 z-20 flex items-center justify-between gap-2 pointer-events-none">
        {onToggleList ? (
          <button
            type="button"
            onClick={onToggleList}
            className="px-2.5 py-1.5 rounded-xl border text-xs font-bold shadow-md backdrop-blur-md pointer-events-auto flex items-center gap-1.5 shrink-0 bg-white/90 dark:bg-slate-900/90 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 cursor-pointer"
            title={listOpen ? t.collapseList : t.expandList}
            aria-label={listOpen ? t.collapseList : t.expandList}
          >
            {listOpen ? <PanelLeftClose size={13} /> : <PanelLeftOpen size={13} />}
            <span className="hidden sm:inline">{listOpen ? t.collapseList : t.expandList}</span>
          </button>
        ) : (
          <span />
        )}

        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            onClick={() => setAvoidCollision((prev) => !prev)}
            className={`px-2.5 sm:px-3 py-1.5 rounded-xl border text-xs font-bold shadow-md backdrop-blur-md flex items-center gap-1.5 shrink-0 cursor-pointer ${
              avoidCollision
                ? "bg-primary border-primary text-white shadow-primary/20"
                : "bg-white/90 dark:bg-slate-900/90 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100"
            }`}
            title="줌 아웃 시 마커 겹침을 방지하고 근접 단지는 지시선으로 연결합니다."
          >
            <SlidersHorizontal size={13} className="shrink-0" />
            <span className="sm:hidden">겹침 방지</span>
            <span className="hidden sm:inline">겹침 방지 / 지시선</span>
            <span
              className={`text-[10px] px-1 py-0.2 rounded font-black ${
                avoidCollision ? "bg-white/20 text-white" : "bg-slate-200 dark:bg-slate-700 text-slate-500"
              }`}
            >
              {avoidCollision ? "ON" : "OFF"}
            </span>
          </button>
          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="p-2 rounded-xl border text-xs font-bold shadow-md backdrop-blur-md bg-white/90 dark:bg-slate-900/90 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 cursor-pointer"
              title={isFullscreen ? "전체화면 종료" : "지도 전체화면"}
              aria-label={isFullscreen ? "전체화면 종료" : "지도 전체화면"}
            >
              {isFullscreen ? <Minimize size={13} /> : <Maximize size={13} />}
            </button>
          )}
        </div>
      </div>

      {!mapLoaded && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-slate-50/80 dark:bg-slate-900/80 backdrop-blur-sm">
          {mapError ? (
            <div className="flex flex-col items-center gap-2 text-red-500 p-4 text-center">
              <AlertCircle size={32} />
              <span className="text-xs font-semibold">{t.mapLoadError}</span>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 text-slate-500">
              <Loader2 size={28} className="animate-spin text-primary" />
              <span className="text-xs font-medium">{t.loadingMap}</span>
            </div>
          )}
        </div>
      )}

      {/* 접이식 미니 범례: 선택 카드와 충돌하지 않는다 */}
      {mapLoaded && (
        <div className="absolute z-20 left-3" style={{ bottom: legendBottomOffset }}>
          <MapLegend
            collapsible
            title="범례 (최근가)"
            showSelected={hasSelected}
            quartiles={quartiles}
          />
        </div>
      )}

      {bottomSlot && (
        <div
          className="absolute z-20 inset-x-0 flex justify-center pointer-events-none px-3"
          style={{ bottom: legendBottomOffset }}
        >
          {bottomSlot}
        </div>
      )}
      <span className="sr-only">{mapData?.regionName}</span>
    </div>
  );
}
