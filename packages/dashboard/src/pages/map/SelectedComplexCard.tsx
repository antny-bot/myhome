import React from "react";
import { X, ArrowRight, Bell, Gavel } from "lucide-react";
import type { RegionMapComplexItem } from "@myhome/shared";
import { ComplexMetaBadges } from "../../components/common/ComplexMetaBadges";
import { useLocale } from "../../lib/i18n";

export interface SelectedComplexCardProps {
  complex: RegionMapComplexItem;
  onClose: () => void;
  onSelectComplex: (complexName: string, lawdCode?: string) => void;
  onNavigateToRules?: (initData: { regionName: string; regionCode?: string; apartmentKeywords: string[] }) => void;
  onOpenAuction?: (complex: RegionMapComplexItem) => void;
  /** panel: 우측 상세 패널. docked: 모바일 시트 peek. floating: 지도 하단 플로팅. */
  variant?: "floating" | "docked" | "panel";
}

export function SelectedComplexCard({
  complex,
  onClose,
  onSelectComplex,
  onNavigateToRules,
  onOpenAuction,
  variant = "floating",
}: SelectedComplexCardProps) {
  const { t } = useLocale();

  return (
    <div
      className={
        variant === "panel"
          ? "bg-elevated rounded-2xl p-3.5 border border-primary/25 shadow-xl animate-fade-in-up"
          : variant === "docked"
            ? "shrink-0 bg-primary/5 rounded-2xl p-2.5 border border-primary/25 shadow-sm animate-fade-in-up"
          : "absolute bottom-4 inset-x-3 sm:left-auto sm:right-4 sm:w-80 md:w-72 xl:w-96 max-w-[calc(100%-24px)] z-20 bg-elevated/95 backdrop-blur-md rounded-2xl p-4 border border-primary/25 shadow-2xl animate-fade-in-up"
      }
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <h3 className="text-sm font-black text-strong">
              {complex.name}
            </h3>
            {complex.dongName && (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-primary-light text-primary">
                {complex.dongName}
              </span>
            )}
            {complex.auctionCount != null && complex.auctionCount > 0 && (
              <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-warn text-white shadow-xs">
                {t.auctionCount.replace("{count}", String(complex.auctionCount))}
              </span>
            )}
          </div>
          <p className="text-[11px] text-neutral mt-0.5">
            {complex.regionName} {complex.jibun || complex.roadName || ""}
          </p>
        </div>
        <button
          onClick={onClose}
          className="text-assistive hover:text-strong p-2 -m-1 shrink-0"
          title={t.close || "Close"}
        >
          <X size={16} />
        </button>
      </div>

      {/* 건축물대장 4대 메타 뱃지 */}
      <ComplexMetaBadges
        totalHouseholds={complex.totalHouseholds}
        totalParking={complex.totalParking}
        parkingPerHousehold={complex.parkingPerHousehold}
        useApprovalDate={complex.useApprovalDate}
        size="md"
        className="mb-2"
      />

      {/* 가격 및 거래 정보 그리드 */}
      <div className="grid grid-cols-3 gap-2 py-2 my-1.5 border-y border-normal text-center">
        <div className="flex flex-col">
          <span className="text-[10px] text-assistive">{t.latestDealPrice || "최근 거래"}</span>
          <span className="text-xs font-black text-primary tabular-nums">
            {complex.latestPriceEok !== null ? `${complex.latestPriceEok}${t.eokUnit}` : "-"}
          </span>
        </div>
        <div className="flex flex-col border-x border-normal">
          <span className="text-[10px] text-assistive">{t.avgDealPrice || "평균 가격"}</span>
          <span className="text-xs font-bold text-strong tabular-nums">
            {complex.avgPriceEok !== null ? `${complex.avgPriceEok}${t.eokUnit}` : "-"}
          </span>
        </div>
        <div className="flex flex-col">
          <span className="text-[10px] text-assistive">{t.dealCountLabel || "총 거래건수"}</span>
          <span className="text-xs font-bold text-strong tabular-nums">
            {complex.txCount}{t.countUnit}
          </span>
        </div>
      </div>

      {/* 경매 진행 정보 배너 */}
      {complex.auctionCount != null && complex.auctionCount > 0 && (
        <div className="mb-2.5 p-2 rounded-xl bg-warn-light border border-warn/30 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs text-warn">
            <Gavel size={13} className="text-warn shrink-0" />
            <span className="font-bold">
              {t.auctionCount.replace("{count}", String(complex.auctionCount))}
              {complex.lowestAuctionPrice ? ` (${t.auctionMinPrice} ${complex.lowestAuctionPrice.toFixed(2)}${t.eokUnit})` : ""}
            </span>
          </div>
          {onOpenAuction && (
            <button
              type="button"
              onClick={() => onOpenAuction(complex)}
              className="px-2 py-1 rounded-lg bg-warn hover:opacity-90 text-white text-[10px] font-bold shadow-xs transition-opacity"
            >
              {t.viewAuctionDetail}
            </button>
          )}
        </div>
      )}

      {/* 하단 액션 버튼 */}
      <div className="flex items-center gap-2 mt-2 pt-1">
        {onNavigateToRules && (
          <button
            type="button"
            onClick={() => {
              onNavigateToRules({
                regionName: complex.regionName,
                regionCode: complex.lawdCode,
                apartmentKeywords: [complex.name]
              });
            }}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold transition-all active:scale-98"
          >
            <Bell size={13} className="text-amber-500" />
            <span>알림 등록</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => onSelectComplex(complex.name, complex.lawdCode)}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-primary text-white hover:bg-primary/90 text-xs font-bold shadow-md shadow-primary/20 transition-all active:scale-98"
        >
          <span>심층 분석</span>
          <ArrowRight size={13} />
        </button>
      </div>
    </div>
  );
}
export default SelectedComplexCard;

