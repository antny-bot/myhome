import React from "react";
import { ChevronDown, Play, SlidersHorizontal } from "lucide-react";
import { useLocale } from "../../../lib/i18n.js";
import type { FilterPanelState } from "./useFilterPanelState.js";

interface ComplexFilterSectionProps {
  state: FilterPanelState;
  onFilterChange: (filter: any, regionName: string) => void;
  rawFilter: any;
  activeOptionCount: number;
  onOpenOptionsModal: () => void;
}

export function ComplexFilterSection({
  state,
  onFilterChange,
  rawFilter,
  activeOptionCount,
  onOpenOptionsModal,
}: ComplexFilterSectionProps) {
  const { t } = useLocale();

  const handleSelectSuggestion = (item: { name: string; lawdCode: string; regionName: string }) => {
    state.setComplexName(item.name);
    state.setRegionText(item.regionName);
    state.setShowSuggestions(false);
    state.setActiveIndex(-1);

    onFilterChange(
      {
        ...rawFilter,
        lawdCode: item.lawdCode,
        complexName: item.name,
      },
      item.regionName
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!state.showSuggestions || state.suggestions.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      state.setActiveIndex((prev) => (prev < state.suggestions.length - 1 ? prev + 1 : prev));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      state.setActiveIndex((prev) => (prev > 0 ? prev - 1 : -1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (state.activeIndex >= 0 && state.activeIndex < state.suggestions.length) {
        handleSelectSuggestion(state.suggestions[state.activeIndex]);
      }
    } else if (e.key === "Escape") {
      state.setShowSuggestions(false);
      state.setActiveIndex(-1);
    }
  };

  return (
    <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2">
      {/* 1. 지역 선택 + 단지명 자동완성 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 flex-[1_1_260px] min-w-0">
        <div className="relative min-w-0" ref={state.analysisRegionDropdownRef}>
          <button
            type="button"
            onClick={() => state.setShowAnalysisRegionDropdown(!state.showAnalysisRegionDropdown)}
            className={`w-full h-9 bg-normal border border-normal rounded-lg px-3 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-primary text-left flex items-center justify-between ${
              state.regionText ? "text-strong" : "text-assistive"
            }`}
          >
            <span className="truncate">{state.regionText || "지역 선택 (선택 없음)"}</span>
            <ChevronDown size={14} className="text-neutral shrink-0 ml-1" />
          </button>

          {state.showAnalysisRegionDropdown && (
            <div className="absolute z-40 left-0 top-full mt-1 w-full min-w-[240px] max-w-[320px] rounded-xl border border-normal bg-elevated shadow-xl p-2.5 text-xs space-y-2">
              <input
                type="text"
                value={state.analysisSearchQuery}
                onChange={(e) => state.setAnalysisSearchQuery(e.target.value)}
                placeholder="지역명 검색..."
                className="w-full bg-normal border border-normal rounded-md px-2 py-1.5 text-xs text-strong focus:outline-none focus:ring-1 focus:ring-primary"
              />

              <div className="max-h-48 overflow-y-auto space-y-1 scrollbar-thin">
                {state.dbRegions
                  .filter((reg) =>
                    reg.displayName
                      .toLowerCase()
                      .includes(state.analysisSearchQuery.toLowerCase())
                  )
                  .map((reg) => {
                    const isSelected = rawFilter.lawdCode === reg.lawdCode;
                    return (
                      <div
                        key={reg.lawdCode}
                        onClick={() => {
                          state.setRegionText(reg.displayName);
                          onFilterChange(
                            {
                              ...rawFilter,
                              lawdCode: reg.lawdCode,
                              regionName: reg.displayName,
                            },
                            reg.displayName
                          );
                          state.setShowAnalysisRegionDropdown(false);
                          state.setAnalysisSearchQuery("");
                        }}
                        className={`py-1.5 px-2 rounded hover:bg-alternative transition-colors cursor-pointer text-strong truncate flex items-center justify-between ${
                          isSelected ? "bg-primary-light text-primary font-bold" : ""
                        }`}
                      >
                        <span>{reg.displayName}</span>
                        {isSelected && <span className="text-[11px] text-primary">✓</span>}
                      </div>
                    );
                  })}
                {state.dbRegions.filter((reg) =>
                  reg.displayName
                    .toLowerCase()
                    .includes(state.analysisSearchQuery.toLowerCase())
                ).length === 0 && (
                  <div className="text-center py-4 text-assistive">검색 결과가 없습니다.</div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="relative min-w-0">
          <input
            ref={state.complexInputRef}
            type="text"
            value={state.complexName}
            onChange={(e) => {
              state.setComplexName(e.target.value);
              if (rawFilter.lawdCode) {
                state.setShowSuggestions(true);
              }
            }}
            onKeyDown={handleKeyDown}
            onFocus={() => {
              if (rawFilter.lawdCode || state.suggestions.length > 0) {
                state.setShowSuggestions(true);
              }
            }}
            onBlur={() =>
              setTimeout(() => {
                state.setShowSuggestions(false);
                state.setActiveIndex(-1);
              }, 150)
            }
            placeholder={
              rawFilter.lawdCode ? t.complexPlaceholderWithCode : t.complexPlaceholderNoCode
            }
            className="h-9 w-full bg-normal border border-normal rounded-lg px-3 text-xs font-semibold text-strong placeholder-assistive focus:outline-none focus:ring-1 focus:ring-primary"
            autoComplete="off"
          />

          {state.showSuggestions && state.suggestions.length > 0 && (
            <ul className="absolute z-40 left-0 right-0 top-full mt-1 max-h-60 overflow-auto rounded-xl border border-normal bg-elevated py-1 shadow-xl">
              {state.suggestions.map((item, index) => (
                <li key={`${item.name}-${item.lawdCode}`}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => handleSelectSuggestion(item)}
                    className={`w-full text-left px-3 py-1.5 text-xs text-strong transition-colors ${
                      index === state.activeIndex
                        ? "bg-primary text-white font-semibold"
                        : "hover:bg-alternative"
                    }`}
                  >
                    <span>{item.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* 2. 기간 퀵선택 */}
      <div className="flex items-center gap-1 shrink-0">
        {[
          { years: 1, label: t.period1Year },
          { years: 2, label: t.period2Year },
          { years: 3, label: t.period3Year },
        ].map(({ years, label }) => (
          <button
            key={years}
            type="button"
            onClick={() => state.handlePeriodBadgeClick(years)}
            className={`h-9 px-2.5 flex-1 sm:flex-initial flex items-center justify-center rounded-lg text-xs font-semibold border whitespace-nowrap transition-colors cursor-pointer ${
              state.period === `${years}y`
                ? "bg-primary text-white border-primary"
                : "bg-normal text-neutral border-normal hover:border-primary/50 hover:text-strong"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 3. 상세 조건 + 조회 버튼 */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onOpenOptionsModal}
          className={`h-9 flex items-center justify-center gap-1.5 px-3 rounded-lg text-xs font-semibold border whitespace-nowrap transition-colors cursor-pointer ${
            activeOptionCount > 0
              ? "bg-primary-light border-primary/30 text-primary"
              : "bg-normal border-normal text-strong hover:bg-alternative"
          }`}
        >
          <SlidersHorizontal size={13} />
          <span>{t.detailOptionsBtn}</span>
          {activeOptionCount > 0 && (
            <span className="px-1.5 py-0.2 rounded-full bg-primary text-white text-[10px] font-black tabular-nums">
              {activeOptionCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={state.handleApply}
          className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 h-9 px-4 bg-primary hover:opacity-90 text-white text-xs font-bold rounded-lg shadow-sm shadow-primary/20 transition-opacity whitespace-nowrap cursor-pointer"
        >
          <Play size={12} />
          <span>{t.buttonApply}</span>
        </button>
      </div>
    </div>
  );
}
