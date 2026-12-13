export interface AreaBreakdownEntry {
  area: string | number;
  supplyAreaPyeong?: number;
  supplyAreaM2?: number;
  [key: string]: unknown;
}

const M2_PER_PYEONG = 3.305785;
/** 분양면적 실측값이 없을 때 쓰는 전용률 추정값 */
const FALLBACK_EXCLUSIVE_RATIO = 0.78;

/**
 * 전체 평형 조회 결과에서 평수 탭 목록을 만든다.
 * 전용면적 정수부가 같은 항목(예: 84.98 / 84.12)은 탭이 중복되므로
 * 가장 작은 전용면적 하나만 남기고 오름차순 정렬한다.
 */
export function deriveAvailableSizes(
  breakdown: AreaBreakdownEntry[] | undefined | null
): string[] {
  if (!breakdown) return [];
  const byRoundedArea = new Map<number, string>();
  for (const entry of breakdown) {
    const num = parseFloat(String(entry.area));
    if (isNaN(num)) continue;
    // 탭 선택값이 parseInt(size)라 정수부 절삭 기준으로 합쳐야 중복이 사라진다.
    const key = Math.floor(num);
    const existing = byRoundedArea.get(key);
    if (existing === undefined || num < parseFloat(existing)) {
      byRoundedArea.set(key, String(entry.area));
    }
  }
  return [...byRoundedArea.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([, area]) => area);
}

/**
 * 평수 탭 라벨을 만든다.
 *
 * breakdown은 반드시 "전체 평형" 조회 시점의 스냅샷을 넘겨야 한다.
 * 선택 평형으로 필터링된 상세 응답을 넘기면 다른 평형의 분양면적
 * 실측값이 사라져 추정값(전용/0.78)으로 바뀌고, 탭을 누를 때마다
 * 숫자가 왔다갔다한다.
 */
export function formatSizeLabel(
  sizeStr: string,
  unit: "pyeong" | "m2",
  areaType: "supply" | "dedicated",
  breakdown: AreaBreakdownEntry[] | undefined | null
): string {
  const num = parseFloat(sizeStr);
  if (isNaN(num)) return sizeStr;

  if (areaType === "supply") {
    const found = breakdown?.find(
      (b) => Math.abs(parseFloat(String(b.area)) - num) < 0.5
    );
    if (found?.supplyAreaPyeong) {
      if (unit === "pyeong") return `${found.supplyAreaPyeong}평`;
      return `${Math.round(found.supplyAreaM2 || found.supplyAreaPyeong * M2_PER_PYEONG)}㎡`;
    }
    if (found?.supplyAreaM2) {
      if (unit === "pyeong") return `${Math.round(found.supplyAreaM2 / M2_PER_PYEONG)}평`;
      return `${Math.round(found.supplyAreaM2)}㎡`;
    }
    const fallbackSupplyM2 = num / FALLBACK_EXCLUSIVE_RATIO;
    if (unit === "pyeong") {
      return `${Math.round(fallbackSupplyM2 / M2_PER_PYEONG)}평`;
    }
    return `${Math.round(fallbackSupplyM2)}㎡`;
  }

  if (unit === "pyeong") {
    return `${Math.round(num / M2_PER_PYEONG)}평`;
  }
  return `${Math.round(num)}㎡`;
}
