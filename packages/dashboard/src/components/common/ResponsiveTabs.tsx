import React from "react";
import { LucideIcon } from "lucide-react";
import { classNames } from "../../lib/format";

export interface TabItem<T extends string = string> {
  id: T;
  label: string;
  icon?: LucideIcon;
  badge?: React.ReactNode;
}

interface ResponsiveTabsProps<T extends string = string> {
  tabs: TabItem<T>[];
  activeTab: T;
  onChange: (tabId: T) => void;
  /** underline: 1차 페이지 탭(기본) / segmented: 2차 서브 내비게이션 */
  variant?: "underline" | "segmented";
  className?: string;
  rightAction?: React.ReactNode;
}

/**
 * 모바일-데스크톱 2-mode 반응형 탭 스트립 (docs/05_DESIGN.md 규격 준수)
 * - variant="underline": 데스크톱(>= 768px) 밑줄 탭 / 모바일(< 768px) 가로 스크롤 알약 탭
 * - variant="segmented": 모든 뷰포트에서 서브 내비게이션용 세그먼트 컨트롤
 */
export function ResponsiveTabs<T extends string = string>({
  tabs,
  activeTab,
  onChange,
  variant = "underline",
  className,
  rightAction,
}: ResponsiveTabsProps<T>) {
  if (variant === "segmented") {
    return (
      <div
        className={classNames(
          "flex flex-col sm:flex-row sm:items-center justify-between gap-2",
          className
        )}
      >
        <div
          role="tablist"
          className="inline-flex max-w-full overflow-x-auto scrollbar-none items-center bg-alternative rounded-xl border border-normal/60 p-1 gap-1 select-none"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onChange(tab.id)}
                className={classNames(
                  "inline-flex shrink-0 whitespace-nowrap items-center justify-center gap-1.5 min-h-[36px] px-3 sm:px-3.5 text-xs sm:text-sm font-medium rounded-lg transition-all duration-150 cursor-pointer",
                  isActive
                    ? "bg-elevated text-strong shadow-xs font-semibold"
                    : "text-neutral hover:text-strong hover:bg-elevated/40"
                )}
              >
                {Icon && <Icon size={14} />}
                <span>{tab.label}</span>
                {tab.badge}
              </button>
            );
          })}
        </div>

        {rightAction && (
          <div className="flex items-center gap-2 shrink-0 justify-end w-full sm:w-auto">
            {rightAction}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={classNames(
        "flex flex-col sm:flex-row sm:items-center justify-between border-b border-normal gap-2 pb-px overflow-visible",
        className
      )}
    >
      {/* 1. Desktop / Tablet Underline Tabs (md+) */}
      <div
        className="hidden md:flex gap-1 overflow-x-auto scrollbar-none min-w-0 pr-4 snap-x"
        style={{
          maskImage: "linear-gradient(to right, black calc(100% - 16px), transparent 100%)",
          WebkitMaskImage: "linear-gradient(to right, black calc(100% - 16px), transparent 100%)",
        }}
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChange(tab.id)}
              className={classNames(
                "snap-start flex items-center gap-1.5 px-4 py-3 text-sm font-semibold border-b-2 -mb-px transition-colors whitespace-nowrap shrink-0",
                isActive
                  ? "border-primary text-primary font-bold"
                  : "border-transparent text-neutral hover:text-strong"
              )}
            >
              {Icon && <Icon size={15} />}
              <span>{tab.label}</span>
              {tab.badge}
            </button>
          );
        })}
      </div>

      {/* 2. Mobile Scrollable Pill Tabs (< md) */}
      <div
        className="flex md:hidden overflow-x-auto scrollbar-none gap-2 pb-1 pr-6 snap-x snap-mandatory flex-1 max-w-full"
        style={{
          maskImage: "linear-gradient(to right, black calc(100% - 20px), transparent 100%)",
          WebkitMaskImage: "linear-gradient(to right, black calc(100% - 20px), transparent 100%)",
        }}
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChange(tab.id)}
              className={classNames(
                "snap-start shrink-0 px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5",
                isActive
                  ? "bg-primary text-white shadow-sm shadow-primary/20"
                  : "bg-alternative text-neutral hover:text-strong"
              )}
            >
              {Icon && <Icon size={14} />}
              <span>{tab.label}</span>
              {tab.badge}
            </button>
          );
        })}
      </div>

      {/* Right Action slot */}
      {rightAction && (
        <div className="flex items-center gap-2 shrink-0 justify-end w-full sm:w-auto mt-2 sm:mt-0">
          {rightAction}
        </div>
      )}
    </div>
  );
}
