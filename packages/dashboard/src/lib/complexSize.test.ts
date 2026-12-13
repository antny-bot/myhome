import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { deriveAvailableSizes, formatSizeLabel } from "./complexSize.js";

const fullBreakdown = [
  { area: "59.98", supplyAreaPyeong: 24, supplyAreaM2: 79.3 },
  { area: "84.98", supplyAreaPyeong: 34, supplyAreaM2: 112.4 },
  { area: "84.12", supplyAreaPyeong: 33, supplyAreaM2: 109.1 },
  { area: "114.5", supplyAreaPyeong: 45, supplyAreaM2: 148.8 },
];

describe("deriveAvailableSizes", () => {
  it("전용면적 정수부가 같은 평형은 탭 하나로 합치고 정렬한다", () => {
    assert.deepEqual(deriveAvailableSizes(fullBreakdown), ["59.98", "84.12", "114.5"]);
  });

  it("빈 입력은 빈 목록을 반환한다", () => {
    assert.deepEqual(deriveAvailableSizes(undefined), []);
    assert.deepEqual(deriveAvailableSizes([]), []);
  });
});

describe("formatSizeLabel", () => {
  it("전체 스냅샷 기준 분양 평수는 선택 상태와 무관하게 고정된다", () => {
    // 선택 평형으로 필터링된 응답에는 다른 평형 실측값이 없어
    // 추정값으로 바뀌는 것이 기존 버그였다. 스냅샷을 쓰면 고정된다.
    assert.equal(formatSizeLabel("84.98", "pyeong", "supply", fullBreakdown), "34평");
    assert.equal(formatSizeLabel("84.98", "pyeong", "supply", fullBreakdown), "34평");
    assert.equal(formatSizeLabel("59.98", "pyeong", "supply", fullBreakdown), "24평");
  });

  it("실측값이 없으면 전용률 추정으로 폴백한다", () => {
    // 84 / 0.78 / 3.305785 = 32.58 -> 33평
    assert.equal(formatSizeLabel("84", "pyeong", "supply", []), "33평");
    assert.equal(formatSizeLabel("84", "m2", "supply", null), "108㎡");
  });

  it("전용 기준은 전용면적을 그대로 환산한다", () => {
    assert.equal(formatSizeLabel("84.98", "pyeong", "dedicated", fullBreakdown), "26평");
    assert.equal(formatSizeLabel("84.98", "m2", "dedicated", fullBreakdown), "85㎡");
  });
});
