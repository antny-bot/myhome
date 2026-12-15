import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  COMPLEX_CHART_SPANS,
  COMPLEX_HEADER_STICKY_CLASS,
  COMPLEX_INFRA_MAP_GRID_CLASS,
  COMPLEX_INFRA_MAP_HEIGHT_CLASS,
  COMPLEX_INFRA_SIDE_HEIGHT_CLASS,
} from "./complexAnalysisLayout.js";

describe("단지 분석 컴팩트 레이아웃", () => {

  it("데스크톱 12열에서 트렌드+층별 차트가 한 행을 채운다", () => {
    assert.equal(COMPLEX_CHART_SPANS.trend.lg + COMPLEX_CHART_SPANS.floor.lg, 12);
  });

  it("입지 지도는 태블릿(md)부터 옆 패널과 나란히 배치된다", () => {
    assert.match(COMPLEX_INFRA_MAP_GRID_CLASS, /md:grid-cols-3/);
    assert.doesNotMatch(COMPLEX_INFRA_MAP_GRID_CLASS, /lg:grid-cols-3/);
  });

  it("역세권 패널 높이가 지도 높이와 단계별로 일치한다", () => {
    for (const h of ["360px", "420px"]) {
      assert.ok(COMPLEX_INFRA_MAP_HEIGHT_CLASS.includes(h), `map ${h}`);
      assert.ok(COMPLEX_INFRA_SIDE_HEIGHT_CLASS.includes(h), `side ${h}`);
    }
  });

  it("헤더 카드는 모바일 상단 헤더(h-14) 아래에 sticky로 붙는다", () => {
    assert.match(COMPLEX_HEADER_STICKY_CLASS, /sticky/);
    assert.match(COMPLEX_HEADER_STICKY_CLASS, /top-16/);
    assert.match(COMPLEX_HEADER_STICKY_CLASS, /md:top-3/);
  });
});
