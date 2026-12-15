import { useState, useEffect, useMemo } from "react";
import { ChevronDown, ChevronUp, RotateCcw, Save, X } from "lucide-react";
import { useBreakpoint } from "../../../useBreakpoint.js";
import { useLocale } from "../../../lib/i18n.js";
import { ResponsiveModal } from "../../../components/ui/ResponsiveModal.js";
import { Button } from "../../../components/ui/Button.js";
import { SegmentedControl } from "../../../components/ui/SegmentedControl.js";
import { ComplexMetaFilterBar } from "../../../components/common/ComplexMetaFilterBar.js";
import type { FilterPanelProps } from "./types.js";
import { useFilterPanelState } from "./useFilterPanelState.js";
import { OverviewFilterSection } from "./OverviewFilterSection.js";
import { ComplexFilterSection } from "./ComplexFilterSection.js";
import { PresetModal } from "./PresetModal.js";

export function FilterPanel({
  filter,
  regionName,
  onFilterChange,
  onApply,
  hideComplexSearch = false,
  areaType,
  onAreaTypeChange,
  areaUnit,
  onAreaUnitChange,
}: FilterPanelProps) {
  const { isMobile, windowWidth } = useBreakpoint();
  const isNarrowLayout = windowWidth < 1024;
  const { t, locale } = useLocale();
  const isEn = locale === "en";
  const [expanded, setExpanded] = useState(!isNarrowLayout);
  const [optionsModalOpen, setOptionsModalOpen] = useState(false);

  useEffect(() => {
    setExpanded(!isNarrowLayout);
  }, [isNarrowLayout]);

  const state = useFilterPanelState({
    filter,
    regionName,
    onFilterChange,
    onApply,
    hideComplexSearch,
  });

  const activeChips = useMemo(() => {
    const chips: { key: string; label: string; onClear: () => void }[] = [];
    if (!hideComplexSearch && (state.minArea || state.maxArea)) {
      chips.push({
        key: "areaRange",
        label: `${state.minArea || "0"}~${state.maxArea || "∞"}㎡`,
        onClear: () => {
          state.handleAreaChange("", "min");
          state.handleAreaChange("", "max");
        },
      });
    }
    if (state.metaFilter.minHouseholds) {
      chips.push({
        key: "minHouseholds",
        label: isEn
          ? `${state.metaFilter.minHouseholds.toLocaleString()}+ units`
          : `${state.metaFilter.minHouseholds.toLocaleString()}세대+`,
        onClear: () => state.setMetaFilter({ ...state.metaFilter, minHouseholds: undefined }),
      });
    }
    if (state.metaFilter.minParkingPerHousehold) {
      chips.push({
        key: "minParking",
        label: isEn
          ? `Parking ${state.metaFilter.minParkingPerHousehold}+`
          : `주차 ${state.metaFilter.minParkingPerHousehold}대+`,
        onClear: () => state.setMetaFilter({ ...state.metaFilter, minParkingPerHousehold: undefined }),
      });
    }
    if (state.metaFilter.minBuildYear) {
      const years = new Date().getFullYear() - state.metaFilter.minBuildYear + 1;
      chips.push({
        key: "minBuildYear",
        label: isEn ? `≤${years} yrs` : `${years}년 이내`,
        onClear: () => state.setMetaFilter({ ...state.metaFilter, minBuildYear: undefined }),
      });
    }
    if (state.metaFilter.maxBuildYear) {
      const years = new Date().getFullYear() - state.metaFilter.maxBuildYear;
      chips.push({
        key: "maxBuildYear",
        label: isEn ? `${years}+ yrs` : `${years}년+`,
        onClear: () => state.setMetaFilter({ ...state.metaFilter, maxBuildYear: undefined }),
      });
    }
    return chips;
  }, [hideComplexSearch, state, isEn]);

  const getFilterSummaryText = () => {
    const parts: string[] = [];
    if (hideComplexSearch) {
      if (state.selectedRegions.length > 0) {
        parts.push(
          state.selectedRegions.length === 1
            ? state.selectedRegions[0].regionName
            : `${state.selectedRegions[0].regionName} 외 ${state.selectedRegions.length - 1}곳`
        );
      }
    } else {
      if (state.regionText) parts.push(state.regionText);
      if (state.complexName) parts.push(state.complexName);
      if (state.minArea || state.maxArea) {
        parts.push(`${state.minArea || "0"}~${state.maxArea || "∞"}㎡`);
      }
    }

    if (state.startDate || state.endDate) {
      parts.push(`${state.startDate || "시작"}~${state.endDate || "최근"}`);
    }

    return parts.length > 0 ? parts.join(" · ") : "필터 미설정";
  };

  return (
    <div className="bg-elevated border border-normal rounded-2xl p-2.5 shadow-xs text-strong space-y-2.5">
      {/* 헤더 (모바일 접힘 시 요약 바) */}
      <div
        onClick={isMobile ? () => setExpanded((prev) => !prev) : undefined}
        className={`flex items-center justify-between gap-3 ${
          isMobile ? "cursor-pointer select-none" : ""
        }`}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <h2 className="text-xs md:text-sm font-bold text-strong whitespace-nowrap shrink-0">
            {hideComplexSearch ? t.filterTitleOverview : t.filterTitleAnalysis}
          </h2>
          {!expanded && isMobile ? (
            <span className="text-[11px] text-neutral flex-1 min-w-0 truncate">
              {getFilterSummaryText()}
            </span>
          ) : (
            <span className="hidden md:inline text-[11px] text-assistive font-normal truncate">
              {hideComplexSearch ? t.filterSubtitleOverview : t.filterSubtitleAnalysis}
            </span>
          )}
        </div>
        {isMobile && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setExpanded((prev) => !prev);
            }}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-primary bg-primary-light shrink-0"
            aria-label={expanded ? "접기" : "펼치기"}
          >
            <span>{expanded ? "접기" : "조건 변경"}</span>
            {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        )}
      </div>

      {/* 1줄 핵심 Primary Bar */}
      {(expanded || !isMobile) && (
        <div>
          {hideComplexSearch ? (
            <OverviewFilterSection
              state={state}
              activeOptionCount={activeChips.length}
              onOpenOptionsModal={() => setOptionsModalOpen(true)}
            />
          ) : (
            <ComplexFilterSection
              state={state}
              onFilterChange={onFilterChange}
              rawFilter={filter}
              activeOptionCount={activeChips.length}
              onOpenOptionsModal={() => setOptionsModalOpen(true)}
            />
          )}
        </div>
      )}

      {/* 활성 상세 조건 칩 */}
      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-normal/40">
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.onClear}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary-light text-primary border border-primary/20 text-[11px] font-semibold hover:opacity-80 transition-opacity cursor-pointer"
            >
              <span>{chip.label}</span>
              <X size={11} />
            </button>
          ))}
        </div>
      )}

      {/* 상세 조건 · 프리셋 · 단위 모달 */}
      <ResponsiveModal
        isOpen={optionsModalOpen}
        onClose={() => setOptionsModalOpen(false)}
        size="lg"
        title={t.detailOptionsModalTitle}
        description={t.detailOptionsModalDesc}
        footer={
          <div className="w-full flex items-center justify-between gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                state.handleReset();
              }}
            >
              <RotateCcw size={13} />
              <span>{t.buttonReset}</span>
            </Button>
            <Button
              size="sm"
              onClick={() => {
                state.handleApply();
                setOptionsModalOpen(false);
              }}
            >
              {t.buttonApply}
            </Button>
          </div>
        }
      >
        <div className="space-y-5 text-xs">
          {/* 1. 프리셋 관리 */}
          <div className="space-y-2 p-3.5 rounded-xl border border-normal bg-alternative/40">
            <label className="block text-[11px] font-bold text-strong">프리셋</label>
            <div className="flex items-center gap-2">
              <select
                value={state.selectedPresetId}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === "") {
                    state.handleReset();
                  } else if (state.handleSelectPreset(val)) {
                    // 프리셋 선택 즉시 조회가 시작되므로 모달을 닫아 결과를 보여준다.
                    setOptionsModalOpen(false);
                  }
                }}
                className={`h-9 flex-1 bg-normal border border-normal rounded-lg px-2.5 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-primary ${
                  state.selectedPresetId ? "text-strong" : "text-assistive"
                }`}
              >
                <option value="">
                  {hideComplexSearch ? t.presetSelectOverview : t.presetSelectAnalysis}
                </option>
                {state.presets.map((p) => (
                  <option key={p.id} value={p.id} className="text-strong font-semibold">
                    {p.name}
                  </option>
                ))}
              </select>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => state.setIsPresetModalOpen(true)}
                title={t.presetSaveBtn}
              >
                <Save size={13} />
                <span>{t.presetSaveBtn}</span>
              </Button>
              {state.selectedPresetId && (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={(e) => state.handleDeletePreset(state.selectedPresetId, e)}
                  title="프리셋 삭제"
                >
                  <X size={13} />
                </Button>
              )}
            </div>
          </div>

          {/* 2. 기간 직접 입력 */}
          <div className="space-y-2">
            <label className="block text-[11px] font-bold text-strong">{t.dateLabel}</label>
            <div className="flex items-center gap-2">
              <input
                type="month"
                value={state.startDate}
                onChange={(e) => {
                  state.setStartDate(e.target.value);
                  state.setPeriod("custom");
                }}
                className="h-9 flex-1 bg-normal border border-normal rounded-lg px-2.5 text-xs font-mono font-semibold text-strong focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <span className="text-assistive font-semibold">~</span>
              <input
                type="month"
                value={state.endDate}
                onChange={(e) => {
                  state.setEndDate(e.target.value);
                  state.setPeriod("custom");
                }}
                className="h-9 flex-1 bg-normal border border-normal rounded-lg px-2.5 text-xs font-mono font-semibold text-strong focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>

          {/* 3. 전용 면적 범위 (단지 분석 모드) */}
          {!hideComplexSearch && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold text-strong">{t.areaLabel}</label>
                <button
                  type="button"
                  onClick={() => state.setIsPyungUnit(!state.isPyungUnit)}
                  className="text-[11px] text-primary hover:underline font-bold cursor-pointer"
                >
                  {state.isPyungUnit ? t.areaViewM2 : t.areaViewPyung}
                </button>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  placeholder={
                    state.isPyungUnit ? t.areaMinPlaceholderPyung : t.areaMinPlaceholderM2
                  }
                  value={state.isPyungUnit ? state.toPyung(state.minArea) : state.minArea}
                  onChange={(e) => state.handleAreaChange(e.target.value, "min")}
                  className="h-9 flex-1 bg-normal border border-normal rounded-lg px-2.5 text-xs font-semibold text-strong focus:outline-none focus:ring-1 focus:ring-primary min-w-0"
                />
                <span className="text-assistive font-semibold">~</span>
                <input
                  type="number"
                  placeholder={
                    state.isPyungUnit ? t.areaMaxPlaceholderPyung : t.areaMaxPlaceholderM2
                  }
                  value={state.isPyungUnit ? state.toPyung(state.maxArea) : state.maxArea}
                  onChange={(e) => state.handleAreaChange(e.target.value, "max")}
                  className="h-9 flex-1 bg-normal border border-normal rounded-lg px-2.5 text-xs font-semibold text-strong focus:outline-none focus:ring-1 focus:ring-primary min-w-0"
                />
              </div>
            </div>
          )}

          {/* 4. 면적 기준 및 표시 단위 설정 */}
          {areaType && onAreaTypeChange && areaUnit && onAreaUnitChange && (
            <div className="space-y-2">
              <label className="block text-[11px] font-bold text-strong">
                {t.areaDisplaySettingsTitle}
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <SegmentedControl
                  value={areaType}
                  onChange={onAreaTypeChange}
                  options={[
                    { value: "supply", label: t.areaTypeSupply },
                    { value: "dedicated", label: t.areaTypeDedicated },
                  ]}
                />
                <SegmentedControl
                  value={areaUnit}
                  onChange={onAreaUnitChange}
                  options={[
                    { value: "pyeong", label: t.areaUnitPyeong },
                    { value: "m2", label: t.areaUnitM2 },
                  ]}
                />
              </div>
            </div>
          )}

          {/* 5. 건축물대장 메타 조건 */}
          <div className="pt-2 border-t border-normal/60">
            <ComplexMetaFilterBar filter={state.metaFilter} onChange={state.setMetaFilter} />
          </div>
        </div>
      </ResponsiveModal>

      {/* 프리셋 저장 모달 */}
      <PresetModal
        isOpen={state.isPresetModalOpen}
        onClose={() => {
          state.setIsPresetModalOpen(false);
          state.setPresetNameInput("");
          state.setPresetModalError("");
        }}
        presetName={state.presetNameInput}
        onPresetNameChange={state.setPresetNameInput}
        onSave={state.handleSavePreset}
        errorMessage={state.presetModalError}
      />
    </div>
  );
}

export default FilterPanel;
