import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createComplexMarkerHtml, getPriceTheme } from "./mapTheme.js";

describe("단지 마커 레이블 가독성", () => {
  it("저가 티어 배경이 진한 색이라 흰 레이블 대비가 확보된다", () => {
    const theme = getPriceTheme(3);
    assert.match(theme.bgClass, /bg-indigo-600/);
    assert.equal(theme.textClass, "text-white");
  });

  it("디밍 시 배경 레이어만 반투명하고 레이블은 불투명하다", () => {
    const html = createComplexMarkerHtml({
      name: "테스트단지",
      priceEok: 3,
      priceText: "3억",
      isDimmed: true,
    });
    // 배경 레이어에만 opacity 적용
    assert.match(html, /aria-hidden="true"[^>]*opacity-45/);
    // 이름/가격 레이블에 opacity 클래스가 붙지 않는다
    assert.doesNotMatch(html, /font-semibold[^"]*opacity-/);
    assert.doesNotMatch(html, /opacity-95|opacity-85/);
    // 반투명 배경 위에서도 읽히도록 텍스트 그림자 적용
    assert.match(html, /text-shadow/);
  });

  it("디밍이 아니면 배경도 불투명하다", () => {
    const html = createComplexMarkerHtml({ name: "테스트단지", priceEok: 3, priceText: "3억" });
    assert.doesNotMatch(html, /opacity-45/);
  });

  it("도트 마커 디밍 시 도트만 옅어지고 툴팁 레이블은 불투명하다", () => {
    const html = createComplexMarkerHtml({
      name: "테스트단지",
      priceEok: 3,
      priceText: "3억",
      isDotOnly: true,
      isDimmed: true,
    });
    assert.match(html, /rounded-full[^"]*opacity-40/);
    assert.match(html, /bg-slate-900 text-white/);
  });
});
