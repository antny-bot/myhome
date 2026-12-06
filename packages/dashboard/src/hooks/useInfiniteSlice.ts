import { useCallback, useEffect, useMemo, useState } from "react";

export interface UseInfiniteSliceOptions {
  /** 초기 노출 개수 (기본: 30) */
  initialCount?: number;
  /** 추가 로드 단위 개수 (기본: 30) */
  step?: number;
  /** 값이 변경되면 노출 개수를 initialCount로 리셋 */
  resetKey?: unknown;
}

export interface UseInfiniteSliceResult<T> {
  visibleItems: T[];
  hasMore: boolean;
  loadMore: () => void;
  totalCount: number;
  reset: () => void;
}

export function useInfiniteSlice<T>(
  items: readonly T[],
  options?: UseInfiniteSliceOptions
): UseInfiniteSliceResult<T> {
  const initialCount = options?.initialCount ?? 30;
  const step = options?.step ?? 30;
  const resetKey = options?.resetKey;

  const [visibleCount, setVisibleCount] = useState<number>(initialCount);

  useEffect(() => {
    setVisibleCount(initialCount);
  }, [initialCount, resetKey]);

  const totalCount = items.length;

  const visibleItems = useMemo(
    () => items.slice(0, visibleCount),
    [items, visibleCount]
  );

  const hasMore = visibleCount < totalCount;

  const loadMore = useCallback(() => {
    setVisibleCount((prev) => Math.min(totalCount, prev + step));
  }, [step, totalCount]);

  const reset = useCallback(() => {
    setVisibleCount(initialCount);
  }, [initialCount]);

  return {
    visibleItems,
    hasMore,
    loadMore,
    totalCount,
    reset,
  };
}
