import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createComplexMarkerHtml, getPriceTheme } from "./mapTheme.js";

describe("단지 마커 레이블 가독성", () => {
  it("저가 티어 배경이 진한 색이라 흰 레이블 대비가 확보된다", () => {
    const theme = getPriceTheme(3);
    assert.match(theme.bgClass, /bg-indigo-600/);
    assert.equal(theme.textClass, "text-white");
  });

  it("디밍 플래그가 있어도 배경·레이블 모두 불투명하다 (모바일·태블릿 통일)", () => {
    const html = createComplexMarkerHtml({
      name: "테스트단지",
      priceEok: 3,
      priceText: "3억",
      isDimmed: true,
    });
    assert.doesNotMatch(html, /opacity-/);
    assert.doesNotMatch(html, /saturate-/);
  });

  it("저가 티어도 배경이 불투명하다", () => {
    const html = createComplexMarkerHtml({ name: "테스트단지", priceEok: 3, priceText: "3억" });
    assert.doesNotMatch(html, /opacity-/);
    assert.match(html, /bg-indigo-600/);
  });

  it("도트 마커도 디밍 플래그와 무관하게 불투명하다", () => {
    const html = createComplexMarkerHtml({
      name: "테스트단지",
      priceEok: 3,
      priceText: "3억",
      isDotOnly: true,
      isDimmed: true,
    });
    assert.doesNotMatch(html, /opacity-/);
    assert.match(html, /bg-slate-900 text-white/);
  });
});
