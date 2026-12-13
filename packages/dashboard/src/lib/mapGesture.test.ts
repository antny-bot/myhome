import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isTapGesture } from "./mapGesture.js";

describe("isTapGesture", () => {
  it("짧게 제자리에서 누르면 탭이다", () => {
    assert.equal(
      isTapGesture({ x: 100, y: 100, time: 0 }, { x: 103, y: 102, time: 200 }),
      true
    );
  });

  it("드래그 거리만큼 움직이면 탭이 아니다 (pan 후 마커 click 무시)", () => {
    assert.equal(
      isTapGesture({ x: 100, y: 100, time: 0 }, { x: 180, y: 100, time: 300 }),
      false
    );
  });

  it("오래 누르고 있으면 탭이 아니다", () => {
    assert.equal(
      isTapGesture({ x: 100, y: 100, time: 0 }, { x: 100, y: 100, time: 1500 }),
      false
    );
  });

  it("시작점이 없으면 탭이 아니다", () => {
    assert.equal(isTapGesture(null, { x: 100, y: 100, time: 0 }), false);
  });

  it("경계 거리·시간은 탭으로 본다", () => {
    assert.equal(
      isTapGesture({ x: 0, y: 0, time: 0 }, { x: 8, y: 0, time: 700 }),
      true
    );
    assert.equal(
      isTapGesture({ x: 0, y: 0, time: 0 }, { x: 9, y: 0, time: 700 }),
      false
    );
  });
});
