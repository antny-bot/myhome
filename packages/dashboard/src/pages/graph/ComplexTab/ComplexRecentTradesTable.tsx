import React, { useMemo } from "react";
import { Calendar } from "lucide-react";
import { SectionCard } from "../../../components/SectionCard.js";
import { ScrollSentinel } from "../../../components/common/ScrollSentinel.js";
import { useInfiniteSlice } from "../../../hooks/useInfiniteSlice.js";
import { useLocale } from "../../../lib/i18n.js";

interface ComplexRecentTradesTableProps {
  groupedTx: Array<{ dealDate: string; items: any[] }>;
  recentTxStats: {
    maxPrice: number;
    minPrice: number;
    avgPrice: number;
    totalCount: number;
  } | null;
  areaUnit: "pyeong" | "m2";
  areaType?: "supply" | "dedicated";
}

export function ComplexRecentTradesTable({
  groupedTx,
  recentTxStats,
  areaUnit,
  areaType = "supply",
}: ComplexRecentTradesTableProps) {
  const { t } = useLocale();

  const flatTx = useMemo(
    () => groupedTx.flatMap((group) => group.items),
    [groupedTx]
  );

  const { visibleItems, hasMore, loadMore, totalCount } = useInfiniteSlice(flatTx, {
    initialCount: 30,
    step: 30,
    resetKey: groupedTx,
  });

  if (flatTx.length === 0) return null;

  return (
    <SectionCard
      compact
      title={
        <span className="flex items-center gap-2">
          <Calendar size={18} className="text-primary" />
          <span className="tabular-nums">
            최근 실거래 내역 ({(recentTxStats?.totalCount || totalCount).toLocaleString("ko-KR")}건)
          </span>
        </span>
      }
    >
      <div className="overflow-x-auto scrollbar-thin">
        <table className="w-full min-w-[480px] sm:min-w-[560px] text-left text-xs">
          <thead>
            <tr className="border-b border-normal/50 text-neutral font-semibold">
              <th className="sticky left-0 z-10 bg-elevated py-1.5 px-2.5 whitespace-nowrap">계약일</th>
              <th className="py-1.5 px-2.5 whitespace-nowrap">
                {areaType === "supply" ? (t.areaLabel || "분양면적") : (t.exclusiveArea || "전용면적")}
              </th>
              <th className="py-1.5 px-2.5 whitespace-nowrap">층</th>
              <th className="py-1.5 px-2.5 whitespace-nowrap">거래금액</th>
              <th className="hidden sm:table-cell py-1.5 px-2.5 whitespace-nowrap">동</th>
              <th className="py-1.5 px-2.5 whitespace-nowrap">거래구분</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-normal/30 text-strong font-medium">
            {visibleItems.map((tx: any, idx: number) => {
              const targetArea = areaType === "supply"
                ? (tx.supplyAreaM2 || (tx.areaM2 ? Number((tx.areaM2 / 0.78).toFixed(1)) : 0))
                : (tx.areaM2 || 0);
              const pyeong = Math.round(targetArea / 3.305785);
              const isCancel = !!tx.cancelDate;
              const isDirect = tx.dealType === "직거래";

              return (
                <tr
                  key={`${tx.dealDate}-${idx}`}
                  className={`hover:bg-alternative/50 transition-colors ${
                    isCancel ? "opacity-40 line-through" : ""
                  }`}
                >
                  <td className="sticky left-0 z-10 bg-elevated py-1.5 px-2.5 whitespace-nowrap text-neutral font-mono text-[11px] tabular-nums">
                    {tx.dealDate}
                  </td>
                  <td className="py-1.5 px-2.5 whitespace-nowrap tabular-nums">
                    {areaUnit === "pyeong"
                      ? `${pyeong}평 (${Math.round(targetArea)}㎡)`
                      : `${Math.round(targetArea)}㎡`}
                  </td>
                  <td className="py-1.5 px-2.5 whitespace-nowrap tabular-nums">{tx.floor}층</td>
                  <td className="py-1.5 px-2.5 whitespace-nowrap font-mono font-bold text-primary tabular-nums">
                    {tx.priceEok}억
                  </td>
                  <td className="hidden sm:table-cell py-1.5 px-2.5 whitespace-nowrap text-neutral">
                    {tx.aptDong || "-"}
                  </td>
                  <td className="py-1.5 px-2.5 whitespace-nowrap">
                    {isCancel ? (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-warn-light text-warn border border-warn/20">
                        해제 ({tx.cancelDate})
                      </span>
                    ) : isDirect ? (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-warning-light text-warning border border-warning/20">
                        직거래
                      </span>
                    ) : (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-alternative text-neutral border border-normal">
                        중개
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ScrollSentinel
        hasMore={hasMore}
        onLoadMore={loadMore}
        loadedCount={visibleItems.length}
        totalCount={totalCount}
        className="border-t border-normal/40 mt-2"
      />
    </SectionCard>
  );
}
