import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildAnalysisPresetFilter,
  resolveLawdCodeByRegionName,
} from "./presetFilter.js";

const dbRegions = [
  { lawdCode: "11680", displayName: "서울특별시 강남구" },
  { lawdCode: "11710", displayName: "서울특별시 송파구" },
  { lawdCode: "41135", displayName: "경기도 성남시 분당구" },
];

describe("resolveLawdCodeByRegionName", () => {
  it("지역명이 정확히 일치하면 해당 lawdCode를 돌려준다", () => {
    assert.equal(resolveLawdCodeByRegionName(dbRegions, "서울특별시 송파구"), "11710");
  });

  it("부분 일치가 하나뿐이면 그 lawdCode를 돌려준다", () => {
    assert.equal(resolveLawdCodeByRegionName(dbRegions, "분당구"), "41135");
  });

  it("일치하는 지역이 없으면 undefined로 이름만 조회하게 한다", () => {
    assert.equal(resolveLawdCodeByRegionName(dbRegions, "부산광역시 해운대구"), undefined);
    assert.equal(resolveLawdCodeByRegionName(dbRegions, ""), undefined);
    assert.equal(resolveLawdCodeByRegionName(dbRegions, null), undefined);
  });
});

describe("buildAnalysisPresetFilter", () => {
  it("이전 지역의 lawdCode를 프리셋 지역 코드로 교체한다", () => {
    const current = {
      lawdCode: "11680",
      lawdCodes: ["11680"],
      complexName: "은마",
      startDate: "2025-12",
      endDate: "2026-12",
      minHouseholds: 500,
    };
    const next = buildAnalysisPresetFilter(
      current,
      { regionName: "서울특별시 송파구", buildingName: "잠실엘스", areaM2: 84, areaMaxM2: 85 },
      dbRegions
    );
    assert.equal(next.lawdCode, "11710");
    assert.equal(next.complexName, "잠실엘스");
    assert.equal(next.minArea, 84);
    assert.equal(next.maxArea, 85);
    assert.equal(next.lawdCodes, undefined);
    // 기간·메타 조건은 승계한다.
    assert.equal(next.startDate, "2025-12");
    assert.equal(next.endDate, "2026-12");
    assert.equal(next.minHouseholds, 500);
  });

  it("프리셋 지역을 못 찾으면 이전 lawdCode를 남기지 않는다", () => {
    const next = buildAnalysisPresetFilter(
      { lawdCode: "11680", complexName: "은마" },
      { regionName: "부산광역시 해운대구", buildingName: "해운대자이" },
      dbRegions
    );
    assert.equal(next.lawdCode, undefined);
    assert.equal(next.complexName, "해운대자이");
  });
});
