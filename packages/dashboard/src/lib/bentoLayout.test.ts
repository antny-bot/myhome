import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  BENTO_CONTAINER_LG_MIN,
  BENTO_CONTAINER_MD_MIN,
  bentoColumnsForContainerWidth,
  bentoRowSpanClass,
  bentoSpanClass,
} from "./bentoLayout.js";

// 본문 폭 = 뷰포트 - 사이드바(접힘 64 / 펼침 224) - main 패딩(md+ 48)
const contentWidth = (viewport: number, sidebar: 64 | 224) => viewport - sidebar - 48;

describe("bentoColumnsForContainerWidth", () => {
  it("태블릿 768 접힘 사이드바 본문(656px)은 6열이다", () => {
    assert.equal(bentoColumnsForContainerWidth(contentWidth(768, 64)), 6);
  });

  it("태블릿 768 펼침 사이드바 본문(496px)은 1열 스택이다", () => {
    assert.equal(bentoColumnsForContainerWidth(contentWidth(768, 224)), 1);
  });

  it("iPad 834 펼침 사이드바 본문(562px)은 6열이다", () => {
    assert.equal(bentoColumnsForContainerWidth(contentWidth(834, 224)), 6);
  });

  it("데스크톱 1024 접힘 본문(912px)은 기존처럼 12열이다", () => {
    assert.equal(bentoColumnsForContainerWidth(contentWidth(1024, 64)), 12);
  });

  it("데스크톱 1024 펼침 본문(752px)은 12열로 찌그러지지 않고 6열이다", () => {
    assert.equal(bentoColumnsForContainerWidth(contentWidth(1024, 224)), 6);
  });

  it("데스크톱 1280 펼침 본문(1008px)은 12열이다", () => {
    assert.equal(bentoColumnsForContainerWidth(contentWidth(1280, 224)), 12);
  });

  it("경계값에서 열 수가 바뀐다", () => {
    assert.equal(bentoColumnsForContainerWidth(BENTO_CONTAINER_MD_MIN - 1), 1);
    assert.equal(bentoColumnsForContainerWidth(BENTO_CONTAINER_MD_MIN), 6);
    assert.equal(bentoColumnsForContainerWidth(BENTO_CONTAINER_LG_MIN - 1), 6);
    assert.equal(bentoColumnsForContainerWidth(BENTO_CONTAINER_LG_MIN), 12);
  });
});

describe("bento span 클래스 이름", () => {
  it("styles.css에 정의된 클래스 이름 규칙을 따른다", () => {
    assert.equal(bentoSpanClass("md", 2), "bento-span-md-2");
    assert.equal(bentoSpanClass("lg", 12), "bento-span-lg-12");
    assert.equal(bentoRowSpanClass("md", 2), "bento-row-md-2");
    assert.equal(bentoRowSpanClass("lg", 3), "bento-row-lg-3");
  });
});
