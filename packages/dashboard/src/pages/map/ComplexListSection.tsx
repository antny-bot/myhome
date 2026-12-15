import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Building2,
  Database,
  Gavel,
  Loader2,
  RefreshCw,
  Search,
  SlidersHorizontal,
  ChevronDown,
  ArrowUp,
  X,
} from "lucide-react";
import type { ComplexMetaFilter, RegionMapComplexItem, RegionMapData } from "@myhome/shared";
import { ComplexMetaFilterBar } from "../../components/common/ComplexMetaFilterBar.js";
import { ScrollSentinel } from "../../components/common/ScrollSentinel.js";
import { ResponsiveModal } from "../../components/ui/ResponsiveModal.js";
import { Button } from "../../components/ui/Button.js";
import { CardListSkeleton } from "../../components/ui/Skeleton.js";
import { useDragScroll } from "../../hooks/useDragScroll.js";
import { useLocale } from "../../lib/i18n.js";
import { ComplexListItem } from "./ComplexListItem.js";
import type { SortOption } from "./types.js";

interface ComplexListSectionProps {
  loading?: boolean;
  mapData: RegionMapData | null;
  filteredComplexes: RegionMapComplexItem[];
  paginatedComplexes?: RegionMapComplexItem[];
  scrollComplexes?: RegionMapComplexItem[];
  hasMoreScroll?: boolean;
  loadMoreScroll?: () => void;
  isFlowLayout?: boolean;
  selectedComplex: RegionMapComplexItem | null;
  onFocusComplex: (complex: RegionMapComplexItem) => void;
  onSelectComplex: (complexName: string, lawdCode?: string) => void;
  onNavigateToRules?: (initData: { regionName: string; regionCode?: string; apartmentKeywords: string[] }) => void;
  onOpenAuction?: (complex: RegionMapComplexItem) => void;
  hasAuctionOnly?: boolean;
  setHasAuctionOnly?: (val: boolean) => void;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  selectedDong: string;
  setSelectedDong: (val: string) => void;
  dongList: string[];
  metaFilter: ComplexMetaFilter;
  setMetaFilter: (filter: ComplexMetaFilter) => void;
  hasActiveMetaFilters: boolean;
  sortBy: SortOption;
  setSortBy: (sort: SortOption) => void;
  pageSize?: number;
  setPageSize?: (size: number) => void;
  validPage?: number;
  totalPages?: number;
  pageNumbers?: number[];
  handlePageChange?: (newPage: number) => void;
  listContainerRef: React.RefObject<HTMLDivElement | null>;
  mobileTab?: "map" | "list";
  /** 선택 카드 도킹 영역(태블릿·데스크톱). 있으면 컨트롤 아래에 표시. */
  dockedCard?: React.ReactNode;
  /** 마커 탭 연동 강조 대상 */
  highlightedId?: string | null;
  /** 목록에 보이는 항목 id 집합 변경 통지 */
  onVisibleIdsChange?: (ids: Set<string>) => void;
  /** 시트 모드: 내부 스크롤 대신 시트 스크롤 사용, 컨트롤 스티키 */
  sheetMode?: boolean;
  batchLoading: boolean;
  handleRunGeocodeBatch: () => Promise<void>;
  buildingBatchLoading: boolean;
  pendingBuildingMetaCount: number;
  handleRunBuildingMetaBatch: () => Promise<void>;
}

export function ComplexListSection({
  loading = false,
  mapData,
  filteredComplexes,
  paginatedComplexes = [],
  scrollComplexes,
  hasMoreScroll = false,
  loadMoreScroll,
  isFlowLayout = false,
  selectedComplex,
  onFocusComplex,
  onSelectComplex,
  onNavigateToRules,
  onOpenAuction,
  hasAuctionOnly = false,
  setHasAuctionOnly,
  searchQuery,
  setSearchQuery,
  selectedDong,
  setSelectedDong,
  dongList,
  metaFilter,
  setMetaFilter,
  hasActiveMetaFilters,
  sortBy,
  setSortBy,
  listContainerRef,
  dockedCard,
  highlightedId,
  onVisibleIdsChange,
  sheetMode = false,
  batchLoading,
  handleRunGeocodeBatch,
  buildingBatchLoading,
  pendingBuildingMetaCount,
  handleRunBuildingMetaBatch,
}: ComplexListSectionProps) {
  const { t, locale } = useLocale();
  const isEn = locale === "en";
  const dongDrag = useDragScroll();
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [dongExpanded, setDongExpanded] = useState(false);
  const [selectedVisible, setSelectedVisible] = useState(true);
  const [batchModalOpen, setBatchModalOpen] = useState(false);

  const displayComplexes = scrollComplexes ?? paginatedComplexes;

  const activeFilterChips = useMemo(() => {
    const chips: { key: string; label: string; onClear: () => void }[] = [];
    if (hasAuctionOnly && setHasAuctionOnly) {
      chips.push({
        key: "auction",
        label: t.auctionOnly || "경매 진행",
        onClear: () => setHasAuctionOnly(false),
      });
    }
    if (metaFilter.minHouseholds) {
      chips.push({
        key: "minHouseholds",
        label: isEn
          ? `${metaFilter.minHouseholds.toLocaleString()}+ units`
          : `${metaFilter.minHouseholds.toLocaleString()}세대+`,
        onClear: () => setMetaFilter({ ...metaFilter, minHouseholds: undefined }),
      });
    }
    if (metaFilter.minParkingPerHousehold) {
      chips.push({
        key: "minParking",
        label: isEn
          ? `Parking ${metaFilter.minParkingPerHousehold}+`
          : `주차 ${metaFilter.minParkingPerHousehold}대+`,
        onClear: () => setMetaFilter({ ...metaFilter, minParkingPerHousehold: undefined }),
      });
    }
    if (metaFilter.minBuildYear) {
      const years = new Date().getFullYear() - metaFilter.minBuildYear + 1;
      chips.push({
        key: "minBuildYear",
        label: isEn ? `≤${years} yrs` : `${years}년 이내`,
        onClear: () => setMetaFilter({ ...metaFilter, minBuildYear: undefined }),
      });
    }
    if (metaFilter.maxBuildYear) {
      const years = new Date().getFullYear() - metaFilter.maxBuildYear;
      chips.push({
        key: "maxBuildYear",
        label: isEn ? `${years}+ yrs` : `${years}년+`,
        onClear: () => setMetaFilter({ ...metaFilter, maxBuildYear: undefined }),
      });
    }
    return chips;
  }, [hasAuctionOnly, setHasAuctionOnly, metaFilter, setMetaFilter, t.auctionOnly, isEn]);

  const activeFilterCount = activeFilterChips.length;
  const hasMissingGeocode = Boolean(mapData && mapData.totalComplexes > mapData.geocodedCount);
  const hasPendingBatch = hasMissingGeocode || pendingBuildingMetaCount > 0;

  const handleResetAllFilters = () => {
    setMetaFilter({});
    if (setHasAuctionOnly) setHasAuctionOnly(false);
  };

  const visibleIdsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    const root = listContainerRef.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        let changed = false;
        for (const e of entries) {
          const id = (e.target as HTMLElement).dataset.complexId;
          if (!id) continue;
          if (e.isIntersecting && !visibleIdsRef.current.has(id)) {
            visibleIdsRef.current.add(id);
            changed = true;
          } else if (!e.isIntersecting && visibleIdsRef.current.has(id)) {
            visibleIdsRef.current.delete(id);
            changed = true;
          }
          if (selectedComplex && id === selectedComplex.id) {
            setSelectedVisible(e.isIntersecting);
          }
        }
        if (changed) onVisibleIdsChange?.(new Set(visibleIdsRef.current));
      },
      { root: sheetMode ? null : root, rootMargin: "80px" }
    );
    root.querySelectorAll("[data-complex-id]").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
    // displayComplexes가 바뀌면 관찰 대상을 다시 잡는다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [displayComplexes, selectedComplex?.id, sheetMode]);

  const scrollToSelected = () => {
    const root = listContainerRef.current;
    if (!root || !selectedComplex) return;
    root
      .querySelector(`[data-complex-id="${selectedComplex.id}"]`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const listItemsNode = loading ? (
    <CardListSkeleton count={5} />
  ) : displayComplexes.length === 0 ? (
    <div className="flex flex-col items-center justify-center h-48 text-center text-assistive">
      <Building2 size={32} className="mb-2 opacity-50" />
      <p className="text-xs font-medium">검색 조건에 맞는 아파트 단지가 없습니다.</p>
    </div>
  ) : (
    displayComplexes.map((c, idx) => (
      <div
        key={c.id}
        className={idx < 10 ? "animate-stagger-in" : undefined}
        style={idx < 10 ? ({ "--stagger-idx": idx } as React.CSSProperties) : undefined}
      >
        <ComplexListItem
          complex={c}
          isSelected={selectedComplex?.id === c.id}
          isHighlighted={highlightedId === c.id}
          onFocus={onFocusComplex}
          onSelectComplex={(name, code) => onSelectComplex(name, code || c.lawdCode)}
          onNavigateToRules={onNavigateToRules}
          onOpenAuction={onOpenAuction}
        />
      </div>
    ))
  );

  const showDongChips = dongExpanded || selectedDong !== "ALL";

  return (
    <div
      className={`relative flex flex-col w-full min-w-0 ${
        isFlowLayout ? "gap-3 pb-4" : sheetMode ? "h-auto" : "h-full min-h-0"
      }`}
    >
      <div
        className={`bg-elevated border border-normal rounded-2xl p-2.5 flex flex-col shadow-sm gap-2 ${
          isFlowLayout || sheetMode ? "h-auto" : "h-full min-h-0"
        }`}
      >
        {/* 컴팩트 컨트롤: 검색 한 줄 + 동 토글 + 정렬 + 필터 + 배치 */}
        <div className={`flex flex-col gap-2 shrink-0 ${sheetMode ? "sticky top-0 z-10 bg-elevated pb-1" : ""}`}>
          <div className="flex items-center gap-1.5">
            <div className="relative flex-1 min-w-0">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-assistive" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setDongExpanded(true)}
                placeholder={t.searchComplexInRegion || "단지명 또는 동 검색..."}
                className="w-full pl-9 pr-8 py-2 text-xs rounded-xl bg-normal border border-normal text-strong placeholder-neutral/60 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-assistive hover:text-strong"
                >
                  <X size={14} />
                </button>
              )}
            </div>
            {dongList.length > 0 && (
              <button
                type="button"
                onClick={() => setDongExpanded((v) => !v)}
                className={`h-9 inline-flex items-center gap-0.5 px-2 rounded-xl border text-[11px] font-semibold shrink-0 cursor-pointer ${
                  selectedDong !== "ALL"
                    ? "bg-primary-light border-primary/30 text-primary"
                    : "bg-normal border-normal text-strong hover:bg-alternative"
                }`}
                aria-expanded={showDongChips}
              >
                <span className="max-w-[64px] truncate">{selectedDong === "ALL" ? "동" : selectedDong}</span>
                <ChevronDown size={12} className={`transition-transform ${showDongChips ? "rotate-180" : ""}`} />
              </button>
            )}
            <button
              type="button"
              onClick={() => setFilterModalOpen(true)}
              className={`h-9 inline-flex items-center gap-1 px-2.5 rounded-xl border text-[11px] font-semibold shrink-0 cursor-pointer ${
                activeFilterCount > 0
                  ? "bg-primary-light border-primary/30 text-primary"
                  : "bg-normal border-normal text-strong hover:bg-alternative"
              }`}
            >
              <SlidersHorizontal size={12} />
              <span className="hidden sm:inline">{t.detailFilterBtn}</span>
              {activeFilterCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-primary text-white text-[10px] font-black tabular-nums">
                  {activeFilterCount}
                </span>
              )}
            </button>
            {hasPendingBatch && (
              <button
                type="button"
                onClick={() => setBatchModalOpen(true)}
                className="h-9 w-9 inline-flex items-center justify-center text-primary bg-primary-light rounded-xl border border-primary/20 shrink-0 cursor-pointer"
                title={t.batchManageTitle}
                aria-label={t.batchManageTitle}
              >
                {batchLoading || buildingBatchLoading ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <Database size={13} />
                )}
              </button>
            )}
          </div>

          {/* 법정동 칩: 기본 접힘, 동 선택/검색 포커스 시 펼침 */}
          <div
            className={`grid transition-[grid-template-rows] duration-200 ease-out ${
              showDongChips && dongList.length > 0 ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
            }`}
          >
            <div className="overflow-hidden min-h-0">
              <div
                ref={dongDrag.ref}
                {...dongDrag.events}
                className={`flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none select-none ${
                  dongDrag.isDragging ? "cursor-grabbing" : "cursor-grab"
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (dongDrag.hasDraggedRef.current) return;
                    setSelectedDong("ALL");
                  }}
                  className={`px-2.5 py-1 min-h-[30px] inline-flex items-center rounded-lg text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                    selectedDong === "ALL"
                      ? "bg-primary text-white shadow-xs"
                      : "bg-alternative text-neutral hover:bg-normal hover:text-strong"
                  }`}
                >
                  {t.allDongs || "전체 동"}
                </button>
                {dongList.map((dong) => (
                  <button
                    key={dong}
                    type="button"
                    onClick={() => {
                      if (dongDrag.hasDraggedRef.current) return;
                      setSelectedDong(dong);
                    }}
                    className={`px-2.5 py-1 min-h-[30px] inline-flex items-center rounded-lg text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                      selectedDong === dong
                        ? "bg-primary text-white shadow-xs"
                        : "bg-alternative text-neutral hover:bg-normal hover:text-strong"
                    }`}
                  >
                    {dong}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 개수 요약 + 정렬 + 활성 필터 인라인 */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-neutral">
            <span className="font-semibold text-strong tabular-nums shrink-0">
              {filteredComplexes.length.toLocaleString("ko-KR")}
              {t.unitComplex || "개 단지"}
              {mapData && filteredComplexes.length !== mapData.totalComplexes && (
                <span className="text-neutral font-normal">
                  {" "}/ 전체 {mapData.totalComplexes.toLocaleString("ko-KR")}
                </span>
              )}
            </span>
            {activeFilterChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.onClear}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary-light text-primary border border-primary/20 text-[11px] font-semibold hover:opacity-80 cursor-pointer"
              >
                <span>{chip.label}</span>
                <X size={11} />
              </button>
            ))}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="ml-auto h-7 bg-normal border border-normal rounded-lg px-1.5 text-[11px] font-medium text-strong outline-none focus:border-primary cursor-pointer shrink-0"
              aria-label="정렬"
            >
              <option value="txCount">거래건수순</option>
              <option value="latestDeal">최근 거래일순</option>
              <option value="priceHigh">최근가 높은순</option>
              <option value="priceLow">최근가 낮은순</option>
              <option value="name">단지명순</option>
            </select>
          </div>
        </div>

        {dockedCard &&
          (sheetMode ? (
            dockedCard
          ) : (
            // 선택 카드가 패널 높이를 다 먹어 리스트가 깔리지 않게 상한 + 자체 스크롤
            <div className="shrink-0 max-h-[44%] overflow-y-auto scrollbar-thin">{dockedCard}</div>
          ))}

        {/* 내부 스크롤 단지 리스트 (시트 모드는 시트 스크롤 사용) */}
        <div
          ref={listContainerRef}
          className={
            sheetMode
              ? "space-y-1.5"
              : "flex-1 overflow-y-auto space-y-1.5 min-h-[140px] pr-1 scrollbar-thin"
          }
        >
          {listItemsNode}
          {!loading && loadMoreScroll && (
            <ScrollSentinel
              hasMore={hasMoreScroll}
              onLoadMore={loadMoreScroll}
              rootRef={sheetMode ? undefined : listContainerRef}
              loadedCount={displayComplexes.length}
              totalCount={filteredComplexes.length}
            />
          )}
        </div>

        {/* 선택 단지가 스크롤 밖에 있을 때 점프 칩 */}
        {selectedComplex && !selectedVisible && !sheetMode && (
          <button
            type="button"
            onClick={scrollToSelected}
            className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-primary text-white text-[11px] font-bold shadow-lg cursor-pointer"
          >
            <ArrowUp size={12} />
            선택한 단지
          </button>
        )}
      </div>

      {/* 상세 필터 모달 (PC 중앙 모달 / 모바일 바텀시트) */}
      <ResponsiveModal
        isOpen={filterModalOpen}
        onClose={() => setFilterModalOpen(false)}
        size="md"
        title={t.detailFilterModalTitle}
        description={t.detailFilterModalDesc}
        footer={
          <div className="w-full flex items-center justify-between gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleResetAllFilters}
              disabled={activeFilterCount === 0}
            >
              {t.filterResetAllBtn}
            </Button>
            <Button size="sm" onClick={() => setFilterModalOpen(false)}>
              {t.filterApplyBtn}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          {setHasAuctionOnly && (
            <div className="flex items-center justify-between p-3 rounded-xl border border-normal bg-alternative/40">
              <div className="flex items-center gap-2 text-xs font-bold text-strong">
                <Gavel size={14} className="text-warn" />
                <span>{t.auctionOnly || "경매 있는 단지만"}</span>
              </div>
              <button
                type="button"
                onClick={() => setHasAuctionOnly(!hasAuctionOnly)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  hasAuctionOnly
                    ? "bg-warn text-white"
                    : "bg-normal border border-normal text-neutral hover:text-strong"
                }`}
              >
                {hasAuctionOnly ? "ON" : "OFF"}
              </button>
            </div>
          )}

          <ComplexMetaFilterBar filter={metaFilter} onChange={setMetaFilter} />
        </div>
      </ResponsiveModal>

      {/* 저빈도 배치 수집 관리 모달 */}
      <ResponsiveModal
        isOpen={batchModalOpen}
        onClose={() => setBatchModalOpen(false)}
        size="sm"
        title={t.batchManageTitle}
        description={t.batchManageDesc}
      >
        <div className="space-y-3">
          {hasMissingGeocode && mapData && (
            <div className="p-3.5 rounded-xl border border-normal bg-alternative/40 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-bold text-strong">{t.batchGeocodeBtn}</div>
                <div className="text-[11px] text-neutral mt-0.5 tabular-nums">
                  {mapData.geocodedCount.toLocaleString("ko-KR")} / {mapData.totalComplexes.toLocaleString("ko-KR")}
                </div>
              </div>
              <Button
                size="sm"
                onClick={() => void handleRunGeocodeBatch()}
                loading={batchLoading}
                disabled={batchLoading}
              >
                <RefreshCw size={13} />
                <span>{t.batchGeocodeBtn}</span>
              </Button>
            </div>
          )}

          {pendingBuildingMetaCount > 0 && (
            <div className="p-3.5 rounded-xl border border-normal bg-alternative/40 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-bold text-strong">{t.batchBuildingMetaBtn}</div>
                <div className="text-[11px] text-neutral mt-0.5 tabular-nums">
                  {pendingBuildingMetaCount.toLocaleString("ko-KR")}개 대기
                </div>
              </div>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => void handleRunBuildingMetaBatch()}
                loading={buildingBatchLoading}
                disabled={buildingBatchLoading}
              >
                <Building2 size={13} />
                <span>{t.batchBuildingMetaBtn}</span>
              </Button>
            </div>
          )}
        </div>
      </ResponsiveModal>
    </div>
  );
}
