import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DASHBOARD_BENTO_SPANS, DASHBOARD_MAP_HEIGHT_CLASS, dashboardLowerSpans, dashboardMapSpan } from "./dashboardLayout.js";

describe("대시보드 Bento span", () => {
  it("태블릿 6열에서 지도+스탯, 최근 체크+알림이 각각 한 행을 채운다", () => {
    const s = DASHBOARD_BENTO_SPANS;
    assert.equal(s.map.md + s.stats.md, 6);
    assert.equal(s.recentRuns.md + s.alertHistory.md, 6);
  });

  it("데스크톱 12열에서 두 행 모두 한 행을 채운다", () => {
    const s = DASHBOARD_BENTO_SPANS;
    assert.equal(s.map.lg + s.stats.lg, 12);
    assert.equal(s.recentRuns.lg + s.alertHistory.lg, 12);
  });

  it("지도 최소 높이가 태블릿 400px 이상으로 확보된다", () => {
    assert.match(DASHBOARD_MAP_HEIGHT_CLASS, /min-h-\[400px\]/);
    assert.match(DASHBOARD_MAP_HEIGHT_CLASS, /lg:min-h-\[500px\]/);
  });

  it("태블릿에서 전폭(md=6) 카드가 없어 세로 적층되지 않는다", () => {
    for (const span of Object.values(DASHBOARD_BENTO_SPANS)) {
      assert.ok(span.md < 6);
    }
  });

  it("지도가 스탯보다 넓다(태블릿 5:1, 데스크톱 9:3)", () => {
    const s = DASHBOARD_BENTO_SPANS;
    assert.equal(s.map.md, 5);
    assert.equal(s.stats.md, 1);
    assert.equal(s.map.lg, 9);
    assert.equal(s.stats.lg, 3);
  });

  it("스탯 패널을 접으면 지도가 전폭을 쓴다", () => {
    assert.deepEqual(dashboardMapSpan(true), { md: 5, lg: 9 });
    assert.deepEqual(dashboardMapSpan(false), { md: 6, lg: 12 });
  });

  it("아래 패널은 한쪽만 열리면 열린 쪽이 넓어지고 행 합은 유지된다", () => {
    for (const [recent, alert] of [[true, true], [true, false], [false, true], [false, false]] as const) {
      const spans = dashboardLowerSpans(recent, alert);
      assert.equal(spans.recentRuns.md + spans.alertHistory.md, 6);
      assert.equal(spans.recentRuns.lg + spans.alertHistory.lg, 12);
    }
    assert.ok(dashboardLowerSpans(true, false).recentRuns.lg > dashboardLowerSpans(true, false).alertHistory.lg);
    assert.ok(dashboardLowerSpans(false, true).alertHistory.lg > dashboardLowerSpans(false, true).recentRuns.lg);
  });
});
