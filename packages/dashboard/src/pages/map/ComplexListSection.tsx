import React, { useMemo, useState } from "react";
import {
  Building2,
  Database,
  Gavel,
  Loader2,
  RefreshCw,
  Search,
  SlidersHorizontal,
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
  /** 태블릿(md~lg) 목록 접힘. 접히면 md 구간에서만 숨기고 lg 이상은 항상 표시. */
  listCollapsed?: boolean;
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
  mobileTab: "map" | "list";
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
  listCollapsed = false,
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
  mobileTab,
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
          onFocus={onFocusComplex}
          onSelectComplex={(name, code) => onSelectComplex(name, code || c.lawdCode)}
          onNavigateToRules={onNavigateToRules}
          onOpenAuction={onOpenAuction}
        />
      </div>
    ))
  );

  return (
    <div
      className={`md:col-span-4 lg:col-span-5 xl:col-span-4 flex flex-col w-full min-w-0 ${
        isFlowLayout ? "gap-3 pb-4" : "h-full min-h-0"
      } ${
        listCollapsed
          ? "hidden lg:flex"
          : mobileTab === "map"
            ? "hidden md:flex"
            : "flex"
      }`}
      style={isFlowLayout ? undefined : { height: "100%" }}
    >
      <div
        className={`bg-elevated border border-normal rounded-2xl p-3 sm:p-3.5 flex flex-col shadow-sm gap-2.5 ${
          isFlowLayout ? "" : "h-full min-h-0"
        }`}
      >
        {/* 1. 상단 지역 요약 + 저빈도 배치 수집 트리거 */}
        {mapData && (
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-normal/60 shrink-0">
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-bold text-strong truncate">{mapData.regionName}</span>
              <span className="text-[11px] text-neutral truncate tabular-nums">
                {hasActiveMetaFilters || hasAuctionOnly || searchQuery.trim() || selectedDong !== "ALL"
                  ? (t.filteredComplexesSummary || "필터 조건 만족 {filtered}개 단지 (전체 {total}개 중)")
                      .replace("{filtered}", String(filteredComplexes.length))
                      .replace("{total}", String(mapData.totalComplexes))
                  : `총 ${mapData.totalComplexes.toLocaleString("ko-KR")}개 단지 중 ${mapData.geocodedCount.toLocaleString("ko-KR")}개 위치 표시`}
              </span>
            </div>

            {hasPendingBatch && (
              <button
                type="button"
                onClick={() => setBatchModalOpen(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-[11px] font-semibold text-primary bg-primary-light hover:opacity-90 rounded-lg border border-primary/20 transition-opacity shrink-0 cursor-pointer"
                title={t.batchManageTitle}
              >
                {batchLoading || buildingBatchLoading ? (
                  <Loader2 size={12} className="animate-spin" />
                ) : (
                  <Database size={12} />
                )}
                <span>{t.batchManageBtn}</span>
              </button>
            )}
          </div>
        )}

        {/* 2. 검색창 */}
        <div className="relative shrink-0">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-assistive" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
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

        {/* 3. 법정동 가로 스크롤 칩 */}
        {dongList.length > 0 && (
          <div
            ref={dongDrag.ref}
            {...dongDrag.events}
            className={`flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none shrink-0 select-none ${
              dongDrag.isDragging ? "cursor-grabbing" : "cursor-grab"
            }`}
          >
            <button
              type="button"
              onClick={() => {
                if (dongDrag.hasDraggedRef.current) return;
                setSelectedDong("ALL");
              }}
              className={`px-2.5 py-1 min-h-[34px] inline-flex items-center rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors select-none cursor-pointer ${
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
                className={`px-2.5 py-1 min-h-[34px] inline-flex items-center rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors select-none cursor-pointer ${
                  selectedDong === dong
                    ? "bg-primary text-white shadow-xs"
                    : "bg-alternative text-neutral hover:bg-normal hover:text-strong"
                }`}
              >
                {dong}
              </button>
            ))}
          </div>
        )}

        {/* 4. 컴팩트 컨트롤 바: 단지 수 · 정렬 · 상세 필터 버튼 */}
        <div className="flex flex-wrap items-center justify-between text-[11px] text-neutral pt-0.5 shrink-0 gap-2">
          <span className="font-semibold text-strong tabular-nums">
            {filteredComplexes.length.toLocaleString("ko-KR")}
            {t.unitComplex || "개 단지"}
          </span>

          <div className="flex items-center gap-1.5">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="h-8 bg-normal border border-normal rounded-lg px-2 text-[11px] font-medium text-strong outline-none focus:border-primary cursor-pointer"
            >
              <option value="txCount">거래건수 많은순</option>
              <option value="latestDeal">최근 거래일순</option>
              <option value="priceHigh">최근 거래가 높은순</option>
              <option value="priceLow">최근 거래가 낮은순</option>
              <option value="name">단지명 가나다순</option>
            </select>

            <button
              type="button"
              onClick={() => setFilterModalOpen(true)}
              className={`h-8 inline-flex items-center gap-1.5 px-2.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeFilterCount > 0
                  ? "bg-primary-light border-primary/30 text-primary"
                  : "bg-normal border-normal text-strong hover:bg-alternative"
              }`}
            >
              <SlidersHorizontal size={12} />
              <span>{t.detailFilterBtn}</span>
              {activeFilterCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-primary text-white text-[10px] font-black tabular-nums">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* 5. 활성 상세 필터 요약 칩 */}
        {activeFilterChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {activeFilterChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.onClear}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary-light text-primary border border-primary/20 text-[11px] font-semibold hover:opacity-80 transition-opacity cursor-pointer"
              >
                <span>{chip.label}</span>
                <X size={11} />
              </button>
            ))}
          </div>
        )}

        {/* 6. 데스크톱/태블릿 내부 스크롤 단지 리스트 + ScrollSentinel */}
        {!isFlowLayout && (
          <div ref={listContainerRef} className="flex-1 overflow-y-auto space-y-2 min-h-0 pr-1 scrollbar-thin">
            {listItemsNode}
            {!loading && loadMoreScroll && (
              <ScrollSentinel
                hasMore={hasMoreScroll}
                onLoadMore={loadMoreScroll}
                rootRef={listContainerRef}
                loadedCount={displayComplexes.length}
                totalCount={filteredComplexes.length}
              />
            )}
          </div>
        )}
      </div>

      {/* 모바일 플로우 모드: 프레임 없이 화면에 리스트 표시 + ScrollSentinel */}
      {isFlowLayout && (
        <div ref={listContainerRef} className="space-y-2">
          {listItemsNode}
          {!loading && loadMoreScroll && (
            <ScrollSentinel
              hasMore={hasMoreScroll}
              onLoadMore={loadMoreScroll}
              loadedCount={displayComplexes.length}
              totalCount={filteredComplexes.length}
            />
          )}
        </div>
      )}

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
