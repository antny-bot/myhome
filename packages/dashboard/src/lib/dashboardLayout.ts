/**
 * 대시보드 Bento 배치 span.
 *
 * 태블릿 본문(컨테이너 540~899px, 6열)에서 모든 카드가 전폭(md=6)이면
 * 지도→스탯→최근 체크→알림이 세로로 적층돼 한 화면에 지도만 보인다.
 * 지도 4 + 스탯 2, 최근 체크 3 + 알림 3으로 한 행씩 나눠 쓴다.
 * 데스크톱 본문(>=900px, 12열)은 기존 지도 8 + 스탯 4, 6 + 6 유지.
 */
export const DASHBOARD_BENTO_SPANS = {
  map: { md: 4, lg: 8 },
  stats: { md: 2, lg: 4 },
  recentRuns: { md: 3, lg: 6 },
  alertHistory: { md: 3, lg: 6 },
} as const;
