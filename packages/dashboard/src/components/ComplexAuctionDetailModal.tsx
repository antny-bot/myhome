import React from "react";
import { ExternalLink, Gavel, Calendar, Building2, Phone, AlertCircle, TrendingDown } from "lucide-react";
import type { AuctionWithMatch, RegionMapComplexItem } from "@myhome/shared";
import { useLocale } from "../lib/i18n.js";
import { stripHtmlBreaks } from "../lib/format.js";
import { ResponsiveModal } from "./ui/ResponsiveModal.js";
import { Button } from "./ui/Button.js";

const DEFAULT_COURT_AUCTION_URL =
  "https://www.courtauction.go.kr/pgj/index.on?w2xPath=/pgj/ui/pgj100/PGJ151F00.xml&pgjId=151F00";

export interface ComplexAuctionDetailModalProps {
  complex: RegionMapComplexItem | null;
  auctions?: AuctionWithMatch[];
  onClose: () => void;
  onSelectComplex?: (complexName: string, lawdCode?: string) => void;
}

export function ComplexAuctionDetailModal({
  complex,
  auctions = [],
  onClose,
  onSelectComplex,
}: ComplexAuctionDetailModalProps) {
  const { t, locale } = useLocale();

  const complexAuctions =
    complex && auctions.length > 0
      ? auctions
      : ((complex as any)?.auctions as AuctionWithMatch[] | undefined) || [];

  const formatPrice = (price?: number | null) => {
    if (!price || price <= 0) return "-";
    if (locale === "en") {
      return `${(price / 100000000).toFixed(2)} Eok`;
    }
    const eok = Math.floor(price / 100000000);
    const man = Math.floor((price % 100000000) / 10000);
    if (eok > 0 && man > 0) {
      return `${eok}억 ${man.toLocaleString()}만원`;
    }
    if (eok > 0) {
      return `${eok}억원`;
    }
    return `${man.toLocaleString()}만원`;
  };

  return (
    <ResponsiveModal
      isOpen={Boolean(complex)}
      onClose={onClose}
      size="lg"
      title={
        complex ? (
          <span className="inline-flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-warn-light text-warn flex items-center justify-center shrink-0">
              <Gavel size={15} />
            </span>
            <span className="truncate">
              {complex.name} {t.auctionStatus}
            </span>
          </span>
        ) : undefined
      }
      description={
        complex
          ? `${complex.regionName} ${complex.dongName || ""} · ${complexAuctions.length}${t.auctionCases}`
          : undefined
      }
      footer={
        <div className="w-full flex items-center justify-between gap-2">
          <p className="text-[11px] text-assistive leading-tight">{t.auctionOriginalNotice}</p>
          <Button variant="secondary" size="sm" onClick={onClose} className="shrink-0">
            {t.close || "Close"}
          </Button>
        </div>
      }
    >
      {complex && (
        <div className="space-y-3">
          {/* 단지 실거래 요약 바 */}
          <div className="bg-alternative/60 px-3.5 py-2.5 rounded-xl border border-normal/70 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-neutral">
                {t.latestDealPrice}:{" "}
                <strong className="text-strong tabular-nums">
                  {complex.latestPriceEok != null ? `${complex.latestPriceEok}${t.eokUnit}` : "-"}
                </strong>
              </span>
              {complex.avgPriceEok != null && (
                <span className="text-neutral">
                  {t.avgDealPrice}:{" "}
                  <strong className="text-strong tabular-nums">
                    {complex.avgPriceEok}
                    {t.eokUnit}
                  </strong>
                </span>
              )}
            </div>
            {onSelectComplex && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSelectComplex(complex.name, complex.lawdCode);
                }}
                className="text-xs font-bold text-primary hover:underline cursor-pointer"
              >
                {t.auctionViewComplexChart}
              </button>
            )}
          </div>

          {/* 경매 목록 */}
          {complexAuctions.length === 0 ? (
            <div className="py-10 text-center text-assistive flex flex-col items-center justify-center">
              <AlertCircle size={32} className="opacity-40 mb-2" />
              <p className="text-xs">{t.noAuctionsFound}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {complexAuctions.map((item, idx) => {
                const caseNumber =
                  stripHtmlBreaks(item.srnSaNo || item.caseNo || item.saNo) || t.auctionCaseNoUnknown;
                const itemNo = item.maemulSer || item.itemNo;
                const appraisalVal = item.appraisalAmt ?? item.appraisalPrice ?? null;
                const failedCnt = item.failedCount ?? item.bidCount ?? 0;
                const areaVal = item.areaM2 ?? (item.areaKey ? Number((item.areaKey / 100).toFixed(2)) : null);
                const rawAddrText =
                  item.addrFull ||
                  item.address ||
                  [item.addrSido, item.addrSigu, item.addrDong, item.addrLotno].filter(Boolean).join(" ") ||
                  complex.regionName;
                const addrText = stripHtmlBreaks(rawAddrText);
                const dongHoText = stripHtmlBreaks(item.dongHo);
                const courtText = stripHtmlBreaks(item.courtName) || t.auctionCourt;
                const deptText = stripHtmlBreaks(item.deptName);
                const remarksText = stripHtmlBreaks(item.salePlace || item.remarks);
                const telText = stripHtmlBreaks(item.courtTel || item.contact);
                const linkHref = item.linkUrl || DEFAULT_COURT_AUCTION_URL;

                const discountFromAppraisal =
                  appraisalVal && item.minPrice ? Math.round((1 - item.minPrice / appraisalVal) * 100) : null;

                const latestPriceEok = complex.latestPriceEok ?? item.latestPriceEok ?? null;
                const latestRealPriceWon = latestPriceEok != null ? latestPriceEok * 100000000 : null;
                const discountFromReal =
                  latestRealPriceWon && item.minPrice
                    ? Math.round((1 - item.minPrice / latestRealPriceWon) * 100)
                    : null;

                return (
                  <div
                    key={item.docid || idx}
                    className="bg-alternative/40 border border-normal rounded-xl p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs sm:text-sm font-black text-strong">
                          {caseNumber}
                        </span>
                        {itemNo && (
                          <span className="text-[11px] px-1.5 py-0.5 rounded bg-normal border border-normal text-neutral font-semibold">
                            {t.auctionItemNo.replace("{no}", String(itemNo))}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {failedCnt > 0 && (
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-warn-light text-warn font-bold">
                            {t.auctionFailedCount.replace("{count}", String(failedCnt))}
                          </span>
                        )}
                        {(item.status || item.statusCd) && (
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-normal border border-normal text-neutral font-medium">
                            {item.status || (item.statusCd === "01" ? t.auctionBadge : item.statusCd)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-neutral flex-wrap">
                      <Building2 size={13} className="text-assistive shrink-0" />
                      <span className="truncate max-w-full">
                        {addrText}
                        {dongHoText && !addrText.includes(dongHoText) ? ` ${dongHoText}` : ""}
                      </span>
                      {areaVal != null && (
                        <span className="text-[11px] px-1.5 py-0.5 rounded bg-primary-light text-primary shrink-0 font-medium tabular-nums">
                          {t.auctionExclusiveArea.replace("{area}", String(areaVal))}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 bg-normal p-2.5 rounded-lg border border-normal/70">
                      <div>
                        <div className="text-[11px] text-assistive">{t.appraisalPrice}</div>
                        <div className="text-xs sm:text-sm font-bold text-strong tabular-nums">
                          {formatPrice(appraisalVal)}
                        </div>
                      </div>
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] text-warn font-bold">{t.minBidPrice}</span>
                          {discountFromAppraisal != null && discountFromAppraisal > 0 && (
                            <span className="text-[11px] text-warn font-extrabold flex items-center tabular-nums">
                              <TrendingDown size={10} className="mr-0.5" />-{discountFromAppraisal}%
                            </span>
                          )}
                        </div>
                        <div className="text-xs sm:text-sm font-black text-warn tabular-nums">
                          {formatPrice(item.minPrice)}
                        </div>
                      </div>
                    </div>

                    {discountFromReal != null && latestPriceEok != null && (
                      <div className="text-[11px] flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-signal-light text-signal">
                        <span>{t.auctionCompareRealPrice.replace("{price}", String(latestPriceEok))}</span>
                        <strong className="font-extrabold tabular-nums">
                          {discountFromReal > 0
                            ? t.auctionDiscountCheaper.replace("{rate}", String(discountFromReal))
                            : t.auctionDiscountHigher.replace("{rate}", String(Math.abs(discountFromReal)))}
                        </strong>
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px] text-neutral pt-1">
                      <div className="flex items-center gap-1.5">
                        <Calendar size={12} className="text-assistive" />
                        <span>
                          {t.bidDate}: <strong className="text-strong tabular-nums">{item.saleDate || "-"}</strong>{" "}
                          {item.saleTime || ""}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span>{courtText}</span>
                        {deptText && <span>· {deptText}</span>}
                        {telText && (
                          <span className="flex items-center gap-0.5 tabular-nums">
                            <Phone size={10} />
                            {telText}
                          </span>
                        )}
                      </div>
                    </div>

                    {remarksText && (
                      <div className="text-[11px] text-neutral bg-alternative/70 p-2 rounded-lg">
                        {remarksText}
                      </div>
                    )}

                    <div className="pt-1 flex justify-end">
                      <a
                        href={linkHref}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-primary hover:underline font-semibold"
                      >
                        <span>{t.auctionOriginalLink}</span>
                        <ExternalLink size={12} />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </ResponsiveModal>
  );
}

export default ComplexAuctionDetailModal;
