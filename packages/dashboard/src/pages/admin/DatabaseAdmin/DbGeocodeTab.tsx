import React, { useState } from "react";
import { AlertCircle, Building2, ListFilter, MapPin, Play, RefreshCw, Settings } from "lucide-react";
import { CoordPickerMap } from "../../../components/CoordPickerMap.js";
import { SectionCard } from "../../../components/SectionCard.js";
import { ScrollSentinel } from "../../../components/common/index.js";
import {
  Button,
  CardListSkeleton,
  ConfirmDialog,
  ResponsiveModal,
} from "../../../components/ui/index.js";
import { useInfiniteSlice } from "../../../hooks/useInfiniteSlice.js";
import { classNames } from "../../../lib/format.js";
import { useLocale } from "../../../lib/i18n.js";
import type { BatchProgress, GeocodeStats } from "./types.js";

interface DbGeocodeTabProps {
  geocodeStats: GeocodeStats | null;
  geocodePercentage: number;
  batchLoading: boolean;
  batchResult: { total: number; success: number; failed: number } | null;
  batchProgress: BatchProgress | null;
  shouldStopBatch: boolean;
  pendingComplexes: any[];
  loadingPending: boolean;
  handleGeocodeBatch: () => Promise<void>;
  handleStopBatch: () => void;
  coordsQuery: string;
  setCoordsQuery: (val: string) => void;
  showCoordsDropdown: boolean;
  setShowCoordsDropdown: (val: boolean) => void;
  activeCoordsIndex: number;
  setActiveCoordsIndex: React.Dispatch<React.SetStateAction<number>>;
  coordsApartments: any[];
  searchingCoords: boolean;
  selectedComplex: any | null;
  setSelectedComplex: (val: any | null) => void;
  editLat: string;
  setEditLat: (val: string) => void;
  editLng: string;
  setEditLng: (val: string) => void;
  coordsUpdating: boolean;
  resetConfirmOpen: boolean;
  setResetConfirmOpen: (open: boolean) => void;
  handleSelectCoordsComplex: (complex: any) => void;
  handleUpdateCoords: () => Promise<void>;
  handleResetCoords: () => void;
  confirmResetCoords: () => Promise<void>;
}

export function DbGeocodeTab(props: DbGeocodeTabProps) {
  const {
    geocodeStats,
    geocodePercentage,
    batchLoading,
    batchResult,
    batchProgress,
    shouldStopBatch,
    pendingComplexes,
    loadingPending,
    handleGeocodeBatch,
    handleStopBatch,
    coordsQuery,
    setCoordsQuery,
    showCoordsDropdown,
    setShowCoordsDropdown,
    activeCoordsIndex,
    setActiveCoordsIndex,
    coordsApartments,
    searchingCoords,
    selectedComplex,
    editLat,
    setEditLat,
    editLng,
    setEditLng,
    coordsUpdating,
    resetConfirmOpen,
    setResetConfirmOpen,
    handleSelectCoordsComplex,
    handleUpdateCoords,
    handleResetCoords,
    confirmResetCoords,
  } = props;

  const { t } = useLocale();
  const [failuresModalOpen, setFailuresModalOpen] = useState(false);
  const [coordsModalOpen, setCoordsModalOpen] = useState(false);

  const {
    visibleItems: visiblePending,
    hasMore: hasMorePending,
    loadMore: loadMorePending,
  } = useInfiniteSlice(pendingComplexes, { initialCount: 30, step: 30 });

  const onSelectComplexAndOpen = (complex: any) => {
    handleSelectCoordsComplex(complex);
    setCoordsModalOpen(true);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2 items-start">
      {/* Geocoding 좌표 캐싱 관리 */}
      <SectionCard title="Geocoding 좌표 캐싱 관리" right={<Settings size={15} className="text-neutral" />}>
        {!geocodeStats ? (
          <CardListSkeleton count={3} />
        ) : (
          <div className="space-y-4">
            <p className="text-xs text-neutral">
              지하철역 주변 역세권 분석 속도 및 데이터 정확도 향상을 위해 로컬 DB에 등록된 아파트 단지 주소를 위도·경도
              좌표로 일괄 변환(Geocoding) 및 캐싱합니다.
            </p>
            <div className="flex justify-between items-center text-xs font-bold border-t border-normal/50 pt-3">
              <span className="text-neutral">좌표 데이터 현황</span>
              <span className="text-strong">
                {geocodeStats.geocoded || 0} / {geocodeStats.total || 0} 단지 ({geocodePercentage}%)
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-alternative overflow-hidden border border-normal">
              <div
                className="h-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${geocodePercentage}%` }}
              />
            </div>

            {geocodeStats.pending > 0 ? (
              <div className="space-y-3">
                <p className="text-[11px] text-neutral leading-relaxed">
                  현재 DB에 등록된 아파트 중 <strong>{geocodeStats.pending}개</strong> 단지의 위도·경도 좌표가 없습니다.
                  국토부 지번 주소 기반으로 카카오 Geocoding 일괄 수집을 실행할 수 있습니다.
                </p>
                {batchLoading ? (
                  <div className="flex gap-2">
                    <div className="flex-1 py-2.5 rounded-xl bg-emerald-600/20 text-emerald-600 font-bold flex items-center justify-center gap-2 border border-emerald-500/20 text-sm">
                      <RefreshCw size={15} className="animate-spin text-emerald-600 shrink-0" />
                      <span>
                        {batchProgress?.isPaused
                          ? t.geocodeBatchPausing || "수집 대기 중 (API 제한 방지)..."
                          : `${t.geocodeCollecting || "수집 중"} (${batchProgress?.processed} / ${batchProgress?.total})`}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleStopBatch}
                      disabled={shouldStopBatch}
                      className="whitespace-nowrap px-4 py-2.5 rounded-xl bg-red-500 text-white font-bold hover:bg-red-600 active:scale-95 transition-all flex items-center justify-center gap-1.5 shadow-lg shadow-red-500/20 disabled:opacity-50 text-sm shrink-0"
                    >
                      중단
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleGeocodeBatch}
                    className="whitespace-nowrap w-full py-2.5 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-500 active:scale-95 transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 text-sm"
                  >
                    <Play size={15} />
                    <span>좌표 미확보 단지 일괄 수집</span>
                  </button>
                )}
              </div>
            ) : (
              <p className="text-[11px] text-emerald-500 font-semibold flex items-center gap-1.5 py-2">
                ✓ 모든 아파트 단지의 위도·경도 좌표가 확보되었습니다.
              </p>
            )}

            {batchProgress && (
              <div className="text-[11px] font-semibold text-neutral flex items-center justify-between bg-alternative/40 p-2.5 rounded-lg border border-normal/50">
                <span>
                  진행 수치 · 성공 <span className="text-emerald-500 font-bold">{batchProgress.success}</span> | 실패{" "}
                  <span className="text-warn font-bold">{batchProgress.failed}</span>
                </span>
                {batchProgress.failures.length > 0 && (
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={ListFilter}
                    onClick={() => setFailuresModalOpen(true)}
                  >
                    실패 목록 ({batchProgress.failures.length}건)
                  </Button>
                )}
              </div>
            )}

            {batchResult && !batchLoading && (
              <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-600 font-bold space-y-1">
                <p>✓ Geocoding 수집 배치 완료 {shouldStopBatch && "(사용자 요청으로 중단됨)"}</p>
                <p>
                  - 대상: {batchResult.total}건 / 성공: {batchResult.success}건 / 실패: {batchResult.failed}건
                </p>
              </div>
            )}
          </div>
        )}
      </SectionCard>

      {/* 단지 좌표 수동 관리 */}
      <SectionCard title="단지 좌표 수동 관리">
        <div className="space-y-4">
          <p className="text-xs text-neutral">
            Geocoding이 잘못되었거나 지도가 엉뚱한 위치를 가리키는 아파트 단지의 좌표를 수동으로 수정하거나 리셋할 수
            있습니다.
          </p>

          <div className="space-y-2">
            <span className="text-xs font-bold text-strong flex items-center gap-1.5">
              <AlertCircle className="h-3.5 w-3.5 text-orange-500 shrink-0" />
              {t.geocodePendingListTitle} ({pendingComplexes.length}건)
            </span>

            {loadingPending ? (
              <CardListSkeleton count={3} />
            ) : pendingComplexes.length === 0 ? (
              <p className="text-[11px] text-emerald-500 font-semibold bg-emerald-500/5 border border-emerald-500/10 p-3 rounded-lg">
                ✓ {t.noGeocodePendingComplexes}
              </p>
            ) : (
              <div className="overflow-y-auto max-h-[240px] border border-normal rounded-lg bg-alternative/20 p-1.5 space-y-1">
                {visiblePending.map((complex, idx) => (
                  <button
                    key={complex.id}
                    type="button"
                    onClick={() => onSelectComplexAndOpen(complex)}
                    className={classNames(
                      "w-full text-left p-2 rounded-md text-xs transition-colors flex flex-col gap-0.5 border animate-stagger-in",
                      selectedComplex?.id === complex.id
                        ? "bg-primary/10 border-primary text-primary font-bold shadow-sm"
                        : "bg-normal border-normal hover:bg-alternative/40 text-strong"
                    )}
                    style={{ "--stagger-idx": Math.min(idx, 12) } as React.CSSProperties}
                  >
                    <span className="font-bold flex items-center gap-1">
                      <Building2 className="h-3 w-3 text-neutral" />
                      {complex.name}
                    </span>
                    <span className="text-[10px] text-neutral pl-4">
                      {complex.regionName || complex.lawdCode} {complex.dongName ? `· ${complex.dongName}` : ""}{" "}
                      {complex.jibun ? ` ${complex.jibun}` : ""}
                    </span>
                    {complex.geocodeError && (
                      <span className="text-[9px] text-warn pl-4 font-normal italic">
                        Error: {complex.geocodeError}
                      </span>
                    )}
                  </button>
                ))}
                <ScrollSentinel
                  hasMore={hasMorePending}
                  onLoadMore={loadMorePending}
                  loadedCount={visiblePending.length}
                  totalCount={pendingComplexes.length}
                />
              </div>
            )}
          </div>

          <div className="space-y-3 p-3 rounded-lg border border-normal bg-alternative/30">
            <span className="text-xs font-bold text-strong flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-neutral shrink-0" />
              단지 검색 및 좌표 설정
            </span>
            <div className="relative flex gap-2 items-center mt-1">
              <div className="flex-1 relative">
                <input
                  type="text"
                  className="w-full h-[38px] rounded-lg border border-normal bg-normal pl-3 pr-8 text-xs font-semibold text-strong outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                  value={coordsQuery}
                  onChange={(e) => {
                    setCoordsQuery(e.target.value);
                    setShowCoordsDropdown(true);
                  }}
                  onFocus={() => setShowCoordsDropdown(true)}
                  onBlur={() => {
                    setTimeout(() => {
                      setShowCoordsDropdown(false);
                      setActiveCoordsIndex(-1);
                    }, 200);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      if (
                        showCoordsDropdown &&
                        activeCoordsIndex >= 0 &&
                        activeCoordsIndex < coordsApartments.length
                      ) {
                        onSelectComplexAndOpen(coordsApartments[activeCoordsIndex]);
                      }
                    } else if (showCoordsDropdown && coordsApartments.length > 0) {
                      if (e.key === "ArrowDown") {
                        e.preventDefault();
                        setActiveCoordsIndex((prev) => (prev < coordsApartments.length - 1 ? prev + 1 : prev));
                      } else if (e.key === "ArrowUp") {
                        e.preventDefault();
                        setActiveCoordsIndex((prev) => (prev > 0 ? prev - 1 : -1));
                      } else if (e.key === "Escape") {
                        setShowCoordsDropdown(false);
                        setActiveCoordsIndex(-1);
                      }
                    }
                  }}
                  placeholder="좌표를 수정할 단지명 검색..."
                  autoComplete="off"
                />
                {searchingCoords && (
                  <RefreshCw className="absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 animate-spin text-neutral" />
                )}

                {showCoordsDropdown && coordsApartments.length > 0 && (
                  <ul className="absolute z-30 left-0 right-0 top-full mt-1 max-h-40 overflow-auto rounded-lg border border-normal bg-elevated py-1 shadow-lg">
                    {coordsApartments.map((complex, index) => (
                      <li key={`${complex.id}-${index}`}>
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => onSelectComplexAndOpen(complex)}
                          className={classNames(
                            "w-full text-left px-3 py-1.5 text-xs transition-colors",
                            index === activeCoordsIndex
                              ? "bg-primary/10 text-primary font-semibold"
                              : "hover:bg-alternative text-strong"
                          )}
                        >
                          {complex.name}{" "}
                          <span className="text-[10px] text-neutral">
                            ({complex.regionName || complex.lawdCode})
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              {selectedComplex && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setCoordsModalOpen(true)}
                >
                  지도 열기
                </Button>
              )}
            </div>
          </div>
        </div>
      </SectionCard>

      {/* 좌표 수집 실패 목록 모달 */}
      <ResponsiveModal
        isOpen={failuresModalOpen}
        onClose={() => setFailuresModalOpen(false)}
        title={`좌표 수집 실패 목록 (${batchProgress?.failures.length || 0}건)`}
        size="lg"
        footer={
          <div className="flex justify-end w-full">
            <Button variant="primary" size="sm" onClick={() => setFailuresModalOpen(false)}>
              닫기
            </Button>
          </div>
        }
      >
        {batchProgress && batchProgress.failures.length > 0 && (
          <div className="overflow-x-auto max-h-[60vh] border border-normal rounded-xl bg-elevated text-xs">
            <table className="w-full text-left border-collapse whitespace-nowrap">
              <thead className="sticky top-0 bg-alternative text-neutral border-b border-normal">
                <tr>
                  <th className="p-2.5 font-bold">단지명</th>
                  <th className="p-2.5 font-bold">검색 주소</th>
                  <th className="p-2.5 font-bold">실패 사유</th>
                </tr>
              </thead>
              <tbody>
                {batchProgress.failures.map((fail, idx) => (
                  <tr key={idx} className="border-b border-normal/30 last:border-b-0 hover:bg-alternative/30">
                    <td className="p-2.5 font-semibold text-strong max-w-[160px] truncate" title={fail.name}>
                      {fail.name}
                    </td>
                    <td className="p-2.5 text-neutral truncate max-w-[200px]" title={fail.query}>
                      {fail.query}
                    </td>
                    <td className="p-2.5 text-warn max-w-[200px] truncate" title={fail.reason}>
                      {fail.reason}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </ResponsiveModal>

      {/* 단지 좌표 수동 수정 지도 모달 */}
      <ResponsiveModal
        isOpen={coordsModalOpen && Boolean(selectedComplex)}
        onClose={() => setCoordsModalOpen(false)}
        title={selectedComplex ? `${selectedComplex.name} 좌표 수정` : "좌표 수정"}
        size="lg"
        footer={
          <div className="flex gap-2 justify-end w-full">
            <Button
              variant="secondary"
              size="sm"
              disabled={coordsUpdating}
              onClick={handleResetCoords}
            >
              좌표 초기화(재수집)
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={coordsUpdating}
              disabled={!editLat.trim() || !editLng.trim()}
              onClick={() => void handleUpdateCoords()}
            >
              좌표 저장
            </Button>
          </div>
        }
      >
        {selectedComplex && (
          <div className="space-y-4">
            <CoordPickerMap
              lat={editLat && !isNaN(parseFloat(editLat)) ? parseFloat(editLat) : null}
              lng={editLng && !isNaN(parseFloat(editLng)) ? parseFloat(editLng) : null}
              regionName={selectedComplex.regionName || ""}
              complexName={selectedComplex.name}
              onSelectCoords={(lat, lng) => {
                setEditLat(String(lat));
                setEditLng(String(lng));
              }}
            />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-neutral mb-1">위도 (Latitude)</label>
                <input
                  type="text"
                  className="w-full h-[36px] rounded-lg border border-normal bg-normal px-3 text-xs font-semibold text-strong outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                  value={editLat}
                  onChange={(e) => setEditLat(e.target.value)}
                  placeholder="예: 37.123456"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-neutral mb-1">경도 (Longitude)</label>
                <input
                  type="text"
                  className="w-full h-[36px] rounded-lg border border-normal bg-normal px-3 text-xs font-semibold text-strong outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                  value={editLng}
                  onChange={(e) => setEditLng(e.target.value)}
                  placeholder="예: 127.123456"
                />
              </div>
            </div>
          </div>
        )}
      </ResponsiveModal>

      <ConfirmDialog
        isOpen={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={() => void confirmResetCoords()}
        title="좌표 초기화"
        message={
          selectedComplex
            ? `'${selectedComplex.name}' 단지의 좌표를 초기화하고 다시 Geocoding 하도록 설정하시겠습니까?`
            : ""
        }
        confirmText="초기화"
        tone="danger"
        loading={coordsUpdating}
      />
    </div>
  );
}
