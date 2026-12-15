import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DASHBOARD_BENTO_SPANS, DASHBOARD_MAP_HEIGHT_CLASS } from "./dashboardLayout.js";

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
});
