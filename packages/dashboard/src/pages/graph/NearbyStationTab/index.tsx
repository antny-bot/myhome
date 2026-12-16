import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Compass, Search } from "lucide-react";
import { PageHeader } from "../../../components/PageHeader.js";
import { ChartSkeleton } from "../../../components/ui/Skeleton.js";
import { useLocale } from "../../../lib/i18n.js";
import type { MergedStationComplex, NearbyStationTabProps } from "./types.js";
import { useNearbyStationData } from "./useNearbyStationData.js";
import { StationSearchCard } from "./StationSearchCard.js";
import { StationComplexList } from "./StationComplexList.js";
import { StationMapView } from "./StationMapView.js";
import { StationDetailPanel } from "./StationDetailPanel.js";
import {
  stationLayoutMode,
  shouldAutoCloseStationList,
  STATION_LIST_PANEL_WIDTH,
  STATION_DETAIL_PANEL_WIDTH,
} from "./stationMapLayout.js";
import {
  sheetHeightPx,
  snapSheet,
  SHEET_PEEK_PX,
  type SheetSnap,
} from "../../map/mapLayout.js";

export function NearbyStationTab({
  onSelectComplex,
  onNavigateToRules,
  hideHeader = false,
}: NearbyStationTabProps) {
  const { t } = useLocale();
  const state = useNearbyStationData();
  const mapRef = useRef<any>(null);

  // --- 레이아웃 모드: 본문 컨테이너 폭 기준 (단지 지도 패턴) ---
  const bodyRef = useRef<HTMLDivElement>(null);
  const [bodySize, setBodySize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const el = bodyRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect;
      if (r) setBodySize({ width: r.width, height: r.height });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [state.searchResult, state.loading]);
  const containerWidth =
    bodySize.width || (typeof window !== "undefined" ? window.innerWidth : 1024);
  const mode = stationLayoutMode(containerWidth);

  // --- 목록 패널 / 선택 단지 ---
  const [listOpen, setListOpen] = useState(true);
  const [selected, setSelected] = useState<MergedStationComplex | null>(null);
  // 수집 후 hasDbData가 바뀌어도 상세 패널이 최신 상태를 보여주게 병합 목록에서 다시 찾는다.
  const selectedComplex = useMemo(
    () =>
      selected
        ? (state.mergedComplexes.find((c) => c.name === selected.name) ?? selected)
        : null,
    [selected, state.mergedComplexes]
  );

  // 새 역·반경으로 검색하면 선택을 비우고 목록을 다시 편다.
  const searchKey = state.searchResult
    ? `${state.searchResult.station.name}|${state.searchResult.radiusM}`
    : null;
  const prevSearchKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (searchKey && searchKey !== prevSearchKeyRef.current) {
      prevSearchKeyRef.current = searchKey;
      setSelected(null);
      setListOpen(true);
      setSheetSnap("half");
    }
  }, [searchKey]);

  // --- 바텀시트 (모바일) ---
  const [sheetSnap, setSheetSnap] = useState<SheetSnap>("half");
  const [sheetDragHeight, setSheetDragHeight] = useState<number | null>(null);
  const sheetDragRef = useRef<{
    startY: number;
    startHeight: number;
    lastY: number;
    lastT: number;
    velocity: number;
  } | null>(null);
  const sheetHeight =
    sheetDragHeight ??
    sheetHeightPx(sheetSnap, bodySize.height || 520, Boolean(selectedComplex));

  const handleSheetPointerDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    sheetDragRef.current = {
      startY: e.clientY,
      startHeight: sheetHeight,
      lastY: e.clientY,
      lastT: performance.now(),
      velocity: 0,
    };
  };
  const handleSheetPointerMove = (e: React.PointerEvent) => {
    const drag = sheetDragRef.current;
    if (!drag) return;
    const now = performance.now();
    const dt = Math.max(1, now - drag.lastT);
    drag.velocity = (e.clientY - drag.lastY) / dt;
    drag.lastY = e.clientY;
    drag.lastT = now;
    const next = drag.startHeight + (drag.startY - e.clientY);
    setSheetDragHeight(
      Math.max(SHEET_PEEK_PX, Math.min((bodySize.height || 520) * 0.92, next))
    );
  };
  const handleSheetPointerUp = () => {
    const drag = sheetDragRef.current;
    if (!drag) return;
    sheetDragRef.current = null;
    setSheetSnap((cur) =>
      snapSheet(cur, sheetHeight, bodySize.height || 520, drag.velocity, Boolean(selectedComplex))
    );
    setSheetDragHeight(null);
  };

  const handlePanTo = useCallback((lat: number, lng: number) => {
    if (mapRef.current && (window as any).kakao?.maps) {
      const pos = new (window as any).kakao.maps.LatLng(lat, lng);
      mapRef.current.panTo(pos);
    }
  }, []);

  const handleSelectStationComplex = useCallback(
    (complex: MergedStationComplex) => {
      setSelected(complex);
      if (complex.lat && complex.lng) handlePanTo(complex.lat, complex.lng);
      if (mode === "sheet") {
        // 모바일: 상세는 바텀시트 peek 카드로, 목록과 겹치지 않는다.
        setSheetSnap("peek");
      } else if (shouldAutoCloseStationList(containerWidth, true)) {
        // 좁은 태블릿: 우측 상세 패널과 목록이 겹치지 않게 목록을 접는다.
        setListOpen(false);
      }
    },
    [mode, containerWidth, handlePanTo]
  );

  const toggleList = useCallback(() => {
    if (mode === "sheet") {
      setSheetSnap((cur) => (cur === "peek" ? "half" : "peek"));
    } else {
      setListOpen((v) => !v);
    }
  }, [mode]);
  const listVisible = mode === "sheet" ? sheetSnap !== "peek" : listOpen;

  const listSection = (
    <StationComplexList
      state={state}
      onSelectStationComplex={handleSelectStationComplex}
      selectedName={selectedComplex?.name ?? null}
      onSelectComplex={onSelectComplex}
      onNavigateToRules={onNavigateToRules}
      onPanTo={handlePanTo}
    />
  );

  const detailPanel = selectedComplex ? (
    <StationDetailPanel
      complex={selectedComplex}
      stationName={state.searchResult?.station.name}
      state={state}
      onClose={() => setSelected(null)}
      onSelectComplex={onSelectComplex}
      onNavigateToRules={onNavigateToRules}
    />
  ) : null;

  return (
    <div className="space-y-3">
      {!hideHeader && (
        <PageHeader title={t.nearbyStationTitle || "역세권 검색"} icon={Compass} />
      )}

      {/* 1. 역세권 검색 & 설정 카드 */}
      <StationSearchCard state={state} />

      {/* 2. 검색 결과: 지도 전체 폭 + 오버레이 목록 + 우측 상세 패널 */}
      {state.loading && !state.searchResult ? (
        <div className="rounded-2xl border border-normal bg-elevated p-4">
          <ChartSkeleton heightClassName="h-[420px] sm:h-[500px] lg:h-[570px]" />
        </div>
      ) : state.searchResult ? (
        <div
          ref={bodyRef}
          className="relative w-full h-[480px] sm:h-[550px] lg:h-[620px]"
        >
          <StationMapView
            searchResult={state.searchResult}
            mergedComplexes={state.mergedComplexes}
            onSelectStationComplex={handleSelectStationComplex}
            selectedName={selectedComplex?.name ?? null}
            listOpen={listVisible}
            onToggleList={toggleList}
            legendBottomOffset={mode === "sheet" ? sheetHeight + 12 : 12}
            mapRef={mapRef}
          />

          {mode === "overlay" && (
            <>
              {/* 목록 오버레이: 지도 위 펼치기 버튼으로 접었다 편다 */}
              <div
                className={`absolute z-30 left-2 top-14 bottom-2 max-w-[calc(100%-16px)] transition-transform duration-250 ease-out ${
                  listOpen ? "translate-x-0" : "-translate-x-[calc(100%+12px)]"
                }`}
                style={{ width: STATION_LIST_PANEL_WIDTH }}
                aria-hidden={!listOpen}
              >
                {listSection}
              </div>
              {/* 선택 단지 상세: 별도 우측 패널 */}
              {detailPanel && (
                <div
                  className="absolute z-30 right-2 top-14 bottom-2 max-w-[calc(100%-16px)]"
                  style={{ width: STATION_DETAIL_PANEL_WIDTH }}
                >
                  {detailPanel}
                </div>
              )}
            </>
          )}

          {mode === "sheet" && (
            <div
              className="absolute z-30 inset-x-0 bottom-0 flex flex-col bg-elevated rounded-t-3xl border-t border-normal shadow-2xl overflow-hidden"
              style={{
                height: sheetHeight,
                transition: sheetDragHeight === null ? "height 240ms ease-out" : undefined,
              }}
            >
              <div
                role="button"
                aria-label="단지 목록 시트 높이 조절"
                onPointerDown={handleSheetPointerDown}
                onPointerMove={handleSheetPointerMove}
                onPointerUp={handleSheetPointerUp}
                onPointerCancel={handleSheetPointerUp}
                className="shrink-0 touch-none select-none cursor-grab active:cursor-grabbing pt-2 pb-1"
              >
                <span className="block mx-auto w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-600" />
                {sheetSnap === "peek" && !selectedComplex && (
                  <div className="flex items-center justify-between px-4 pt-1.5 pb-1">
                    <span className="text-xs font-bold text-strong tabular-nums">
                      {state.mergedComplexes.length.toLocaleString("ko-KR")}개 단지
                    </span>
                    <button
                      type="button"
                      onClick={() => setSheetSnap("half")}
                      onPointerDown={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary cursor-pointer"
                    >
                      <Search size={12} />
                      목록 펼치기
                    </button>
                  </div>
                )}
              </div>

              {sheetSnap === "peek" && selectedComplex ? (
                <div className="px-2.5 pb-2.5 shrink-0 overflow-y-auto">
                  <StationDetailPanel
                    variant="sheet"
                    complex={selectedComplex}
                    stationName={state.searchResult.station.name}
                    state={state}
                    onClose={() => setSelected(null)}
                    onSelectComplex={onSelectComplex}
                    onNavigateToRules={onNavigateToRules}
                  />
                </div>
              ) : sheetSnap === "peek" ? null : (
                <div className="flex-1 min-h-0 px-2 pb-2">{listSection}</div>
              )}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

export default NearbyStationTab;
