import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { NEARBY_BENTO_SPANS, shouldRecreateStationMap } from "./stationMapLayout.js";

describe("역세권 결과 레이아웃", () => {
  it("태블릿 6열·데스크톱 12열 모두 한 행을 채우고 전폭 적층이 없다", () => {
    assert.equal(NEARBY_BENTO_SPANS.list.md + NEARBY_BENTO_SPANS.map.md, 6);
    assert.equal(NEARBY_BENTO_SPANS.list.lg + NEARBY_BENTO_SPANS.map.lg, 12);
    assert.ok(NEARBY_BENTO_SPANS.list.md < 6 && NEARBY_BENTO_SPANS.map.md < 6);
  });
});

describe("역세권 지도 객체 재사용 판정", () => {
  it("지도가 없으면 새로 만든다", () => {
    assert.equal(shouldRecreateStationMap(null, {}), true);
    assert.equal(shouldRecreateStationMap(undefined, {}), true);
  });
  it("컨테이너가 바뀌었으면(언마운트 후 재검색) 새로 만든다", () => {
    const oldContainer = {};
    const newContainer = {};
    const map = { getNode: () => oldContainer };
    assert.equal(shouldRecreateStationMap(map, newContainer), true);
    assert.equal(shouldRecreateStationMap(map, oldContainer), false);
  });
  it("getNode가 없으면 기존 지도를 재사용한다", () => {
    assert.equal(shouldRecreateStationMap({}, {}), false);
  });
});
