/**
 * 지도 마커 탭 판정.
 *
 * 카카오맵 CustomOverlay 콘텐츠는 드래그/핀치 제스처가 마커 위에서 끝나도
 * click 이벤트가 발화한다. 그대로 선택 핸들러를 실행하면 pan/zoom 직후
 * 선택 단지로 panTo + 레벨 리셋이 일어나 지도가 움직이지 않는 것처럼 보인다.
 * pointerdown 위치·시간·멀티터치 여부를 기록해 실제 탭일 때만 실행한다.
 */

export interface GesturePoint {
  x: number;
  y: number;
  time: number;
}

export const TAP_MAX_DISTANCE_PX = 8;
export const TAP_MAX_DURATION_MS = 700;

export function isTapGesture(
  start: GesturePoint | null,
  end: GesturePoint,
  maxDistancePx: number = TAP_MAX_DISTANCE_PX,
  maxDurationMs: number = TAP_MAX_DURATION_MS
): boolean {
  if (!start) return false;
  const distance = Math.hypot(end.x - start.x, end.y - start.y);
  const duration = end.time - start.time;
  return distance <= maxDistancePx && duration >= 0 && duration <= maxDurationMs;
}

/**
 * 마커 엘리먼트에 탭 전용 클릭 핸들러를 붙인다.
 * 드래그·핀치로 끝난 click, 지도 제스처 직후의 click은 무시한다.
 */
export function attachMarkerTap(
  el: HTMLElement,
  onTap: (e: MouseEvent) => void,
  shouldSuppress?: () => boolean
): void {
  let start: GesturePoint | null = null;
  let multiTouch = false;
  const activePointers = new Set<number>();

  el.addEventListener("pointerdown", (e: PointerEvent) => {
    activePointers.add(e.pointerId);
    if (activePointers.size > 1) {
      multiTouch = true;
    }
    if (e.isPrimary) {
      start = { x: e.clientX, y: e.clientY, time: e.timeStamp };
      if (activePointers.size === 1) {
        multiTouch = false;
      }
    }
  });

  const releasePointer = (e: PointerEvent) => {
    activePointers.delete(e.pointerId);
  };
  el.addEventListener("pointerup", releasePointer);
  el.addEventListener("pointercancel", releasePointer);

  // Pointer Events를 못 쓰는 환경 대비: 멀티터치만이라도 기록한다.
  el.addEventListener(
    "touchstart",
    (e: TouchEvent) => {
      if (e.touches.length > 1) {
        multiTouch = true;
      } else if (e.touches.length === 1 && !start) {
        const touch = e.touches[0];
        start = { x: touch.clientX, y: touch.clientY, time: e.timeStamp };
        multiTouch = false;
      }
    },
    { passive: true }
  );

  el.addEventListener("click", (e: MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const end: GesturePoint = { x: e.clientX, y: e.clientY, time: e.timeStamp };
    const wasMultiTouch = multiTouch;
    const tapStart = start;
    start = null;
    multiTouch = false;
    if (wasMultiTouch) return;
    if (shouldSuppress && shouldSuppress()) return;
    if (!isTapGesture(tapStart, end)) return;
    onTap(e);
  });
}
