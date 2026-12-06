import React, { useState } from "react";
import { Database, MapPin, Plus, Trash2, Calendar, AlertCircle } from "lucide-react";
import { RegionSearchInput } from "../../components/RegionSearchInput.js";
import { ResponsiveModal } from "../../components/ui/ResponsiveModal.js";
import { Button } from "../../components/ui/Button.js";
import type { RegionSearchResult } from "../../types.js";
import type { RegionSummary } from "./RegionCollectModal.js";

interface RegionManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  dbRegions: RegionSummary[];
  isAdmin: boolean;
  onOpenCollectModal: (lawdCode: string, regionName: string, existingRegion?: RegionSummary) => void;
  onDeleteRegion: (target: { lawdCode: string; regionName: string }) => void | Promise<void>;
  loadingCollect: boolean;
}

export function RegionManagerModal({
  isOpen,
  onClose,
  dbRegions,
  isAdmin,
  onOpenCollectModal,
  onDeleteRegion,
  loadingCollect,
}: RegionManagerModalProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearchSelect = (item: RegionSearchResult) => {
    const cleanedName = item.displayName.replace(/\s+/g, " ").trim();
    setSearchQuery("");
    onOpenCollectModal(item.lawdCode, cleanedName);
  };

  const formatPeriod = (minDate: string | null, maxDate: string | null) => {
    if (!minDate || !maxDate) return "-";
    const f = (d: string) => d.substring(0, 7).replace("-", ".");
    return `${f(minDate)} ~ ${f(maxDate)}`;
  };

  return (
    <ResponsiveModal
      isOpen={isOpen}
      onClose={onClose}
      size="xl"
      title={
        <span className="inline-flex items-center gap-2">
          <Database size={18} className="text-primary" />
          <span>수집 지역 관리</span>
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-primary-light text-primary tabular-nums">
            총 {dbRegions.length}개 지역
          </span>
        </span>
      }
      description="자동 수집 대상 지역 목록을 확인하고, 기간별 실거래 추가 수집 및 수집 중지/삭제를 관리합니다."
      footer={
        <div className="w-full flex items-center justify-between gap-3">
          <p className="text-[11px] text-assistive">
            ※ [수집 중지 및 삭제]를 누르면 새벽 자동 수집 대상에서 제외되고 적재 데이터가 삭제됩니다.
          </p>
          <Button variant="secondary" size="sm" onClick={onClose} className="shrink-0">
            닫기
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {isAdmin && (
          <div className="p-3.5 rounded-xl border border-normal bg-alternative/40">
            <div className="flex items-center justify-between mb-2 gap-2 flex-wrap">
              <span className="text-xs font-bold text-strong flex items-center gap-1.5">
                <Plus size={14} className="text-primary" />
                신규 수집 지역 등록
              </span>
              <span className="text-[11px] text-assistive">원하는 시·군·구를 검색하여 수집을 시작하세요</span>
            </div>
            <RegionSearchInput
              value={searchQuery}
              onChange={setSearchQuery}
              onSelect={handleSearchSelect}
              placeholder="예: 서울 강남구, 경기 성남시 분당구, 부산 해운대구..."
              className="w-full rounded-xl border border-normal bg-normal px-3 py-2 text-xs text-strong focus:border-primary focus:outline-none shadow-xs"
            />
          </div>
        )}

        <div className="space-y-2.5">
          {dbRegions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center text-neutral space-y-2">
              <AlertCircle size={28} className="text-neutral/60" />
              <p className="text-xs font-bold">등록된 수집 지역이 없습니다.</p>
              <p className="text-[11px] text-assistive">상단 검색창에서 수집할 지역을 검색하여 등록해 보세요.</p>
            </div>
          ) : (
            dbRegions.map((region) => (
              <div
                key={region.lawdCode}
                className="p-3.5 rounded-xl border border-normal bg-normal hover:border-primary/40 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-black text-strong flex items-center gap-1">
                      <MapPin size={13} className="text-primary shrink-0" />
                      {region.displayName}
                    </span>
                    <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-alternative border border-normal text-assistive">
                      {region.lawdCode}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-signal-light text-signal">
                      수집 중
                    </span>
                  </div>

                  <div className="flex items-center gap-4 text-[11px] text-assistive flex-wrap">
                    <span>
                      적재 실거래:{" "}
                      <strong className="text-strong font-black tabular-nums">
                        {region.transactionCount.toLocaleString("ko-KR")}건
                      </strong>
                    </span>
                    <span className="flex items-center gap-1 font-mono tabular-nums">
                      <Calendar size={11} className="text-neutral" />
                      {formatPeriod(region.minDealDate, region.maxDealDate)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <Button
                    size="sm"
                    onClick={() => onOpenCollectModal(region.lawdCode, region.displayName, region)}
                    disabled={loadingCollect}
                  >
                    <Database size={13} />
                    <span>추가 수집</span>
                  </Button>

                  {isAdmin && (
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => onDeleteRegion({ lawdCode: region.lawdCode, regionName: region.displayName })}
                      disabled={loadingCollect}
                    >
                      <Trash2 size={13} />
                      <span>수집 중지 및 삭제</span>
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </ResponsiveModal>
  );
}
