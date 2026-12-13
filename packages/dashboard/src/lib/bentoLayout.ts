/**
 * BentoGrid 컨테이너 쿼리 기준 폭.
 *
 * 그리드 열 수는 뷰포트가 아니라 실제 본문(컨테이너) 폭으로 정한다.
 * 사이드바 펼침/접힘(224px/64px)이 본문 폭을 바꾸므로, 뷰포트 기준이면
 * 펼친 상태의 좁은 본문에 12열 배치가 들어가 카드가 찌그러진다.
 *
 * 기준값 근거 (main 패딩 md+ 48px, 사이드바 접힘 64px / 펼침 224px):
 * - 6열 시작 540px: 태블릿 768px 접힘 본문 656px는 6열,
 *   태블릿 768px 펼침 본문 496px는 1열 스택으로 떨어진다.
 *   iPad 834px 펼침 본문 562px는 6열 (md=2 카드 약 177px).
 * - 12열 시작 900px: 데스크톱 1024px 접힘 본문 912px는 기존처럼 12열,
 *   1024px 펼침 본문 752px는 6열로 남아 카드 폭을 확보한다.
 *
 * styles.css의 @container 규칙이 같은 숫자를 쓴다. 한쪽을 바꾸면 같이 바꿀 것.
 */
export const BENTO_CONTAINER_MD_MIN = 540;
export const BENTO_CONTAINER_LG_MIN = 900;

/** 컨테이너 폭(px)에 대한 그리드 열 수. styles.css @container 규칙과 동일 판정. */
export function bentoColumnsForContainerWidth(width: number): 1 | 6 | 12 {
  if (width >= BENTO_CONTAINER_LG_MIN) return 12;
  if (width >= BENTO_CONTAINER_MD_MIN) return 6;
  return 1;
}

/**
 * 컨테이너 쿼리용 span 클래스 이름.
 * styles.css에 .bento-span-md-1..6 / .bento-span-lg-1..12 등이 정적으로 정의돼 있다.
 */
export function bentoSpanClass(breakpoint: "md" | "lg", span: number): string {
  return `bento-span-${breakpoint}-${span}`;
}

export function bentoRowSpanClass(breakpoint: "md" | "lg", span: number): string {
  return `bento-row-${breakpoint}-${span}`;
}
