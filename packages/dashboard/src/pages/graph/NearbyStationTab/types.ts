export interface NearbyComplex {
  name: string;
  lawdCode: string;
  regionName: string;
  lat: number;
  lng: number;
  distanceM: number;
  dongName: string | null;
  jibun: string | null;
  hasDbData?: boolean;
}

export interface LiveNearbyComplex {
  name: string;
  lawdCode: string;
  regionName: string;
  lat: number | null;
  lng: number | null;
  distanceM: number | null;
  dongName: string | null;
  jibun: string | null;
  hasDbData: boolean;
}

/** DB·실시간 결과를 병합한 역세권 단지 (목록·마커·상세 패널 공용). */
export interface MergedStationComplex {
  name: string;
  lawdCode?: string;
  distanceM: number | null;
  dongName: string | null;
  jibun: string | null;
  lat: number | null;
  lng: number | null;
  regionName: string;
  hasDbData: boolean;
}

export interface FetchResult {
  ok: boolean;
  complexName: string;
  inserted: number;
  months: string[];
  alreadyCached: string[];
}

export interface NearbyStationTabProps {
  onSelectComplex: (complexName: string, lawdCode?: string) => void;
  onNavigateToRules?: (initData: {
    regionName: string;
    regionCode?: string;
    apartmentKeywords: string[];
  }) => void;
  hideHeader?: boolean;
}

export interface StationData {
  name: string;
  lat: number;
  lng: number;
  line?: string;
}
