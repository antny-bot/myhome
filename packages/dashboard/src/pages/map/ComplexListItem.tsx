import React from "react";
import { Map as MapIcon, ArrowRight, Bell, Gavel } from "lucide-react";
import type { RegionMapComplexItem } from "@myhome/shared";
import { ComplexMetaBadges } from "../../components/common/ComplexMetaBadges";
import { useLocale } from "../../lib/i18n";

export interface ComplexListItemProps {
  complex: RegionMapComplexItem;
  isSelected: boolean;
  /** 마커 탭 등 외부 연동으로 잠깐 강조할 때 */
  isHighlighted?: boolean;
  onFocus: (complex: RegionMapComplexItem) => void;
  onSelectComplex: (complexName: string, lawdCode?: string) => void;
  onNavigateToRules?: (initData: { regionName: string; regionCode?: string; apartmentKeywords: string[] }) => void;
  onOpenAuction?: (complex: RegionMapComplexItem) => void;
}

/**
 * 컴팩트 2줄 아이템 + 선택 시 아코디언 확장.
 * 기본: 단지명·동·최근가 / 평균가·거래건수·최근거래일.
 * 선택: 메타 배지, 경매 상세, 액션 버튼(단지 분석·알림 등록) 표시.
 */
export function ComplexListItem({
  complex: c,
  isSelected,
  isHighlighted = false,
  onFocus,
  onSelectComplex,
  onNavigateToRules,
  onOpenAuction,
}: ComplexListItemProps) {
  const { t } = useLocale();
  const hasCoords = c.lat !== null && c.lng !== null;
  const discountPct =
    c.auctionCount != null && c.auctionCount > 0 && c.latestPriceEok && c.latestPriceEok > 0 && c.lowestAuctionPrice
      ? Math.round((1 - c.lowestAuctionPrice / c.latestPriceEok) * 100)
      : null;

  return (
    <div
      data-complex-id={c.id}
      onClick={() => onFocus(c)}
      className={`group px-2.5 py-2 rounded-xl border transition-all cursor-pointer ${
        isSelected
          ? "bg-primary/10 border-primary/40 dark:border-primary/60 shadow-sm"
          : "bg-slate-50/70 dark:bg-slate-800/40 border-slate-100 dark:border-slate-800/80 hover:bg-slate-100/80 dark:hover:bg-slate-800 hover:border-slate-200"
      } ${isHighlighted ? "ring-2 ring-amber-400 animate-pulse" : ""}`}
    >
      {/* 1줄: 단지명 · 동 · (경매 아이콘) · 최근가 */}
      <div className="flex items-center gap-1.5 min-w-0">
        <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate flex-1 min-w-0">
          {c.name}
        </span>
        {c.dongName && (
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-700/70 text-slate-600 dark:text-slate-300 shrink-0">
            {c.dongName}
          </span>
        )}
        {c.auctionCount != null && c.auctionCount > 0 && (
          <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-rose-600 dark:text-rose-400 shrink-0">
            <Gavel size={10} />
            {discountPct != null && discountPct > 0 ? `-${discountPct}%` : c.auctionCount}
          </span>
        )}
        {!hasCoords && (
          <span className="text-[9px] px-1 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 shrink-0 font-medium">
            좌표미등록
          </span>
        )}
        <strong className="text-xs text-primary font-black tabular-nums shrink-0">
          {c.latestPriceEok !== null ? `${c.latestPriceEok}억` : "-"}
        </strong>
      </div>

      {/* 2줄: 평균가 · 거래건수 · 최근 거래일 */}
      <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
        {c.avgPriceEok !== null && (
          <span className="shrink-0">
            {t.avgDealPrice || "평균"} {c.avgPriceEok}억
          </span>
        )}
        <span className="shrink-0">{c.txCount}건</span>
        {c.latestDealDate && <span className="truncate">{c.latestDealDate}</span>}
        {c.totalHouseholds != null && (
          <span className="shrink-0">{c.totalHouseholds.toLocaleString()}세대</span>
        )}
      </div>

      {/* 선택 시 확장: 메타 배지 + 경매 상세 + 액션 */}
      <div
        className={`grid transition-[grid-template-rows] duration-200 ease-out ${
          isSelected ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="overflow-hidden min-h-0">
          <ComplexMetaBadges
            totalHouseholds={c.totalHouseholds}
            totalParking={c.totalParking}
            parkingPerHousehold={c.parkingPerHousehold}
            useApprovalDate={c.useApprovalDate}
            size="sm"
            className="mt-1.5"
          />
          {c.auctionCount != null && c.auctionCount > 0 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenAuction?.(c);
              }}
              className="mt-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300 text-[10px] font-bold border border-rose-200 dark:border-rose-900 hover:bg-rose-200 dark:hover:bg-rose-900/80 transition-colors max-w-full shadow-xs active:scale-95 cursor-pointer"
              title={t.viewAuctionDetail}
            >
              <Gavel size={10} className="shrink-0" />
              <span className="truncate">
                {t.auctionCount.replace("{count}", String(c.auctionCount))}
                {c.lowestAuctionPrice ? ` · ${t.auctionMinPrice} ${c.lowestAuctionPrice.toFixed(2)}${t.eokUnit}` : ""}
                {discountPct != null && discountPct > 0 ? ` (-${discountPct}%)` : ""}
                {c.nextSaleDate ? ` · ${c.nextSaleDate.slice(5)}` : ""}
              </span>
            </button>
          )}
          <div className="flex items-center gap-1.5 mt-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectComplex(c.name, c.lawdCode);
              }}
              className="flex-1 flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary/90 shadow-sm transition-all active:scale-95 whitespace-nowrap"
              title={t.viewComplexAnalysisBtn || "단지 분석 바로가기"}
            >
              <span>단지 분석</span>
              <ArrowRight size={12} />
            </button>
            {onNavigateToRules && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onNavigateToRules({
                    regionName: c.regionName,
                    regionCode: c.lawdCode,
                    apartmentKeywords: [c.name],
                  });
                }}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:text-primary transition-colors whitespace-nowrap"
              >
                <Bell size={11} />
                <span>알림 등록</span>
              </button>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onFocus(c);
              }}
              className="flex md:hidden items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 shadow-xs transition-all active:scale-95 whitespace-nowrap"
              title={t.viewOnMap || "지도 보기"}
            >
              <MapIcon size={11} className="text-primary" />
              <span>{t.viewOnMap || "지도 보기"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ComplexListItem;
