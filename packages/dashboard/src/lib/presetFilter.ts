import type { GraphFilter } from "@myhome/shared";

export interface DbRegion {
  lawdCode: string;
  displayName: string;
}

export interface AnalysisPresetLike {
  regionName?: string | null;
  buildingName?: string | null;
  areaM2?: number | null;
  areaMaxM2?: number | null;
}

/**
 * 단지 프리셋은 지역명만 저장하므로, 선택 시점에 지역명으로 lawdCode를 다시 찾는다.
 * 찾지 못하면 undefined를 돌려줘 이름만으로 조회하게 한다.
 * 이전 화면의 lawdCode를 그대로 두면 다른 지역으로 조회돼 빈 결과가 나온다.
 */
export function resolveLawdCodeByRegionName(
  dbRegions: DbRegion[],
  regionName?: string | null
): string | undefined {
  const target = (regionName || "").trim();
  if (!target) return undefined;

  const exact = dbRegions.find((r) => r.displayName === target);
  if (exact) return exact.lawdCode;

  const partial = dbRegions.filter(
    (r) => r.displayName.includes(target) || target.includes(r.displayName)
  );
  return partial.length === 1 ? partial[0].lawdCode : undefined;
}

/**
 * 단지 프리셋 선택 시 적용할 필터를 만든다.
 * 기간·메타 조건은 현재 화면 값을 승계하고, 지역/단지/면적은 프리셋 값으로 교체한다.
 * 종합 현황용 lawdCodes는 단지 조회에 섞이지 않게 버린다(분석 실행 버튼과 같은 형태).
 */
export function buildAnalysisPresetFilter(
  currentFilter: GraphFilter,
  preset: AnalysisPresetLike,
  dbRegions: DbRegion[]
): GraphFilter {
  return {
    startDate: currentFilter.startDate,
    endDate: currentFilter.endDate,
    lawdCode: resolveLawdCodeByRegionName(dbRegions, preset.regionName),
    regionName: preset.regionName || undefined,
    complexName: preset.buildingName || undefined,
    minArea: preset.areaM2 || undefined,
    maxArea: preset.areaMaxM2 || undefined,
    minHouseholds: currentFilter.minHouseholds,
    minTotalParking: currentFilter.minTotalParking,
    minParkingPerHousehold: currentFilter.minParkingPerHousehold,
    minBuildYear: currentFilter.minBuildYear,
    maxBuildYear: currentFilter.maxBuildYear,
  };
}
