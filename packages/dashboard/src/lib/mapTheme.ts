/**
 * myhome 지도 컬러 테마 및 마커 디자인 시스템 표준 유틸리티
 */

export interface PriceQuartiles {
  q1: number;
  q2: number; // 중위값 (Median)
  q3: number;
  min: number;
  max: number;
  count: number;
}

export interface PriceTheme {
  tier: "p15" | "p10" | "p5" | "p0" | "none";
  bgClass: string;
  dotClass: string;
  textClass: string;
  hexColor: string;
  label: string;
}

/**
 * 조회된 가격(억 단위) 배열로부터 Q1, 중위값(Q2), Q3 사분위수 계산
 */
export function calculatePriceQuartiles(prices: (number | null | undefined)[]): PriceQuartiles | null {
  const valid = prices
    .filter((p): p is number => typeof p === "number" && !isNaN(p) && p > 0)
    .sort((a, b) => a - b);

  if (valid.length === 0) return null;

  const getPercentile = (arr: number[], p: number): number => {
    if (arr.length === 1) return arr[0];
    const index = (arr.length - 1) * p;
    const lower = Math.floor(index);
    const upper = Math.ceil(index);
    const weight = index - lower;
    return arr[lower] * (1 - weight) + arr[upper] * weight;
  };

  const q1 = Number(getPercentile(valid, 0.25).toFixed(1));
  const q2 = Number(getPercentile(valid, 0.50).toFixed(1));
  const q3 = Number(getPercentile(valid, 0.75).toFixed(1));
  const min = Number(valid[0].toFixed(1));
  const max = Number(valid[valid.length - 1].toFixed(1));

  return {
    q1,
    q2,
    q3,
    min,
    max,
    count: valid.length,
  };
}

/**
 * 가격(억)에 따른 시맨틱 컬러 테마 반환
 * 사분위수(quartiles)가 전달되면 조회된 데이터 기준 동적 4단계 (Q3↑ / Q2~Q3 / Q1~Q2 / Q1↓) 적용
 */
export function getPriceTheme(
  priceEok?: number | null,
  quartiles?: PriceQuartiles | null
): PriceTheme {
  if (priceEok === undefined || priceEok === null || isNaN(priceEok) || priceEok <= 0) {
    return {
      tier: "none",
      bgClass: "bg-slate-500 border-slate-400 shadow-slate-500/20",
      dotClass: "bg-slate-500",
      textClass: "text-white",
      hexColor: "#64748b",
      label: "가격 미등록",
    };
  }

  // 동적 사분위수 적용 (Q1, Q2, Q3 간 유의미한 차이가 있고 데이터가 2개 이상일 때)
  if (quartiles && quartiles.count >= 2 && quartiles.q1 < quartiles.q3) {
    const { q1, q2, q3 } = quartiles;
    if (priceEok >= q3) {
      return {
        tier: "p15",
        bgClass: "bg-red-600 border-red-300 shadow-red-500/30",
        dotClass: "bg-red-600",
        textClass: "text-white",
        hexColor: "#ef4444",
        label: `${q3}억↑`,
      };
    }
    if (priceEok >= q2) {
      return {
        tier: "p10",
        bgClass: "bg-rose-600 border-rose-300 shadow-rose-500/25",
        dotClass: "bg-rose-600",
        textClass: "text-white",
        hexColor: "#f43f5e",
        label: `${q2}~${q3}억`,
      };
    }
    if (priceEok >= q1) {
      return {
        tier: "p5",
        bgClass: "bg-violet-600 border-violet-300 shadow-violet-500/20",
        dotClass: "bg-violet-600",
        textClass: "text-white",
        hexColor: "#8b5cf6",
        label: `${q1}~${q2}억`,
      };
    }
    return {
      tier: "p0",
      bgClass: "bg-indigo-600 border-indigo-300 shadow-indigo-500/20",
      dotClass: "bg-indigo-600",
      textClass: "text-white",
      hexColor: "#6366f1",
      label: `${q1}억↓`,
    };
  }

  // Fallback: 기존 절대값 기준 (15억 / 10억 / 5억)
  if (priceEok >= 15) {
    return {
      tier: "p15",
      bgClass: "bg-red-600 border-red-300 shadow-red-500/30",
      dotClass: "bg-red-600",
      textClass: "text-white",
      hexColor: "#ef4444",
      label: "15억↑",
    };
  }
  if (priceEok >= 10) {
    return {
      tier: "p10",
      bgClass: "bg-rose-600 border-rose-300 shadow-rose-500/25",
      dotClass: "bg-rose-600",
      textClass: "text-white",
      hexColor: "#f43f5e",
      label: "10억~15억",
    };
  }
  if (priceEok >= 5) {
    return {
      tier: "p5",
      bgClass: "bg-violet-600 border-violet-300 shadow-violet-500/20",
      dotClass: "bg-violet-600",
      textClass: "text-white",
      hexColor: "#8b5cf6",
      label: "5억~10억",
    };
  }
  return {
    tier: "p0",
    bgClass: "bg-indigo-600 border-indigo-300 shadow-indigo-500/20",
    dotClass: "bg-indigo-600",
    textClass: "text-white",
    hexColor: "#6366f1",
    label: "5억↓",
  };
}

/**
 * 기본 범례(Legend) 표시용 가격 티어 목록
 */
export const MAP_PRICE_TIERS = [
  { label: "15억↑", hexColor: "#ef4444", dotClass: "bg-red-600" },
  { label: "10억~15억", hexColor: "#f43f5e", dotClass: "bg-rose-600" },
  { label: "5억~10억", hexColor: "#8b5cf6", dotClass: "bg-violet-600" },
  { label: "5억↓", hexColor: "#6366f1", dotClass: "bg-indigo-600" },
];

/**
 * 범례(Legend) 표시용 동적 가격 티어 목록 생성
 */
export function getMapPriceTiers(quartiles?: PriceQuartiles | null) {
  if (quartiles && quartiles.count >= 2 && quartiles.q1 < quartiles.q3) {
    const { q1, q2, q3 } = quartiles;
    return [
      { label: `${q3}억↑`, hexColor: "#ef4444", dotClass: "bg-red-600" },
      { label: `${q2}~${q3}억`, hexColor: "#f43f5e", dotClass: "bg-rose-600" },
      { label: `${q1}~${q2}억`, hexColor: "#8b5cf6", dotClass: "bg-violet-600" },
      { label: `${q1}억↓`, hexColor: "#6366f1", dotClass: "bg-indigo-600" },
    ];
  }
  return MAP_PRICE_TIERS;
}

/**
 * 반경 원 표준 스타일
 */
export const MAP_CIRCLE_STYLES = {
  radius500: {
    strokeWeight: 1.5,
    strokeColor: "#6366f1",
    strokeOpacity: 0.7,
    strokeStyle: "dashed" as const,
    fillColor: "#8b5cf6",
    fillOpacity: 0.08,
  },
  radius1000: {
    strokeWeight: 1.5,
    strokeColor: "#64748b",
    strokeOpacity: 0.6,
    strokeStyle: "dashed" as const,
    fillColor: "#94a3b8",
    fillOpacity: 0.05,
  },
};

export interface ComplexMarkerOptions {
  name: string;
  priceEok?: number | null;
  priceText?: string;
  subText?: string;
  badgeText?: string;
  isSelected?: boolean;
  isDotOnly?: boolean;
  /** 목록 스크롤 연동 등으로 마커 본체만 옅게. 레이블은 불투명 유지. */
  isDimmed?: boolean;
  hasLeaderLine?: boolean;
  quartiles?: PriceQuartiles | null;
}

/**
 * 단지 마커 HTML 문자열 생성 (풀 카드 및 미니 도트 핀)
 */
export function createComplexMarkerHtml(options: ComplexMarkerOptions): string {
  const {
    name,
    priceEok,
    priceText = priceEok !== undefined && priceEok !== null ? `${priceEok.toFixed(1)}억` : "-",
    subText,
    badgeText,
    isSelected = false,
    isDotOnly = false,
    isDimmed = false,
    hasLeaderLine = false,
    quartiles,
  } = options;

  const theme = getPriceTheme(priceEok, quartiles);

  if (isDotOnly) {
    const dotColor = isSelected ? "bg-amber-400 border-amber-300 ring-2 ring-amber-400" : `${theme.dotClass} border-white`;
    return `
      <div class="relative flex items-center justify-center p-1 group cursor-pointer">
        <div class="w-3 h-3 rounded-full ${dotColor} border-2 shadow-md ring-1 ring-white/70 hover:scale-125 transition-transform ${isDimmed && !isSelected ? "opacity-40 saturate-50" : ""}"></div>
        <div class="absolute bottom-full mb-1.5 hidden group-hover:flex flex-col items-center z-[60] whitespace-nowrap pointer-events-none">
          <div class="px-2.5 py-1 bg-slate-900 text-white text-[10px] font-bold rounded-lg shadow-xl border border-slate-700">
            ${name} ${priceText ? `(${priceText})` : ""} ${subText ? `· ${subText}` : ""}
          </div>
          <div class="w-0 h-0 border-l-4 border-l-transparent border-r-4 border-r-transparent border-t-4 border-t-slate-900"></div>
        </div>
      </div>
    `;
  }

  // 풀 카드 마커: 배경(본체)과 레이블 레이어를 분리한다.
  // 디밍 시 배경·화살표만 반투명해지고 텍스트는 불투명 + 그림자로 읽힌다.
  const dimmed = isDimmed && !isSelected;
  let surfaceClass = `${theme.bgClass} shadow-md ring-1 ring-white/70`;
  let textClass = theme.textClass;
  let arrowColor = theme.hexColor;

  if (isSelected) {
    surfaceClass = "bg-amber-500 border-amber-300 shadow-xl ring-[3px] ring-white dark:ring-slate-900";
    textClass = "text-slate-950 font-black";
    arrowColor = "#f59e0b";
  } else if (hasLeaderLine) {
    surfaceClass += " shadow-lg";
  }

  const labelStyle = dimmed
    ? ' style="text-shadow: 0 1px 2px rgba(15,23,42,0.9), 0 0 6px rgba(15,23,42,0.6)"'
    : "";

  return `
    <div class="flex flex-col items-center cursor-pointer select-none">
      <div class="relative rounded-xl hover:scale-105 transition-transform ${isSelected ? "scale-108 z-50" : ""}">
        <div aria-hidden="true" class="absolute inset-0 rounded-xl border-2 ${surfaceClass} ${dimmed ? "opacity-45 saturate-[.55]" : ""}"></div>
        <div class="relative px-2.5 py-1.5 text-center flex flex-col items-center ${textClass}"${labelStyle}>
          <span class="text-[10px] font-semibold leading-tight max-w-[115px] truncate">${name}</span>
          <div class="flex items-baseline gap-1 mt-0.5">
            <span class="text-xs font-black tracking-tight">${priceText}</span>
            ${subText ? `<span class="text-[9px] font-medium">(${subText})</span>` : ""}
          </div>
          ${
            badgeText
              ? `<span class="text-[8px] px-1.5 py-0.5 rounded mt-0.5 ${
                  badgeText.includes("경매") || badgeText.includes("Auction")
                    ? "bg-rose-600 text-white font-extrabold shadow-sm ring-1 ring-rose-400"
                    : "bg-black/35 text-white font-bold"
                }">${badgeText}</span>`
              : ""
          }
        </div>
      </div>
      <div class="w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-t-[5px] ${dimmed ? "opacity-45" : ""}" style="border-top-color: ${arrowColor}"></div>
    </div>
  `;
}

/**
 * 지하철역 마커 HTML 문자열 생성
 */
export function createStationMarkerHtml(stationName: string): string {
  return `
    <div class="flex flex-col items-center select-none cursor-pointer">
      <div class="bg-slate-900 dark:bg-slate-800 border-2 border-indigo-400 text-white font-black text-xs px-3 py-1.5 rounded-full shadow-xl flex items-center gap-1.5 ring-2 ring-indigo-500/20">
        <span class="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
        <span class="truncate max-w-[120px]">${stationName}</span>
      </div>
      <div class="w-0.5 h-3 bg-indigo-500 shadow-md"></div>
    </div>
  `;
}

