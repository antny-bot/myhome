import React from "react";
import { classNames } from "../lib/format";

/**
 * Surface 규격 (Phase 2)
 * - Card: bg-elevated + border-normal + rounded-2xl + shadow-xs
 * - 기본 섹션/차트/KPI 카드가 모두 같은 표면을 쓰도록 통일한다.
 */
export function SectionCard({
  title,
  subtitle,
  right,
  children,
  className,
  compact = false
}: {
  title?: React.ReactNode;
  subtitle?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  /** 태블릿 대시보드처럼 정보 밀도가 필요한 화면용 축소 패딩 */
  compact?: boolean;
}) {
  return (
    <section
      className={classNames(
        "rounded-2xl border border-normal bg-elevated shadow-xs flex flex-col",
        className
      )}
    >
      {(title || right) && (
        <div
          className={classNames(
            "flex flex-col sm:flex-row sm:items-center justify-between border-b border-normal/50 gap-2.5",
            compact ? "px-4 py-3" : "px-4 py-3.5 sm:px-5"
          )}
        >
          <div className="min-w-0">
            {title && <h2 className="text-sm sm:text-base font-bold text-strong leading-tight">{title}</h2>}
            {subtitle && <p className="mt-1 text-xs text-neutral leading-normal">{subtitle}</p>}
          </div>
          {right && <div className="w-full sm:w-auto flex justify-start sm:justify-end shrink-0">{right}</div>}
        </div>
      )}
      <div className={classNames("flex-1 min-h-0", compact ? "p-3.5" : "p-4 sm:p-5")}>{children}</div>
    </section>
  );
}
