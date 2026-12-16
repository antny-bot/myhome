// 단지 지도 레이아웃 순수 로직: 모드 판정, 스플리터/바텀시트 스냅, 영역 필터.
// UI 컴포넌트와 분리해 단위 테스트로 검증한다.

export type MapLayoutMode = "sheet" | "overlay" | "split";

/** 본문 컨테이너 폭 기준 모드. 회전 시에도 상태는 유지되고 형태만 바뀐다. */
export function mapLayoutMode(containerWidth: number): MapLayoutMode {
  if (containerWidth < 720) return "sheet";
  if (containerWidth < 900) return "overlay";
  return "split";
}

export const LIST_WIDTH_SNAP_POINTS = [0, 280, 360, 440] as const;
export const LIST_WIDTH_MIN = 280;
export const LIST_WIDTH_MAX = 520;
export const LIST_WIDTH_DEFAULT = 360;

/** 드래그 중 폭: 접힘 구간(140 미만)은 0으로, 그 외에는 최소/최대 폭으로 제한. */
export function clampListWidth(width: number): number {
  if (width < 140) return 0;
  return Math.min(LIST_WIDTH_MAX, Math.max(LIST_WIDTH_MIN, Math.round(width)));
}

/** 드래그 종료 시 가장 가까운 스냅 포인트로 붙인다. */
export function snapListWidth(width: number): number {
  if (width < 140) return 0;
  let best: number = LIST_WIDTH_SNAP_POINTS[1];
  for (const point of LIST_WIDTH_SNAP_POINTS.slice(1)) {
    if (Math.abs(point - width) < Math.abs(best - width)) best = point;
  }
  return best;
}

export type SheetSnap = "peek" | "half" | "full";
export const SHEET_PEEK_PX = 96;
/** 선택 카드가 들어가는 peek 높이. 카드 전체(약 300px)가 잘리지 않게 잡는다. */
export const SHEET_SELECTED_PEEK_PX = 330;
export const SHEET_HALF_RATIO = 0.45;
export const SHEET_FULL_RATIO = 0.88;

export function sheetHeightPx(snap: SheetSnap, containerHeight: number, hasSelected = false): number {
  if (snap === "peek") {
    if (!hasSelected) return SHEET_PEEK_PX;
    // 선택 카드가 96px peek에 잘려 스크롤되던 문제 방지: 카드 높이만큼 연다.
    return Math.round(Math.min(SHEET_SELECTED_PEEK_PX, Math.max(SHEET_PEEK_PX, containerHeight * 0.68)));
  }
  if (snap === "half") return Math.round(containerHeight * SHEET_HALF_RATIO);
  return Math.round(containerHeight * SHEET_FULL_RATIO);
}

const SHEET_ORDER: SheetSnap[] = ["peek", "half", "full"];

/**
 * 시트 드래그 종료 스냅 판정.
 * velocityY: px/ms, 음수면 위로 플릭. 빠른 플릭은 한 단계 이동,
 * 느린 드래그는 현재 높이에서 가장 가까운 스냅으로 붙인다.
 */
export function snapSheet(
  current: SheetSnap,
  heightPx: number,
  containerHeight: number,
  velocityY: number,
  hasSelected = false
): SheetSnap {
  const idx = SHEET_ORDER.indexOf(current);
  if (velocityY < -0.45) return SHEET_ORDER[Math.min(SHEET_ORDER.length - 1, idx + 1)];
  if (velocityY > 0.45) return SHEET_ORDER[Math.max(0, idx - 1)];
  let best: SheetSnap = "peek";
  for (const snap of SHEET_ORDER) {
    if (
      Math.abs(sheetHeightPx(snap, containerHeight, hasSelected) - heightPx) <
      Math.abs(sheetHeightPx(best, containerHeight, hasSelected) - heightPx)
    ) {
      best = snap;
    }
  }
  return best;
}

export interface MapBounds {
  swLat: number;
  swLng: number;
  neLat: number;
  neLng: number;
}

export function isWithinBounds(
  lat: number | null,
  lng: number | null,
  bounds: MapBounds
): boolean {
  if (lat === null || lng === null || Number.isNaN(lat) || Number.isNaN(lng)) return false;
  return lat >= bounds.swLat && lat <= bounds.neLat && lng >= bounds.swLng && lng <= bounds.neLng;
}

export function boundsEqual(a: MapBounds | null, b: MapBounds | null, eps = 1e-6): boolean {
  if (!a || !b) return a === b;
  return (
    Math.abs(a.swLat - b.swLat) < eps &&
    Math.abs(a.swLng - b.swLng) < eps &&
    Math.abs(a.neLat - b.neLat) < eps &&
    Math.abs(a.neLng - b.neLng) < eps
  );
}

/** 선택 단지 상세 패널 폭. 시트 모드는 바텀시트 peek 카드가 대신한다. */
export const DETAIL_PANEL_WIDTH = 320;
export function detailPanelWidth(mode: MapLayoutMode): number {
  return mode === "sheet" ? 0 : DETAIL_PANEL_WIDTH;
}
