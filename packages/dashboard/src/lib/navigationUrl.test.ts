import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseAnalyticsUrlParams, resolveNavigateUrl } from "./navigationUrl.js";

describe("resolveNavigateUrl", () => {
  it("지도에서 지역 파라미터를 넣고 분석으로 이동하면 URL을 덮어쓰지 않는다", () => {
    const search = "?view=analytics&lawdCode=11680&regionName=%EA%B0%95%EB%82%A8%EA%B5%AC";
    assert.equal(resolveNavigateUrl(search, "analytics"), null);
  });

  it("다른 뷰로 이동하면 깨끗한 뷰 URL을 만든다", () => {
    assert.equal(resolveNavigateUrl("?view=dashboard", "analytics"), "?view=analytics");
    assert.equal(resolveNavigateUrl("?view=analytics&lawdCode=11680", "dashboard"), "?view=dashboard");
  });

  it("지도 뷰는 루트 경로를 쓴다", () => {
    assert.equal(resolveNavigateUrl("?view=analytics", "map"), "/");
    assert.equal(resolveNavigateUrl("", "map"), "/");
  });
});

describe("parseAnalyticsUrlParams", () => {
  it("지역·기간·탭 파라미터를 읽는다", () => {
    const parsed = parseAnalyticsUrlParams(
      "?view=analytics&lawdCode=11680&regionName=강남구&startDate=2025-12&endDate=2026-12&tab=overview"
    );
    assert.deepEqual(parsed, {
      lawdCode: "11680",
      regionName: "강남구",
      startDate: "2025-12",
      endDate: "2026-12",
      complexName: undefined,
      tab: "overview",
    });
  });

  it("잘못된 탭 값은 무시한다", () => {
    assert.equal(parseAnalyticsUrlParams("?tab=unknown").tab, undefined);
    assert.equal(parseAnalyticsUrlParams("").lawdCode, undefined);
  });
});
