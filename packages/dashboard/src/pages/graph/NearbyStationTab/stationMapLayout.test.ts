import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  stationLayoutMode,
  shouldAutoCloseStationList,
  shouldRecreateStationMap,
  STATION_LIST_PANEL_WIDTH,
  STATION_DETAIL_PANEL_WIDTH,
  STATION_BOTH_PANELS_MIN_WIDTH,
} from "./stationMapLayout.js";

describe("역세권 결과 레이아웃", () => {
  it("모바일은 바텀시트, 태블릿·데스크톱은 지도 전폭 + 오버레이 패널", () => {
    assert.equal(stationLayoutMode(390), "sheet");
    assert.equal(stationLayoutMode(719), "sheet");
    assert.equal(stationLayoutMode(720), "overlay");
    assert.equal(stationLayoutMode(1280), "overlay");
  });
  it("목록·상세 패널 폭은 단지 지도와 같은 320px", () => {
    assert.equal(STATION_LIST_PANEL_WIDTH, 320);
    assert.equal(STATION_DETAIL_PANEL_WIDTH, 320);
  });
  it("좁은 태블릿에서 상세를 열면 목록을 자동으로 접어 겹침을 막는다", () => {
    assert.equal(shouldAutoCloseStationList(768, true), true);
    assert.equal(shouldAutoCloseStationList(1023, true), true);
    assert.equal(shouldAutoCloseStationList(STATION_BOTH_PANELS_MIN_WIDTH, true), false);
    assert.equal(shouldAutoCloseStationList(1440, true), false);
    assert.equal(shouldAutoCloseStationList(768, false), false);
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
