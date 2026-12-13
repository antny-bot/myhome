import React from "react";
import { classNames } from "../../lib/format";
import { bentoRowSpanClass, bentoSpanClass } from "../../lib/bentoLayout.js";

/**
 * Bento Grid 공통 레이아웃.
 *
 * 열 수는 뷰포트가 아니라 실제 본문 폭(컨테이너 쿼리)으로 정한다.
 * 사이드바 펼침/접힘이 본문 폭을 바꾸기 때문이다. 기준 폭은
 * lib/bentoLayout.ts와 styles.css의 @container 규칙이 공유한다.
 * - 본문 <540px: 1열 스택
 * - 본문 540~899px: 6열 (md span)
 * - 본문 >=900px: 12열 (lg span)
 *
 * 컨테이너 쿼리를 지원하지 않는 브라우저(Safari 15 이하 등)에서는
 * 기존 Tailwind 뷰포트 클래스(md:/lg:)가 폴백으로 동작한다.
 * 모바일(<768px)은 컨테이너 규칙을 적용하지 않아 기존 1열 스택을 유지한다.
 *
 * Tailwind JIT 가 동적 클래스를 감지할 수 없으므로 span 값은 정적 매핑 테이블로 제공한다.
 */
export type BentoSpan = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
export type BentoRowSpan = 1 | 2 | 3;

const MD_COL: Record<number, string> = {
  1: "md:col-span-1", 2: "md:col-span-2", 3: "md:col-span-3",
  4: "md:col-span-4", 5: "md:col-span-5", 6: "md:col-span-6",
};
const LG_COL: Record<number, string> = {
  1: "lg:col-span-1", 2: "lg:col-span-2", 3: "lg:col-span-3", 4: "lg:col-span-4",
  5: "lg:col-span-5", 6: "lg:col-span-6", 7: "lg:col-span-7", 8: "lg:col-span-8",
  9: "lg:col-span-9", 10: "lg:col-span-10", 11: "lg:col-span-11", 12: "lg:col-span-12",
};
const MD_ROW: Record<number, string> = {
  1: "md:row-span-1", 2: "md:row-span-2", 3: "md:row-span-3",
};
const LG_ROW: Record<number, string> = {
  1: "lg:row-span-1", 2: "lg:row-span-2", 3: "lg:row-span-3",
};

export function BentoGrid({
  children,
  stagger = true,
  className,
}: {
  children: React.ReactNode;
  /** 직계 BentoItem에 순차 등장 모션(--stagger-idx) 자동 적용 여부 (기본: true) */
  stagger?: boolean;
  className?: string;
}) {
  const enhancedChildren = stagger
    ? React.Children.map(children, (child, idx) => {
        if (!React.isValidElement<{ style?: React.CSSProperties; staggerIndex?: number }>(child)) {
          return child;
        }
        return React.cloneElement(child, {
          staggerIndex: child.props.staggerIndex ?? idx,
        });
      })
    : children;

  return (
    <div className="bento-container">
      <div className={classNames("bento-grid grid grid-cols-1 md:grid-cols-6 lg:grid-cols-12 gap-4", className)}>
        {enhancedChildren}
      </div>
    </div>
  );
}

export function BentoItem({
  children,
  md = 6,
  lg = 12,
  mdRow,
  rows = 1,
  staggerIndex,
  style,
  className,
}: {
  children: React.ReactNode;
  /** 본문 540~899px(6열) 기준 열 span */
  md?: 1 | 2 | 3 | 4 | 5 | 6;
  /** 본문 900px 이상(12열) 기준 열 span */
  lg?: BentoSpan;
  /** 본문 540~899px 기준 행 span */
  mdRow?: BentoRowSpan;
  /** 본문 900px 이상 기준 행 span */
  rows?: BentoRowSpan;
  /** Stagger 애니메이션 인덱스 (BentoGrid가 자동 주입) */
  staggerIndex?: number;
  style?: React.CSSProperties;
  className?: string;
}) {
  const mergedStyle =
    staggerIndex !== undefined
      ? ({ ...style, "--stagger-idx": staggerIndex } as React.CSSProperties)
      : style;

  return (
    <div
      style={mergedStyle}
      className={classNames(
        "min-w-0 [&>*]:h-full",
        MD_COL[md],
        LG_COL[lg],
        mdRow ? MD_ROW[mdRow] : undefined,
        LG_ROW[rows],
        bentoSpanClass("md", md),
        bentoSpanClass("lg", lg),
        mdRow ? bentoRowSpanClass("md", mdRow) : undefined,
        bentoRowSpanClass("lg", rows),
        staggerIndex !== undefined && "animate-stagger-in",
        className
      )}
    >
      {children}
    </div>
  );
}
