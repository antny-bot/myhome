import React, { useRef } from "react";
import { Compass } from "lucide-react";
import { PageHeader } from "../../../components/PageHeader.js";
import { BentoGrid, BentoItem } from "../../../components/common/BentoGrid.js";
import { CardListSkeleton, ChartSkeleton } from "../../../components/ui/Skeleton.js";
import { useLocale } from "../../../lib/i18n.js";
import type { NearbyStationTabProps } from "./types.js";
import { useNearbyStationData } from "./useNearbyStationData.js";
import { StationSearchCard } from "./StationSearchCard.js";
import { StationComplexList } from "./StationComplexList.js";
import { StationMapView } from "./StationMapView.js";
import { NEARBY_BENTO_SPANS } from "./stationMapLayout.js";

export function NearbyStationTab({
  onSelectComplex,
  onNavigateToRules,
  hideHeader = false,
}: NearbyStationTabProps) {
  const { t } = useLocale();
  const state = useNearbyStationData();
  const mapRef = useRef<any>(null);

  const handlePanTo = (lat: number, lng: number) => {
    if (mapRef.current && (window as any).kakao?.maps) {
      const pos = new (window as any).kakao.maps.LatLng(lat, lng);
      mapRef.current.panTo(pos);
    }
  };

  return (
    <div className="space-y-6">
      {!hideHeader && (
        <PageHeader
          title={t.nearbyStationTitle || "역세권 검색"}
          icon={Compass}
        />
      )}

      {/* 1. 역세권 검색 & 설정 카드 */}
      <StationSearchCard state={state} />

      {/* 2. 검색 결과: BentoGrid (단지 목록 + 지도) */}
      {state.loading && !state.searchResult ? (
        <BentoGrid stagger={false}>
          <BentoItem md={NEARBY_BENTO_SPANS.list.md} lg={NEARBY_BENTO_SPANS.list.lg} className="order-2 md:order-1">
            <CardListSkeleton count={4} />
          </BentoItem>
          <BentoItem md={NEARBY_BENTO_SPANS.map.md} lg={NEARBY_BENTO_SPANS.map.lg} className="order-1 md:order-2">
            <div className="rounded-2xl border border-normal bg-elevated p-4">
              <ChartSkeleton heightClassName="h-[360px] lg:h-[520px]" />
            </div>
          </BentoItem>
        </BentoGrid>
      ) : state.searchResult ? (
        <BentoGrid>
          <BentoItem md={NEARBY_BENTO_SPANS.list.md} lg={NEARBY_BENTO_SPANS.list.lg} className="order-2 md:order-1">
            <StationComplexList
              state={state}
              onSelectComplex={onSelectComplex}
              onNavigateToRules={onNavigateToRules}
              onPanTo={handlePanTo}
            />
          </BentoItem>

          <BentoItem md={NEARBY_BENTO_SPANS.map.md} lg={NEARBY_BENTO_SPANS.map.lg} className="order-1 md:order-2">
            <StationMapView
              searchResult={state.searchResult}
              mergedComplexes={state.mergedComplexes}
              onSelectComplex={onSelectComplex}
              mapRef={mapRef}
            />
          </BentoItem>
        </BentoGrid>
      ) : null}
    </div>
  );
}

export default NearbyStationTab;
