import React, { useEffect, useRef } from "react";
import { Loader2, ChevronDown } from "lucide-react";
import { classNames } from "../../lib/format";
import { useLocale } from "../../lib/i18n";

export interface ScrollSentinelProps {
  hasMore: boolean;
  loading?: boolean;
  onLoadMore: () => void;
  /** 내부 스크롤 컨테이너 ref (생략 시 뷰포트 기준) */
  rootRef?: React.RefObject<HTMLElement | null>;
  loadedCount?: number;
  totalCount?: number;
  className?: string;
}

/**
 * IntersectionObserver 기반 공통 Scroll-loading 센티넬.
 * - rootMargin: "200px" 선제 로드
 * - 키보드/수동 접근성을 위한 폴백 "더 보기" 버튼 및 완료 안내 내장
 */
export function ScrollSentinel({
  hasMore,
  loading = false,
  onLoadMore,
  rootRef,
  loadedCount,
  totalCount,
  className,
}: ScrollSentinelProps) {
  const { t } = useLocale();
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!hasMore || loading) return;
    const el = sentinelRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          onLoadMore();
        }
      },
      {
        root: rootRef?.current ?? null,
        rootMargin: "200px",
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, loading, onLoadMore, rootRef]);

  if (!hasMore && (totalCount === undefined || totalCount === 0)) {
    return null;
  }

  const countText =
    loadedCount !== undefined && totalCount !== undefined
      ? t.showingCount
          .replace("{loaded}", loadedCount.toLocaleString("ko-KR"))
          .replace("{total}", totalCount.toLocaleString("ko-KR"))
      : null;

  return (
    <div
      ref={sentinelRef}
      className={classNames(
        "flex flex-col items-center justify-center gap-1.5 py-3 px-4 text-center",
        className
      )}
    >
      {hasMore ? (
        <button
          type="button"
          onClick={onLoadMore}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[36px] rounded-full border border-normal bg-elevated hover:bg-alternative text-xs font-semibold text-strong transition-colors disabled:opacity-50"
        >
          {loading ? (
            <Loader2 size={13} className="animate-spin text-primary" />
          ) : (
            <ChevronDown size={13} className="text-neutral" />
          )}
          <span>{t.loadMore}</span>
          {countText && <span className="text-assistive tabular-nums">({countText})</span>}
        </button>
      ) : (
        <p className="text-xs text-assistive tabular-nums">
          {t.allLoaded}
          {totalCount !== undefined && ` (${totalCount.toLocaleString("ko-KR")})`}
        </p>
      )}
    </div>
  );
}
