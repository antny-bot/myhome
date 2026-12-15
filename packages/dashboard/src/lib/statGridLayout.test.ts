import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { STAT_CARD_ROW_CLASS } from "./statGridLayout.js";

describe("통계 카드 한 행 그리드", () => {
  it("모바일 2열, 태블릿(md)부터 4열 한 줄이다", () => {
    assert.match(STAT_CARD_ROW_CLASS, /grid-cols-2/);
    assert.match(STAT_CARD_ROW_CLASS, /md:grid-cols-4/);
    assert.doesNotMatch(STAT_CARD_ROW_CLASS, /lg:grid-cols-4/);
  });
});
