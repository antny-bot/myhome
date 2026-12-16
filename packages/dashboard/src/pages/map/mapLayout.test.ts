import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  mapLayoutMode,
  clampListWidth,
  snapListWidth,
  sheetHeightPx,
  snapSheet,
  isWithinBounds,
  boundsEqual,
  detailPanelWidth,
} from "./mapLayout.js";

describe("단지 지도 레이아웃 모드", () => {
  it("본문 폭 720 미만은 바텀시트, 720~900은 오버레이, 이상은 스플릿", () => {
    assert.equal(mapLayoutMode(390), "sheet");
    assert.equal(mapLayoutMode(719), "sheet");
    assert.equal(mapLayoutMode(720), "overlay");
    assert.equal(mapLayoutMode(899), "overlay");
    assert.equal(mapLayoutMode(900), "split");
    assert.equal(mapLayoutMode(1280), "split");
  });
});

describe("목록 패널 스플리터 스냅", () => {
  it("140 미만은 접힘(0), 최소 폭 280을 보장한다", () => {
    assert.equal(clampListWidth(100), 0);
    assert.equal(clampListWidth(200), 280);
    assert.equal(clampListWidth(600), 520);
  });
  it("드래그 종료 시 가장 가까운 스냅 포인트로 붙는다", () => {
    assert.equal(snapListWidth(120), 0);
    assert.equal(snapListWidth(300), 280);
    assert.equal(snapListWidth(340), 360);
    assert.equal(snapListWidth(430), 440);
  });
});

describe("모바일 바텀시트 스냅", () => {
  it("peek 96px / half 45% / full 88%", () => {
    assert.equal(sheetHeightPx("peek", 800), 96);
    assert.equal(sheetHeightPx("half", 800), 360);
    assert.equal(sheetHeightPx("full", 800), 704);
  });
  it("선택 카드가 있으면 peek가 카드 높이만큼 열린다", () => {
    assert.equal(sheetHeightPx("peek", 800, true), 330);
    // 낮은 화면에서는 컨테이너의 68%를 넘지 않는다
    assert.equal(sheetHeightPx("peek", 400, true), 272);
  });
  it("빠른 플릭은 한 단계 이동한다", () => {
    assert.equal(snapSheet("peek", 120, 800, -0.8), "half");
    assert.equal(snapSheet("half", 400, 800, -0.8), "full");
    assert.equal(snapSheet("full", 650, 800, 0.8), "half");
    assert.equal(snapSheet("peek", 96, 800, 0.8), "peek");
  });
  it("느린 드래그는 가장 가까운 스냅으로 붙는다", () => {
    assert.equal(snapSheet("peek", 300, 800, 0), "half");
    assert.equal(snapSheet("half", 150, 800, 0), "peek");
    assert.equal(snapSheet("half", 620, 800, 0), "full");
  });
});

describe("지도 영역 필터", () => {
  const bounds = { swLat: 37.2, swLng: 127.0, neLat: 37.4, neLng: 127.2 };
  it("범위 안 좌표만 통과하고 좌표 없으면 제외", () => {
    assert.equal(isWithinBounds(37.3, 127.1, bounds), true);
    assert.equal(isWithinBounds(37.5, 127.1, bounds), false);
    assert.equal(isWithinBounds(null, 127.1, bounds), false);
  });
  it("bounds 동등 비교", () => {
    assert.equal(boundsEqual(bounds, { ...bounds }), true);
    assert.equal(boundsEqual(bounds, { ...bounds, neLat: 37.41 }), false);
    assert.equal(boundsEqual(null, bounds), false);
  });
});

describe("선택 단지 상세 패널", () => {
  it("스플릿·오버레이에서는 우측 패널 320px, 시트에서는 바텀시트가 대신한다", () => {
    assert.equal(detailPanelWidth("split"), 320);
    assert.equal(detailPanelWidth("overlay"), 320);
    assert.equal(detailPanelWidth("sheet"), 0);
  });
});
