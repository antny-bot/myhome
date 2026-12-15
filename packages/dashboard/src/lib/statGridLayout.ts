/**
 * 상단 통계 카드 4장 한 행 그리드.
 *
 * Bento 6열(md)에서 카드마다 md=3을 주면 태블릿에서 2x2로 쌓인다.
 * 4장은 6열로 균등 분할이 안 되므로 Bento 대신 일반 그리드로
 * 모바일 2열 → 태블릿(md)부터 4열 한 줄로 편다.
 * (대시보드 지도 옆 스탯 2x2는 MYHOME-009 의도된 배치라 제외)
 */
export const STAT_CARD_ROW_CLASS = "grid grid-cols-2 md:grid-cols-4 gap-2.5";
