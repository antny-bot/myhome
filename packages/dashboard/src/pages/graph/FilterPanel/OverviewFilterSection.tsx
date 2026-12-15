import { ChevronDown, Play, SlidersHorizontal } from "lucide-react";
import { useLocale } from "../../../lib/i18n.js";
import type { FilterPanelState } from "./useFilterPanelState.js";

interface OverviewFilterSectionProps {
  state: FilterPanelState;
  activeOptionCount: number;
  onOpenOptionsModal: () => void;
}

export function OverviewFilterSection({
  state,
  activeOptionCount,
  onOpenOptionsModal,
}: OverviewFilterSectionProps) {
  const { t } = useLocale();

  const getSelectedRegionsText = () => {
    if (state.selectedRegions.length === 0) return (t as Record<string, string>).allRegions || "전체 지역";
    if (state.selectedRegions.length === 1) return state.selectedRegions[0].regionName;
    return `${state.selectedRegions[0].regionName} 외 ${state.selectedRegions.length - 1}곳`;
  };

  const handleSelectAllRegions = () => {
    state.setSelectedRegions(
      state.dbRegions.slice(0, 10).map((r) => ({ lawdCode: r.lawdCode, regionName: r.displayName }))
    );
  };

  const handleClearAllRegions = () => {
    state.setSelectedRegions([]);
  };

  const handleToggleRegion = (code: string, name: string) => {
    const exists = state.selectedRegions.some((r) => r.lawdCode === code);
    if (exists) {
      state.setSelectedRegions(state.selectedRegions.filter((r) => r.lawdCode !== code));
    } else {
      if (state.selectedRegions.length >= 10) return;
      state.setSelectedRegions([...state.selectedRegions, { lawdCode: code, regionName: name }]);
    }
  };

  return (
    <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2">
      {/* 1. 다중 지역 선택 드롭다운 */}
      <div className="flex-[1_1_200px] min-w-0 relative" ref={state.regionDropdownRef}>
        <button
          type="button"
          onClick={() => state.setShowRegionDropdown(!state.showRegionDropdown)}
          className={`w-full h-9 bg-normal border border-normal rounded-lg px-3 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-primary text-left flex items-center justify-between ${
            state.selectedRegions.length > 0 ? "text-strong" : "text-assistive"
          }`}
        >
          <span className="truncate">{getSelectedRegionsText()}</span>
          <ChevronDown size={14} className="text-neutral shrink-0 ml-1" />
        </button>

        {state.showRegionDropdown && (
          <div className="absolute z-40 left-0 top-full mt-1 w-full min-w-[260px] max-w-[340px] rounded-xl border border-normal bg-elevated shadow-xl p-2.5 text-xs space-y-2">
            <input
              type="text"
              value={state.overviewSearchQuery}
              onChange={(e) => state.setOverviewSearchQuery(e.target.value)}
              placeholder="지역명 검색..."
              className="w-full bg-normal border border-normal rounded-md px-2 py-1.5 text-xs text-strong focus:outline-none focus:ring-1 focus:ring-primary"
            />

            <div className="flex items-center gap-2 border-b border-normal pb-2 mb-1 select-none">
              <button
                type="button"
                onClick={handleSelectAllRegions}
                className="text-[11px] font-bold text-primary hover:underline"
              >
                전체 선택
              </button>
              <span className="text-assistive">|</span>
              <button
                type="button"
                onClick={handleClearAllRegions}
                className="text-[11px] font-bold text-neutral hover:underline"
              >
                전체 해제
              </button>
              <span className="text-assistive ml-auto tabular-nums">
                ({state.selectedRegions.length}/10)
              </span>
            </div>

            <div className="max-h-48 overflow-y-auto space-y-1.5 scrollbar-thin">
              {state.dbRegions
                .filter((reg) =>
                  reg.displayName
                    .toLowerCase()
                    .includes(state.overviewSearchQuery.toLowerCase())
                )
                .map((reg) => {
                  const isChecked = state.selectedRegions.some(
                    (r) => r.lawdCode === reg.lawdCode
                  );
                  const isDisabled = !isChecked && state.selectedRegions.length >= 10;
                  return (
                    <label
                      key={reg.lawdCode}
                      className={`flex items-center gap-2 py-1 px-1.5 rounded hover:bg-alternative transition-colors cursor-pointer select-none ${
                        isDisabled ? "opacity-40 cursor-not-allowed" : ""
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        disabled={isDisabled}
                        onChange={() => handleToggleRegion(reg.lawdCode, reg.displayName)}
                        className="rounded border-normal text-primary focus:ring-primary w-3.5 h-3.5 cursor-pointer disabled:cursor-not-allowed"
                      />
                      <span className="text-strong truncate">{reg.displayName}</span>
                    </label>
                  );
                })}
              {state.dbRegions.filter((reg) =>
                reg.displayName
                  .toLowerCase()
                  .includes(state.overviewSearchQuery.toLowerCase())
              ).length === 0 && (
                <div className="text-center py-4 text-assistive">검색 결과가 없습니다.</div>
              )}
            </div>
          </div>
        )}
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

      {/* 3. 상세 조건 버튼 + 조회 버튼 */}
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
