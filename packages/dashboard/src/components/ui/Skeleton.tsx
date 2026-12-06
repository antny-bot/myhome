import React from "react";
import { classNames } from "../../lib/format";

export interface SkeletonProps {
  className?: string;
  style?: React.CSSProperties;
}

/**
 * 시맨틱 토큰 기반 Shimmer 스켈레톤 블록.
 */
export function Skeleton({ className, style }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      style={style}
      className={classNames("skeleton-shimmer rounded-md", className)}
    />
  );
}

export function StatCardSkeleton({
  count = 4,
  className,
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div
      className={classNames(
        "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4",
        className
      )}
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-2xl border border-normal bg-elevated p-3.5 sm:p-4 shadow-xs space-y-2.5"
        >
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-7 w-32" />
          <Skeleton className="h-3 w-20" />
        </div>
      ))}
    </div>
  );
}

export function ChartSkeleton({
  heightClassName = "h-[240px] sm:h-[280px] lg:h-[320px]",
  className,
}: {
  heightClassName?: string;
  className?: string;
}) {
  const barHeights = [38, 62, 48, 78, 56, 86, 68, 92, 74, 58, 82, 66];
  return (
    <div
      aria-hidden="true"
      className={classNames(
        "w-full flex flex-col justify-between p-4 rounded-xl bg-alternative/40",
        heightClassName,
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <Skeleton className="h-3.5 w-28" />
        <Skeleton className="h-3.5 w-16" />
      </div>
      <div className="flex-1 flex items-end gap-2 pt-6 pb-2">
        {barHeights.map((h, i) => (
          <Skeleton
            key={i}
            className="flex-1 rounded-t-md"
            style={{ height: `${h}%` }}
          />
        ))}
      </div>
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-normal/40">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-2.5 w-10" />
        ))}
      </div>
    </div>
  );
}

export function TableRowsSkeleton({
  columns = 5,
  rows = 6,
  className,
}: {
  columns?: number;
  rows?: number;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={classNames(
        "rounded-xl border border-normal bg-elevated overflow-hidden",
        className
      )}
    >
      <div className="bg-alternative border-b border-normal px-4 py-3 grid gap-3"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: columns }).map((_, c) => (
          <Skeleton key={c} className="h-3 w-3/4" />
        ))}
      </div>
      <div className="divide-y divide-normal/60">
        {Array.from({ length: rows }).map((_, r) => (
          <div
            key={r}
            className="px-4 py-3.5 grid gap-3 items-center"
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: columns }).map((_, c) => (
              <Skeleton
                key={c}
                className={classNames("h-3.5", c === 0 ? "w-4/5" : "w-2/3")}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function CardListSkeleton({
  count = 4,
  className,
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div aria-hidden="true" className={classNames("space-y-3", className)}>
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-2xl border border-normal bg-elevated p-4 shadow-xs space-y-3"
        >
          <div className="flex items-center justify-between gap-3">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-3 w-20" />
          </div>
          <div className="flex items-center justify-between pt-2 border-t border-normal/40">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-7 w-20 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function AppShellSkeleton() {
  return (
    <div className="min-h-screen bg-alternative flex flex-col md:flex-row">
      {/* Desktop Sidebar Skeleton */}
      <aside className="hidden md:flex w-56 shrink-0 border-r border-normal bg-elevated p-4 flex-col gap-4">
        <div className="flex items-center gap-2.5 px-1">
          <Skeleton className="h-8 w-8 rounded-lg" />
          <Skeleton className="h-5 w-24" />
        </div>
        <div className="space-y-2 pt-2">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-9 w-full rounded-lg" />
          ))}
        </div>
        <div className="mt-auto pt-4 border-t border-normal/50">
          <Skeleton className="h-10 w-full rounded-xl" />
        </div>
      </aside>

      {/* Mobile Header Skeleton */}
      <header className="md:hidden h-14 border-b border-normal bg-elevated px-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Skeleton className="h-7 w-7 rounded-lg" />
          <Skeleton className="h-4 w-24" />
        </div>
        <Skeleton className="h-8 w-8 rounded-full" />
      </header>

      {/* Main Content Skeleton */}
      <main className="flex-1 p-4 sm:p-6 max-w-screen-xl mx-auto w-full space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-3.5 w-64" />
          </div>
          <Skeleton className="h-9 w-28 rounded-lg" />
        </div>
        <StatCardSkeleton count={4} />
        <div className="rounded-2xl border border-normal bg-elevated p-4">
          <ChartSkeleton />
        </div>
        <CardListSkeleton count={3} />
      </main>
    </div>
  );
}
