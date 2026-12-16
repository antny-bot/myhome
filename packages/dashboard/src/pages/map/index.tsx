import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Layers, Map as MapIcon, Search, X } from "lucide-react";
import { ComplexAuctionDetailModal } from "../../components/ComplexAuctionDetailModal.js";
import { useDragScroll } from "../../hooks/useDragScroll.js";
import { ComplexListSection } from "./ComplexListSection.js";
import { RegionChips } from "./RegionChips.js";
import { RegionMapView } from "./RegionMapView.js";
import { SelectedComplexCard } from "./SelectedComplexCard.js";
import type { RegionMapPageProps } from "./types.js";
import { useRegionKakaoMap } from "./useRegionKakaoMap.js";
import { useRegionMapData } from "./useRegionMapData.js";
import {
  mapLayoutMode,
  clampListWidth,
  snapListWidth,
  sheetHeightPx,
  snapSheet,
  isWithinBounds,
  boundsEqual,
  LIST_WIDTH_DEFAULT,
  detailPanelWidth,
  SHEET_PEEK_PX,
  type MapBounds,
  type SheetSnap,
} from "./mapLayout.js";
import type { RegionMapComplexItem } from "@myhome/shared";

const LIST_WIDTH_STORAGE_KEY = "myhome-map-list-width";

function readStoredListWidth(): number {
  try {
    const v = Number(localStorage.getItem(LIST_WIDTH_STORAGE_KEY));
    return Number.isFinite(v) && v >= 0 ? snapListWidth(v) : LIST_WIDTH_DEFAULT;
  } catch {
    return LIST_WIDTH_DEFAULT;
  }
}

export function RegionMapPage({ onSelectComplex, onNavigateToRules }: RegionMapPageProps) {
  const mapDataState = useRegionMapData();
  const regionDrag = useDragScroll();
  const [auctionModalComplex, setAuctionModalComplex] = useState<RegionMapComplexItem | null>(null);

  const {
    t,
    regions,
    selectedLawdCode,
    handleSelectRegion,
    selectedRegionSummary,
    loading,
    mapData,
    selectedComplex,
    setSelectedComplex,
    hasAuctionOnly,
    setHasAuctionOnly,
    metaFilter,
    setMetaFilter,
    hasActiveMetaFilters,
    searchQuery,
    setSearchQuery,
    selectedDong,
    setSelectedDong,
    dongList,
    sortBy,
    setSortBy,
    avoidCollision,
    setAvoidCollision,
    scrollComplexes,
    hasMoreScroll,
    loadMoreScroll,
    filteredComplexes,
    quartiles,
    listContainerRef,
    pageContainerRef,
    batchLoading,
    handleRunGeocodeBatch,
    buildingBatchLoading,
    pendingBuildingMetaCount,
    handleRunBuildingMetaBatch,
  } = mapDataState;

  // --- 레이아웃 모드: 본문 컨테이너 폭 기준 (회전 시 상태 유지, 형태만 전환) ---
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
  }, []);
  const mode = mapLayoutMode(bodySize.width || (typeof window !== "undefined" ? window.innerWidth : 1024));

  // --- 스플릿: 목록 폭 + 스플리터 드래그 ---
  const [listWidth, setListWidth] = useState<number>(readStoredListWidth);
  const [overlayOpen, setOverlayOpen] = useState(true);
  const splitterDragRef = useRef<{ startX: number; startWidth: number } | null>(null);

  const persistListWidth = useCallback((w: number) => {
    try {
      localStorage.setItem(LIST_WIDTH_STORAGE_KEY, String(w));
    } catch {}
  }, []);

  const handleSplitterPointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    splitterDragRef.current = { startX: e.clientX, startWidth: listWidth };
  };
  const handleSplitterPointerMove = (e: React.PointerEvent) => {
    const drag = splitterDragRef.current;
    if (!drag) return;
    setListWidth(clampListWidth(drag.startWidth + (e.clientX - drag.startX)));
  };
  const handleSplitterPointerUp = () => {
    if (!splitterDragRef.current) return;
    splitterDragRef.current = null;
    setListWidth((w) => {
      const snapped = snapListWidth(w);
      persistListWidth(snapped);
      return snapped;
    });
  };
  const toggleList = useCallback(() => {
    if (mode === "overlay") {
      setOverlayOpen((v) => !v);
    } else if (mode === "split") {
      setListWidth((w) => {
        const next = w === 0 ? LIST_WIDTH_DEFAULT : 0;
        persistListWidth(next);
        return next;
      });
    }
  }, [mode, persistListWidth]);
  const listOpen = mode === "overlay" ? overlayOpen : mode === "split" ? listWidth > 0 : true;
  useEffect(() => {
    if (mode === "overlay" && selectedComplex) setOverlayOpen(false);
  }, [mode, selectedComplex]);

  // --- 바텀시트 (모바일 + 태블릿 세로) ---
  const [sheetSnap, setSheetSnap] = useState<SheetSnap>("half");
  const [sheetDragHeight, setSheetDragHeight] = useState<number | null>(null);
  const sheetDragRef = useRef<{ startY: number; startHeight: number; lastY: number; lastT: number; velocity: number } | null>(null);
  const sheetHeight =
    sheetDragHeight ?? sheetHeightPx(sheetSnap, bodySize.height || 600, Boolean(selectedComplex));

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
    setSheetDragHeight(Math.max(SHEET_PEEK_PX, Math.min((bodySize.height || 600) * 0.92, next)));
  };
  const handleSheetPointerUp = () => {
    const drag = sheetDragRef.current;
    if (!drag) return;
    sheetDragRef.current = null;
    setSheetSnap((cur) =>
      snapSheet(cur, sheetHeight, bodySize.height || 600, drag.velocity, Boolean(selectedComplex))
    );
    setSheetDragHeight(null);
  };

  // --- 지도-리스트 연동 상태 ---
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [pendingBounds, setPendingBounds] = useState<MapBounds | null>(null);
  const [appliedBounds, setAppliedBounds] = useState<MapBounds | null>(null);
  const userMovedMapRef = useRef(false);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const boundsFilteredComplexes = useMemo(() => {
    if (!appliedBounds) return filteredComplexes;
    return filteredComplexes.filter((c) => isWithinBounds(c.lat, c.lng, appliedBounds));
  }, [filteredComplexes, appliedBounds]);
  const boundsCount = useMemo(() => {
    if (!pendingBounds) return 0;
    return filteredComplexes.filter((c) => isWithinBounds(c.lat, c.lng, pendingBounds)).length;
  }, [filteredComplexes, pendingBounds]);

  // 영역 필터가 걸리면 목록 표시분도 그 기준으로 자른다.
  const displayScrollComplexes = useMemo(() => {
    if (!appliedBounds) return scrollComplexes;
    const allowed = new Set(boundsFilteredComplexes.map((c) => c.id));
    const sliced = scrollComplexes.filter((c) => allowed.has(c.id));
    return sliced.length > 0 ? sliced : boundsFilteredComplexes.slice(0, 30);
  }, [appliedBounds, scrollComplexes, boundsFilteredComplexes]);

  const scrollListToComplex = useCallback((complex: RegionMapComplexItem) => {
    requestAnimationFrame(() => {
      listContainerRef.current
        ?.querySelector(`[data-complex-id="${complex.id}"]`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }, [listContainerRef]);

  const handleMarkerSelect = useCallback(
    (complex: RegionMapComplexItem) => {
      setHighlightedId(complex.id);
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = setTimeout(() => setHighlightedId(null), 1600);
      if (mode === "sheet") {
        setSheetSnap("peek");
      } else if (listOpen) {
        // 상세는 우측 패널에 따로 뜨므로 목록을 강제로 열지 않는다.
        scrollListToComplex(complex);
      }
    },
    [mode, listOpen, scrollListToComplex]
  );

  const kakaoMapState = useRegionKakaoMap({
    mapData,
    filteredComplexes,
    quartiles,
    selectedComplex,
    setSelectedComplex,
    avoidCollision,
    onMarkerSelect: handleMarkerSelect,
    onMapDragStart: () => {
      userMovedMapRef.current = true;
      // 오버레이 패널은 지도 탐색을 시작하면 자동으로 접힌다.
      if (mode === "overlay") setOverlayOpen(false);
    },
    onMapMoveEnd: (bounds) => {
      if (!userMovedMapRef.current) return;
      if (!boundsEqual(bounds, appliedBounds)) setPendingBounds(bounds);
    },
  });
  const { mapLoaded, mapError, mapContainerRef, handleFocusComplex } = kakaoMapState;

  // --- 전체화면 ---
  const [isFullscreen, setIsFullscreen] = useState(false);
  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);
  const toggleFullscreen = useCallback(() => {
    const el = bodyRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    } else {
      void el.requestFullscreen?.().catch(() => {});
    }
  }, []);

  const handleFocusFromList = (complex: RegionMapComplexItem) => {
    handleFocusComplex(complex);
    if (mode === "sheet") setSheetSnap("peek");
  };

  const listSection = (
    <ComplexListSection
      loading={loading}
      mapData={mapData}
      filteredComplexes={boundsFilteredComplexes}
      scrollComplexes={displayScrollComplexes}
      hasMoreScroll={hasMoreScroll}
      loadMoreScroll={loadMoreScroll}
      sheetMode={mode === "sheet"}
      highlightedId={highlightedId}
      selectedComplex={selectedComplex}
      onFocusComplex={handleFocusFromList}
      onSelectComplex={onSelectComplex}
      onNavigateToRules={onNavigateToRules}
      onOpenAuction={(c) => setAuctionModalComplex(c)}
      hasAuctionOnly={hasAuctionOnly}
      setHasAuctionOnly={setHasAuctionOnly}
      searchQuery={searchQuery}
      setSearchQuery={setSearchQuery}
      selectedDong={selectedDong}
      setSelectedDong={setSelectedDong}
      dongList={dongList}
      metaFilter={metaFilter}
      setMetaFilter={setMetaFilter}
      hasActiveMetaFilters={hasActiveMetaFilters}
      sortBy={sortBy}
      setSortBy={setSortBy}
      listContainerRef={listContainerRef}
      batchLoading={batchLoading}
      handleRunGeocodeBatch={handleRunGeocodeBatch}
      buildingBatchLoading={buildingBatchLoading}
      pendingBuildingMetaCount={pendingBuildingMetaCount}
      handleRunBuildingMetaBatch={handleRunBuildingMetaBatch}
    />
  );

  // 선택 단지 상세: 목록 안에 도킹하지 않고 우측 패널로 분리한다.
  const detailPanel = selectedComplex ? (
    <div
      className="h-full overflow-y-auto scrollbar-thin"
      style={{ width: detailPanelWidth(mode) }}
      aria-label="선택 단지 상세"
    >
      <SelectedComplexCard
        variant="panel"
        complex={selectedComplex}
        onClose={() => setSelectedComplex(null)}
        onSelectComplex={onSelectComplex}
        onNavigateToRules={onNavigateToRules}
        onOpenAuction={(c) => setAuctionModalComplex(c)}
      />
    </div>
  ) : null;

  const boundsChip =
    pendingBounds && !boundsEqual(pendingBounds, appliedBounds) ? (
      <button
        type="button"
        onClick={() => {
          setAppliedBounds(pendingBounds);
          setPendingBounds(null);
          userMovedMapRef.current = false;
        }}
        className="pointer-events-auto px-3.5 py-2 rounded-full bg-primary text-white text-xs font-bold shadow-lg cursor-pointer"
      >
        이 영역 단지만 보기 ({boundsCount}개)
      </button>
    ) : appliedBounds ? (
      <button
        type="button"
        onClick={() => {
          setAppliedBounds(null);
          setPendingBounds(null);
          userMovedMapRef.current = false;
        }}
        className="pointer-events-auto inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-slate-900/90 text-white text-xs font-bold shadow-lg cursor-pointer"
      >
        영역 필터 {boundsFilteredComplexes.length}개
        <X size={12} />
      </button>
    ) : null;

  const mapView = (
    <RegionMapView
      mapData={mapData}
      mapLoaded={mapLoaded}
      mapError={mapError}
      mapContainerRef={mapContainerRef}
      avoidCollision={avoidCollision}
      setAvoidCollision={setAvoidCollision}
      quartiles={quartiles}
      hasSelected={Boolean(selectedComplex)}
      listOpen={listOpen}
      onToggleList={mode === "sheet" ? undefined : toggleList}
      isFullscreen={isFullscreen}
      onToggleFullscreen={toggleFullscreen}
      bottomSlot={boundsChip}
      legendBottomOffset={mode === "sheet" ? sheetHeight + 12 : 12}
    />
  );

  return (
    <div
      ref={pageContainerRef}
      // 높이는 Layout의 flex 체인(h-dvh → main → 래퍼)에서 받아 하단까지 채운다.
      // 고정값(132px)을 빼면 태블릿·데스크톱에서 하단 여백이 과하게 남는다.
      className="flex flex-col w-full flex-1 min-h-0"
    >
      {/* 상단 한 줄 툴바: 제목 + 지역 칩 + 수집 건수 */}
      <div className="flex items-center gap-2 shrink-0 bg-elevated border border-normal rounded-2xl px-2.5 py-2 shadow-sm">
        <span className="flex items-center gap-1.5 text-sm font-black text-strong shrink-0">
          <MapIcon size={16} className="text-primary" />
          <span className="hidden sm:inline">{t.regionMapNavLabel || "단지 지도"}</span>
        </span>
        <Layers size={13} className="text-primary shrink-0 hidden md:block" />
        <div className="flex-1 min-w-0">
          <RegionChips
            regions={regions}
            selectedLawdCode={selectedLawdCode}
            onSelectRegion={(code) => {
              setAppliedBounds(null);
              setPendingBounds(null);
              userMovedMapRef.current = false;
              handleSelectRegion(code);
            }}
            dragRef={regionDrag.ref}
            dragEvents={regionDrag.events}
            isDragging={regionDrag.isDragging}
            hasDraggedRef={regionDrag.hasDraggedRef}
          />
        </div>
        {selectedRegionSummary && (
          <span className="text-[10px] sm:text-[11px] text-neutral font-mono tabular-nums shrink-0 hidden md:inline">
            {selectedRegionSummary.transactionCount.toLocaleString("ko-KR")}건
          </span>
        )}
      </div>

      {/* 본문: 모드별 레이아웃 */}
      <div ref={bodyRef} className="relative flex-1 min-h-0 mt-2 w-full bg-normal">
        {mode === "split" && (
          <div className="absolute inset-0 flex">
            {listWidth > 0 && (
              <div className="shrink-0 h-full min-h-0" style={{ width: selectedComplex ? Math.min(listWidth, 320) : listWidth }}>
                {listSection}
              </div>
            )}
            {/* 드래그 스플리터: 접힘 상태에서는 얇은 핸들 탭만 남는다 */}
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="목록 패널 폭 조절"
              onPointerDown={handleSplitterPointerDown}
              onPointerMove={handleSplitterPointerMove}
              onPointerUp={handleSplitterPointerUp}
              onDoubleClick={toggleList}
              className={`relative z-20 shrink-0 h-full cursor-col-resize touch-none select-none ${
                listWidth === 0 ? "w-3" : "w-2.5"
              }`}
            >
              <span className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-1 rounded-full bg-slate-300/70 dark:bg-slate-600/70 hover:bg-primary/60" />
            </div>
            <div className="relative flex-1 min-w-0 h-full">{mapView}</div>
            {detailPanel && <div className="shrink-0 h-full min-h-0 pl-2">{detailPanel}</div>}
          </div>
        )}

        {mode === "overlay" && (
          <>
            {mapView}
            <div
              className={`absolute z-30 left-2 top-2 bottom-2 w-[320px] max-w-[calc(100%-16px)] transition-transform duration-250 ease-out ${
                overlayOpen ? "translate-x-0" : "-translate-x-[calc(100%+12px)]"
              }`}
            >
              {listSection}
            </div>
            {detailPanel && (
              <div className="absolute z-30 right-2 top-2 bottom-2 max-w-[calc(100%-16px)]">
                {detailPanel}
              </div>
            )}
          </>
        )}

        {mode === "sheet" && (
          <>
            {mapView}
            <div
              className="absolute z-30 inset-x-0 bottom-0 flex flex-col bg-elevated rounded-t-3xl border-t border-normal shadow-2xl overflow-hidden"
              style={{
                height: sheetHeight,
                transition: sheetDragHeight === null ? "height 240ms ease-out" : undefined,
              }}
            >
              {/* 시트 핸들: 드래그/플릭 스냅. 지도 제스처와 분리(touch-none) */}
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
                      {boundsFilteredComplexes.length.toLocaleString("ko-KR")}개 단지
                    </span>
                    <button
                      type="button"
                      onClick={() => setSheetSnap("half")}
                      onPointerDown={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary cursor-pointer"
                    >
                      <Search size={12} />
                      검색·목록
                    </button>
                  </div>
                )}
              </div>

              {sheetSnap === "peek" && selectedComplex ? (
                <div className="px-2.5 pb-2.5 shrink-0">
                  <SelectedComplexCard
                    variant="docked"
                    complex={selectedComplex}
                    onClose={() => setSelectedComplex(null)}
                    onSelectComplex={onSelectComplex}
                    onNavigateToRules={onNavigateToRules}
                    onOpenAuction={(c) => setAuctionModalComplex(c)}
                  />
                </div>
              ) : sheetSnap === "peek" ? null : (
                <div className="flex-1 min-h-0 overflow-y-auto px-2 pb-3">{listSection}</div>
              )}
            </div>
          </>
        )}
      </div>

      {auctionModalComplex && (
        <ComplexAuctionDetailModal
          complex={auctionModalComplex}
          onClose={() => setAuctionModalComplex(null)}
          onSelectComplex={onSelectComplex}
        />
      )}
    </div>
  );
}

export * from "./ComplexListItem.js";
export * from "./ComplexListSection.js";
export * from "./RegionChips.js";
export * from "./RegionMapView.js";
export * from "./SelectedComplexCard.js";
export * from "./types.js";
export * from "./useRegionKakaoMap.js";
export * from "./useRegionMapData.js";
export * from "./mapLayout.js";
