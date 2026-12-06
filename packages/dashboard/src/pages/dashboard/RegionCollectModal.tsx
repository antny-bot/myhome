import {
  Calendar,
  AlertCircle,
  Database,
  MapPin,
  RefreshCw,
  Trash2,
  Check,
} from "lucide-react";
import { useLocale } from "../../lib/i18n";
import { ResponsiveModal } from "../../components/ui/ResponsiveModal";
import { Button } from "../../components/ui/Button";

export interface RegionSummary {
  lawdCode: string;
  displayName: string;
  createdAt: string;
  transactionCount: number;
  minDealDate: string | null;
  maxDealDate: string | null;
}

export interface CollectProgress {
  processed: number;
  total: number;
  success: number;
  failed: number;
  failures: { month: string; reason: string }[];
}

export interface RegionCollectModalProps {
  isOpen: boolean;
  modalData: {
    lawdCode: string;
    regionName: string;
    isExisting: boolean;
    existingRegion?: RegionSummary;
  } | null;
  onClose: () => void;
  startMonth: string;
  setStartMonth: (val: string) => void;
  endMonth: string;
  setEndMonth: (val: string) => void;
  modalError: string;
  loadingCollect: boolean;
  collectProgress: CollectProgress | null;
  shouldStopCollect: boolean;
  onStopCollect: () => void;
  onSubmit: () => void;
  onDelete: () => void;
  isAdmin?: boolean;
}

export function RegionCollectModal({
  isOpen,
  modalData,
  onClose,
  startMonth,
  setStartMonth,
  endMonth,
  setEndMonth,
  modalError,
  loadingCollect,
  collectProgress,
  shouldStopCollect,
  onStopCollect,
  onSubmit,
  onDelete,
  isAdmin = false,
}: RegionCollectModalProps) {
  const { t } = useLocale();

  if (!modalData) return null;

  return (
    <ResponsiveModal
      isOpen={isOpen}
      onClose={onClose}
      size="md"
      closeOnOverlayClick={!loadingCollect}
      closeOnEsc={!loadingCollect}
      showCloseButton={!loadingCollect}
      title={
        <span className="inline-flex items-center gap-2">
          <Database className="h-4 w-4 text-primary shrink-0" />
          <span>{modalData.isExisting ? "실거래 추가 집계 (기간 연장)" : "신규 지역 실거래 집계"}</span>
          {modalData.isExisting && (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-signal-light text-signal">
              수집 등록됨
            </span>
          )}
        </span>
      }
      footer={
        <div className="w-full flex flex-wrap items-center justify-between gap-2">
          {isAdmin && modalData.isExisting ? (
            <Button
              variant="danger"
              size="sm"
              onClick={onDelete}
              disabled={loadingCollect}
            >
              <Trash2 size={14} />
              <span>수집 중지 및 지역 삭제</span>
            </Button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2 ml-auto">
            <Button
              variant="secondary"
              size="sm"
              onClick={onClose}
              disabled={loadingCollect}
            >
              취소
            </Button>
            <Button
              size="sm"
              onClick={onSubmit}
              disabled={loadingCollect}
              loading={loadingCollect}
            >
              {loadingCollect ? (
                <span>
                  {t.collectProgressStatus || "집계 중"}{" "}
                  {collectProgress ? `(${collectProgress.processed}/${collectProgress.total})` : ""}
                </span>
              ) : (
                <>
                  <Check size={13} />
                  <span>집계 시작</span>
                </>
              )}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4 text-xs">
        <div className="rounded-xl bg-alternative/40 p-3.5 border border-normal/60 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-0.5 min-w-0">
              <span className="text-[11px] text-assistive font-semibold">선택한 지역</span>
              <p className="text-sm font-black text-strong flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-primary shrink-0" />
                {modalData.regionName}
              </p>
            </div>
            <span className="text-[11px] font-mono text-assistive bg-normal px-2 py-0.5 rounded border border-normal shrink-0">
              코드 {modalData.lawdCode}
            </span>
          </div>

          {modalData.isExisting && modalData.existingRegion && (
            <div className="pt-2 border-t border-normal/40 grid grid-cols-2 gap-2 text-[11px]">
              <div>
                <span className="text-assistive">기존 집계 건수</span>
                <p className="font-bold text-strong mt-0.5 tabular-nums">
                  {modalData.existingRegion.transactionCount.toLocaleString("ko-KR")}건
                </p>
              </div>
              <div>
                <span className="text-assistive">기존 집계 기간</span>
                <p className="font-bold text-strong mt-0.5 tabular-nums">
                  {modalData.existingRegion.minDealDate && modalData.existingRegion.maxDealDate
                    ? `${modalData.existingRegion.minDealDate.substring(0, 7)} ~ ${modalData.existingRegion.maxDealDate.substring(0, 7)}`
                    : "-"}
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-2 text-[11px] font-bold text-neutral">
            <Calendar size={14} className="text-primary" />
            <span>집계 기간 설정 (YYYYMM 형식)</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="startMonth" className="text-[11px] text-neutral font-semibold">
                시작년월
              </label>
              <input
                id="startMonth"
                type="text"
                maxLength={6}
                value={startMonth}
                onChange={(e) => setStartMonth(e.target.value.replace(/\D/g, ""))}
                placeholder="예: 202601"
                className="w-full rounded-xl border border-normal bg-normal px-3 py-2 text-xs font-bold text-strong focus:border-primary focus:outline-none tabular-nums"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="endMonth" className="text-[11px] text-neutral font-semibold">
                종료년월
              </label>
              <input
                id="endMonth"
                type="text"
                maxLength={6}
                value={endMonth}
                onChange={(e) => setEndMonth(e.target.value.replace(/\D/g, ""))}
                placeholder="예: 202607"
                className="w-full rounded-xl border border-normal bg-normal px-3 py-2 text-xs font-bold text-strong focus:border-primary focus:outline-none tabular-nums"
              />
            </div>
          </div>

          <div className="p-2.5 rounded-lg bg-alternative/40 border border-normal text-[11px] text-neutral flex items-start gap-2 leading-relaxed">
            <AlertCircle size={14} className="text-primary shrink-0 mt-0.5" />
            <span>
              {modalData.isExisting
                ? "기존 수집 데이터와 겹치지 않는 추가 기간만 지정하셔도 되며, 이미 수집된 달을 포함해 집계하면 해당 기간의 로컬 실거래가 자동 업데이트(Upsert)됩니다."
                : "집계 시작 시, 국토교통부 OpenAPI를 호출하여 실시간으로 해당 지역의 실거래 데이터를 긁어와 로컬 SQLite DB에 일괄 upsert 및 적재합니다."}
            </span>
          </div>
        </div>

        {loadingCollect && collectProgress && (
          <div className="space-y-3 p-3.5 rounded-xl bg-primary-light/50 border border-primary/20">
            <div className="flex gap-2">
              <div className="flex-1 py-2 rounded-xl bg-primary-light text-primary font-bold flex items-center justify-center gap-2 border border-primary/20 text-xs">
                <RefreshCw size={13} className="animate-spin text-primary shrink-0" />
                <span className="tabular-nums">
                  {t.collectingProgressText || "실거래 수집 중"} ({collectProgress.processed} / {collectProgress.total} 개월)
                </span>
              </div>
              <Button
                variant="danger"
                size="sm"
                onClick={onStopCollect}
                disabled={shouldStopCollect}
              >
                {t.stopBtn || "중단"}
              </Button>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between items-center text-[11px] font-bold text-neutral">
                <span>{t.collectProgressTitle || "실거래 데이터 수집 진행 상황"}</span>
                <span className="tabular-nums">
                  {Math.round((collectProgress.processed / collectProgress.total) * 100)}%
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-alternative overflow-hidden border border-normal">
                <div
                  className="h-full bg-primary transition-all duration-300"
                  style={{ width: `${(collectProgress.processed / collectProgress.total) * 100}%` }}
                />
              </div>
            </div>

            <div className="text-[11px] font-semibold text-neutral flex justify-between bg-alternative/40 p-2 rounded-lg border border-normal/50">
              <span>{t.progressStatsTitle || "진행 수치"}</span>
              <span className="tabular-nums">
                성공: <span className="text-signal font-bold">{collectProgress.success}</span> | 실패:{" "}
                <span className="text-warn font-bold">{collectProgress.failed}</span>
              </span>
            </div>

            {collectProgress.failures.length > 0 && (
              <div className="border border-warn/30 rounded-lg bg-warn-light p-3 space-y-2">
                <div className="flex justify-between items-center text-[11px] font-bold text-warn">
                  <span>
                    {t.collectFailuresTitle || "실거래 수집 실패 목록"} ({collectProgress.failures.length}건)
                  </span>
                </div>
                <div className="overflow-y-auto max-h-40 border border-normal rounded bg-elevated text-[11px]">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-normal bg-alternative/30 font-bold text-neutral">
                        <th className="p-1.5">{t.monthLabel || "대상월"}</th>
                        <th className="p-1.5">{t.reasonLabel || "실패 사유"}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {collectProgress.failures.map((fail, idx) => (
                        <tr key={idx} className="border-b border-normal last:border-0 hover:bg-alternative/20">
                          <td className="p-1.5 font-semibold text-neutral">{fail.month}</td>
                          <td className="p-1.5 text-warn">{fail.reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {modalError && (
          <div className="p-2.5 rounded-lg bg-warn-light border border-warn/30 text-[11px] text-warn flex items-center gap-1.5">
            <AlertCircle size={13} className="shrink-0" />
            <span>{modalError}</span>
          </div>
        )}
      </div>
    </ResponsiveModal>
  );
}
