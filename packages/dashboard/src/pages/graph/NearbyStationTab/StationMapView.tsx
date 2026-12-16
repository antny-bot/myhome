import React, { useEffect, useRef, useState } from "react";
import { useKakaoMap } from "../../../useKakaoMap.js";
import { useLocale } from "../../../lib/i18n.js";
import {
  createComplexMarkerHtml,
  createStationMarkerHtml,
  MAP_CIRCLE_STYLES,
} from "../../../lib/mapTheme.js";
import { MapLegend } from "../../../components/MapLegend.js";
import { shouldRecreateStationMap } from "./stationMapLayout.js";
import { PanelLeftClose, PanelLeftOpen, SlidersHorizontal } from "lucide-react";
import type { MergedStationComplex } from "./types.js";

interface StationMapViewProps {
  searchResult: any;
  mergedComplexes: MergedStationComplex[];
  /** 마커 클릭: 우측 상세 패널(모바일 시트 peek)을 연다. */
  onSelectStationComplex: (complex: MergedStationComplex) => void;
  selectedName?: string | null;
  /** 목록 패널 토글 버튼을 지도 위에 올린다 (단지 지도 패턴). */
  listOpen?: boolean;
  onToggleList?: () => void;
  /** 바텀시트 높이만큼 범례를 올린다. */
  legendBottomOffset?: number;
  mapRef?: React.MutableRefObject<any>;
}

export function StationMapView({
  searchResult,
  mergedComplexes,
  onSelectStationComplex,
  selectedName,
  listOpen = true,
  onToggleList,
  legendBottomOffset = 12,
  mapRef: externalMapRef,
}: StationMapViewProps) {
  const { loaded: mapLoaded } = useKakaoMap();
  const { t } = useLocale();
  const localMapRef = useRef<any>(null);
  const mapRef = externalMapRef || localMapRef;
  const mapContainerRef = useRef<HTMLDivElement>(null);

  const stationMarkerRef = useRef<any>(null);
  const circleRef = useRef<any>(null);
  const overlaysRef = useRef<any[]>([]);
  const polylinesRef = useRef<any[]>([]);
  const [avoidCollision, setAvoidCollision] = useState(true);

  // 1. 지도 초기화 및 역 마커/반경 Circle 렌더링
  useEffect(() => {
    if (!mapLoaded || !mapContainerRef.current || !searchResult) return;
    const kakao = (window as any).kakao;
    if (!kakao || !kakao.maps) return;

    const center = new kakao.maps.LatLng(searchResult.station.lat, searchResult.station.lng);

    // 재검색으로 컴포넌트가 언마운트됐다 다시 붙으면 기존 지도 객체는
    // 분리된 컨테이너를 가리켜 빈 화면이 된다. 컨테이너가 다르면 새로 만든다.
    if (shouldRecreateStationMap(mapRef.current, mapContainerRef.current)) {
      mapRef.current = null;
      stationMarkerRef.current = null;
      circleRef.current = null;
      overlaysRef.current = [];
      polylinesRef.current = [];
    }

    if (!mapRef.current) {
      const options = {
        center,
        level: searchResult.radiusM <= 500 ? 4 : searchResult.radiusM <= 1000 ? 5 : 6,
      };
      mapRef.current = new kakao.maps.Map(mapContainerRef.current, options);

      kakao.maps.event.addListener(mapRef.current, "zoom_changed", () => {
        renderStationMapMarkers();
      });
    } else {
      mapRef.current.setCenter(center);
      const level = searchResult.radiusM <= 500 ? 4 : searchResult.radiusM <= 1000 ? 5 : 6;
      mapRef.current.setLevel(level);
    }

    const map = mapRef.current;
    // 컨테이너 크기가 확정된 뒤 타일을 다시 맞춘다(레이아웃 전환·재마운트).
    requestAnimationFrame(() => {
      try {
        map.relayout();
        map.setCenter(center);
      } catch {}
    });

    // 역 마커
    if (stationMarkerRef.current) stationMarkerRef.current.setMap(null);
    const stationContent = document.createElement("div");
    stationContent.className = "relative z-30 select-none";
    stationContent.innerHTML = createStationMarkerHtml(searchResult.station.name);

    stationMarkerRef.current = new kakao.maps.CustomOverlay({
      position: center,
      content: stationContent,
      zIndex: 40,
      yAnchor: 1.0,
    });
    stationMarkerRef.current.setMap(map);

    // 반경 Circle
    if (circleRef.current) circleRef.current.setMap(null);
    circleRef.current = new kakao.maps.Circle({
      center,
      radius: searchResult.radiusM,
      ...MAP_CIRCLE_STYLES,
    });
    circleRef.current.setMap(map);

    renderStationMapMarkers();

    return () => {
      if (stationMarkerRef.current) stationMarkerRef.current.setMap(null);
      if (circleRef.current) circleRef.current.setMap(null);
      for (const ov of overlaysRef.current) ov.setMap(null);
      for (const pl of polylinesRef.current) pl.setMap(null);
    };
  }, [mapLoaded, searchResult]);

  // 2. 단지 마커 및 지시선 렌더링
  const renderStationMapMarkers = () => {
    if (!mapLoaded || !mapRef.current || !searchResult) return;
    const kakao = (window as any).kakao;
    if (!kakao || !kakao.maps) return;

    const map = mapRef.current;
    let proj: any = null;
    try {
      proj = map.getProjection();
    } catch {
      proj = null;
    }

    for (const ov of overlaysRef.current) ov.setMap(null);
    overlaysRef.current = [];
    for (const pl of polylinesRef.current) pl.setMap(null);
    polylinesRef.current = [];

    const zoomLevel = map.getLevel();
    const validComplexes = mergedComplexes.filter(
      (c) => c.lat !== null && c.lng !== null && !isNaN(c.lat) && !isNaN(c.lng)
    );
    if (validComplexes.length === 0) return;

    const newOverlays: any[] = [];
    const newPolylines: any[] = [];
    const placedBoxes: { x1: number; y1: number; x2: number; y2: number }[] = [];
    const markerW = 90;
    const markerH = 38;

    const proximityClusters: {
      centerPoint: { x: number; y: number };
      items: typeof validComplexes;
    }[] = [];
    const clusterRadius = 35;

    if (proj && avoidCollision && zoomLevel <= 5) {
      for (const item of validComplexes) {
        try {
          const origPos = new kakao.maps.LatLng(item.lat!, item.lng!);
          const pt = proj.pointFromCoords(origPos);
          if (pt && !isNaN(pt.x) && !isNaN(pt.y)) {
            let foundCluster = proximityClusters.find(
              (cl) => Math.hypot(cl.centerPoint.x - pt.x, cl.centerPoint.y - pt.y) < clusterRadius
            );
            if (!foundCluster) {
              foundCluster = { centerPoint: pt, items: [] };
              proximityClusters.push(foundCluster);
            }
            foundCluster.items.push(item);
          }
        } catch {
          // ignore
        }
      }
    }

    validComplexes.forEach((c, idx) => {
      const origPos = new kakao.maps.LatLng(c.lat!, c.lng!);
      let displayPos = origPos;
      let hasLeaderLine = false;
      let isDotOnly = false;

      if (proj && avoidCollision) {
        try {
          const pt = proj.pointFromCoords(origPos);
          if (pt && !isNaN(pt.x) && !isNaN(pt.y)) {
            if (zoomLevel >= 6) {
              const isGuaranteedCard = idx < 4;
              const box = {
                x1: pt.x - markerW / 2,
                y1: pt.y - markerH,
                x2: pt.x + markerW / 2,
                y2: pt.y,
              };
              const isOverlapped = placedBoxes.some(
                (b) => !(box.x2 < b.x1 || box.x1 > b.x2 || box.y2 < b.y1 || box.y1 > b.y2)
              );
              if (isOverlapped && !isGuaranteedCard) isDotOnly = true;
              else placedBoxes.push(box);
            } else {
              const cluster = proximityClusters.find((cl) =>
                cl.items.some((i) => i.name === c.name)
              );
              if (cluster && cluster.items.length > 1) {
                const index = cluster.items.findIndex((i) => i.name === c.name);
                const total = cluster.items.length;
                const angle = (2 * Math.PI * index) / total - Math.PI / 2;
                const offsetDist = Math.min(55, 30 + total * 7);
                const offsetPt = new kakao.maps.Point(
                  cluster.centerPoint.x + Math.cos(angle) * offsetDist,
                  cluster.centerPoint.y + Math.sin(angle) * offsetDist
                );
                displayPos = proj.coordsFromPoint(offsetPt);
                hasLeaderLine = true;
              }
            }
          }
        } catch {
          displayPos = origPos;
        }
      }

      const themeHex = c.hasDbData ? "#059669" : "#2563eb";

      if (hasLeaderLine) {
        const polyline = new kakao.maps.Polyline({
          path: [origPos, displayPos],
          strokeWeight: 1.5,
          strokeColor: themeHex,
          strokeOpacity: 0.85,
          strokeStyle: "shortdash",
        });
        polyline.setMap(map);
        newPolylines.push(polyline);
      }

      const el = document.createElement("div");
      el.className = "cursor-pointer select-none transition-transform hover:scale-105";

      if (isDotOnly) {
        el.className += " -translate-x-1/2 -translate-y-1/2";
        el.innerHTML = createComplexMarkerHtml({
          name: c.name,
          priceEok: c.hasDbData ? 4.9 : 7.0,
          priceText: c.distanceM !== null && c.distanceM !== undefined ? `${c.distanceM}m` : undefined,
          badgeText: c.hasDbData ? undefined : "실시간",
          isDotOnly: true,
          isSelected: selectedName === c.name,
        });
      } else {
        el.className += " relative -translate-y-[100%]";
        el.innerHTML = createComplexMarkerHtml({
          name: c.name,
          priceEok: c.hasDbData ? 4.9 : 7.0,
          priceText: c.distanceM !== null && c.distanceM !== undefined ? `${c.distanceM}m` : "-",
          badgeText: c.hasDbData ? undefined : "실시간",
          hasLeaderLine,
          isSelected: selectedName === c.name,
        });
      }

      el.addEventListener("click", () => {
        onSelectStationComplex(c);
      });

      const overlay = new kakao.maps.CustomOverlay({
        position: displayPos,
        content: el,
        zIndex: 20,
        xAnchor: 0.5,
        yAnchor: isDotOnly ? 0.5 : 1.0,
      });
      overlay.setMap(map);
      newOverlays.push(overlay);
    });

    overlaysRef.current = newOverlays;
    polylinesRef.current = newPolylines;
  };

  useEffect(() => {
    renderStationMapMarkers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mergedComplexes, avoidCollision, selectedName]);

  // 언마운트 시 부모가 들고 있는 지도 참조를 비워 다음 마운트에서 새로 만든다.
  useEffect(() => {
    return () => {
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="absolute inset-0 bg-alternative/30 rounded-2xl border border-normal overflow-hidden">
      <div ref={mapContainerRef} className="absolute inset-0 touch-none" />

      {/* 목록 펼치기/접기 버튼: 지도 위에 올린다 (단지 지도 패턴) */}
      {onToggleList && (
        <div className="absolute top-3 left-3 z-10">
          <button
            type="button"
            onClick={onToggleList}
            className="px-2.5 py-1.5 rounded-xl border text-xs font-bold shadow-md backdrop-blur-md flex items-center gap-1.5 shrink-0 bg-white/90 dark:bg-slate-900/90 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
            title={listOpen ? t.collapseList : t.expandList}
            aria-label={listOpen ? t.collapseList : t.expandList}
          >
            {listOpen ? <PanelLeftClose size={13} /> : <PanelLeftOpen size={13} />}
            <span className="hidden sm:inline">{listOpen ? t.collapseList : t.expandList}</span>
          </button>
        </div>
      )}

      {/* 충돌 방지 토글 버튼 */}
      <div className="absolute top-3 right-3 z-10">
        <button
          type="button"
          onClick={() => setAvoidCollision((prev) => !prev)}
          className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold shadow-md transition-all flex items-center gap-1.5 ${
            avoidCollision
              ? "bg-elevated text-strong border-primary/50 shadow-primary/10"
              : "bg-alternative/90 text-neutral border-normal"
          }`}
          title="마커 겹침 방지 및 스마트 배치 활성화"
        >
          <SlidersHorizontal size={13} className={avoidCollision ? "text-primary" : ""} />
          <span>{avoidCollision ? "겹침 방지 ON" : "겹침 방지 OFF"}</span>
        </button>
      </div>

      <div className="absolute left-3 z-10" style={{ bottom: legendBottomOffset }}>
        <MapLegend />
      </div>
    </div>
  );
}
