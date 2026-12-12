import { getDb, getPreparedStatement } from "./connection.js";
import type { RegionInfo, TransactionNode, GraphFilter, SearchTransactionsResult, SearchResultTransaction } from "../types.js";

/**
 * 거래 금액 동일 판정 허용 오차(억).
 * 실거래 금액은 만원(0.0001억) 단위라 이 오차는 부동소수 오차만 흡수하고, 금액이 다르면 다른 거래로 본다.
 */
export const PRICE_MATCH_TOLERANCE_EOK = 0.00005;

/** 동·거래유형·등기일자 같은 선택 메타데이터를 비교용 문자열로 정규화한다. */
function normalizeMetaValue(value?: string | null): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

/**
 * 실거래 핵심 식별 키 생성
 *
 * PK에 넣는 것은 수집 경로와 무관하게 항상 채워지는 값(단지+거래일+면적+층+가격)뿐이다.
 * 동·거래유형·등기일자는 경로에 따라 비는 선택 메타데이터이므로 키가 아니라 병합 조건으로만 쓴다.
 * (같은 거래가 경로에 따라 다른 키로 적재되어 중복 행이 쌓이던 원인)
 */
export function makeGraphDedupeKey(
  lawdCode: string,
  apartmentName: string,
  dealDate: string,
  areaM2: number | undefined,
  floor: number | undefined,
  extra?: {
    aptDong?: string;
    dealingType?: string;
    registeredDate?: string;
    priceEok?: number;
  }
): string {
  return makeTransactionIdentityKey(`${lawdCode}|${apartmentName}`, dealDate, areaM2, floor, extra?.priceEok);
}

/**
 * 핵심 식별 키 본문: `단지ID|거래일|면적|층|가격`
 * (complex_id 자체가 `lawdCode|단지명`이므로 makeGraphDedupeKey 결과와 같은 모양이 된다)
 */
export function makeTransactionIdentityKey(
  complexId: string,
  dealDate: string,
  areaM2: number | undefined,
  floor: number | undefined,
  priceEok?: number
): string {
  return [complexId, dealDate, areaM2 ?? "", floor ?? "", priceEok !== undefined ? String(priceEok) : ""].join("|");
}

/** 면적 비교용 정규화 키(area_key) — area_key가 없으면 area_m2에서 만든다. */
function resolveAreaKey(areaKey?: number | null, areaM2?: number | null): number | null {
  if (areaKey !== undefined && areaKey !== null) return areaKey;
  if (areaM2 !== undefined && areaM2 !== null) return Math.round(areaM2 * 100);
  return null;
}

/** 동·거래유형이 서로 모순되는지 판정한다. 한쪽이 비었거나 같으면 같은 거래로 본다. */
function isMetadataCompatible(
  existing: { aptDong?: string | null; dealingType?: string | null },
  incoming: { aptDong?: string | null; dealingType?: string | null }
): boolean {
  const existingDong = normalizeMetaValue(existing.aptDong);
  const incomingDong = normalizeMetaValue(incoming.aptDong);
  if (existingDong && incomingDong && existingDong !== incomingDong) return false;

  const existingType = normalizeMetaValue(existing.dealingType);
  const incomingType = normalizeMetaValue(incoming.dealingType);
  if (existingType && incomingType && existingType !== incomingType) return false;

  return true;
}

/**
 * 실제 복수 거래(동 또는 거래유형이 모순)를 별도 행으로 보존하기 위한 결정적 접미사.
 * 같은 거래를 다시 적재하면 같은 키가 나오므로 ON CONFLICT로 자연스럽게 병합된다.
 */
function makeTransactionVariantKey(baseKey: string, aptDong?: string | null, dealingType?: string | null): string {
  const dong = normalizeMetaValue(aptDong) ?? "";
  const type = normalizeMetaValue(dealingType) ?? "";
  return `${baseKey}~${dong};${type}`;
}

export type BatchUpsertItem = {
  complexName: string;
  tx: TransactionNode;
  addressInfo?: { dongName?: string; jibun?: string; roadName?: string };
};

/**
 * 실거래 데이터 단건 Upsert (하위 호환 유지)
 */
export function upsertTransaction(
  region: RegionInfo,
  complexName: string,
  tx: TransactionNode,
  addressInfo?: { dongName?: string; jibun?: string; roadName?: string }
): void {
  upsertTransactionBatch(region, [{ complexName, tx, addressInfo }]);
}

/**
 * 실거래 데이터 배치 Upsert
 * 전체 records를 단일 트랜잭션으로 묶어 fsync 횟수를 N→1회로 감소.
 */
export function upsertTransactionBatch(
  region: RegionInfo,
  items: BatchUpsertItem[]
): void {
  if (items.length === 0) return;

  const db = getDb();
  const now = new Date().toISOString();

  // Prepared statements 캐싱 활용
  const regionStmt = getPreparedStatement(`
    INSERT INTO regions (lawd_code, display_name, created_at)
    VALUES (?, ?, ?)
    ON CONFLICT(lawd_code) DO UPDATE SET display_name = excluded.display_name
  `);
  const complexStmt = getPreparedStatement(`
    INSERT INTO complexes (id, lawd_code, name, created_at, dong_name, jibun, road_name)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      dong_name = COALESCE(excluded.dong_name, complexes.dong_name),
      jibun = COALESCE(excluded.jibun, complexes.jibun),
      road_name = COALESCE(excluded.road_name, complexes.road_name)
  `);
  const txStmt = getPreparedStatement(`
    INSERT INTO transactions (
      dedupe_key, complex_id, lawd_code, deal_date, price_eok, area_m2, area_key, floor,
      collected_at, cancel_date, dealing_type, apt_dong, registered_date
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(dedupe_key) DO UPDATE SET
      price_eok = excluded.price_eok,
      cancel_date = COALESCE(excluded.cancel_date, transactions.cancel_date),
      area_key = COALESCE(excluded.area_key, transactions.area_key),
      dealing_type = COALESCE(excluded.dealing_type, transactions.dealing_type),
      apt_dong = COALESCE(excluded.apt_dong, transactions.apt_dong),
      registered_date = COALESCE(excluded.registered_date, transactions.registered_date),
      updated_at = ?
  `);
  // 핵심 식별자(단지+거래일+면적+층+가격)가 같은 기존 행 후보 조회 — 선택 메타데이터는 병합 조건으로만 판정
  const coreCandidateStmt = getPreparedStatement(`
    SELECT dedupe_key AS dedupeKey, apt_dong AS aptDong, dealing_type AS dealingType
    FROM transactions
    WHERE complex_id = ?
      AND deal_date = ?
      AND COALESCE(area_key, CASE WHEN area_m2 IS NOT NULL THEN CAST(ROUND(area_m2 * 100) AS INTEGER) END, -1) = ?
      AND COALESCE(floor, -999) = ?
      AND ABS(price_eok - ?) < ${PRICE_MATCH_TOLERANCE_EOK}
    ORDER BY updated_at DESC, rowid DESC
  `);

  db.exec("BEGIN TRANSACTION");
  try {
    // region은 배치 전체에 공통 → 1번만 upsert
    let finalDisplayName = region.displayName;
    try {
      const existing = getPreparedStatement("SELECT display_name FROM regions WHERE lawd_code = ?").get(region.lawdCode) as { display_name: string } | undefined;
      if (existing && existing.display_name) {
        const existingHasSpace = existing.display_name.trim().includes(" ");
        const incomingHasSpace = region.displayName.trim().includes(" ");
        // 기존 이름은 정형화되어 있는데(공백 존재), 들어온 이름은 단편적이면(공백 없음) 기존 이름을 유지
        if (existingHasSpace && !incomingHasSpace) {
          finalDisplayName = existing.display_name;
        }
      }
    } catch (dbErr) {
      console.warn(`[db] regions 조회 실패 (기본 이름 사용):`, dbErr);
    }

    regionStmt.run(region.lawdCode, finalDisplayName, now);

    for (const { complexName, tx, addressInfo } of items) {
      const complexId = `${region.lawdCode}|${complexName}`;

      complexStmt.run(
        complexId, region.lawdCode, complexName, now,
        addressInfo?.dongName ?? null,
        addressInfo?.jibun ?? null,
        addressInfo?.roadName ?? null
      );

      const areaKey = tx.areaKey ?? (tx.areaM2 ? Math.round(tx.areaM2 * 100) : null);
      const aptDong = normalizeMetaValue(tx.aptDong) ?? null;
      const dealingType = normalizeMetaValue(tx.dealingType) ?? null;
      const registeredDate = normalizeMetaValue(tx.registeredDate) ?? null;

      // 같은 거래인지 핵심 식별자로 먼저 확인한다. 호출 경로가 만든 dedupeKey는 신뢰하지 않는다(경로마다 메타데이터가 달랐던 원인).
      const candidates = coreCandidateStmt.all(
        complexId,
        tx.dealDate,
        resolveAreaKey(areaKey, tx.areaM2) ?? -1,
        tx.floor ?? -999,
        tx.priceEok
      ) as { dedupeKey: string; aptDong: string | null; dealingType: string | null }[];

      const baseKey = makeTransactionIdentityKey(complexId, tx.dealDate, tx.areaM2, tx.floor, tx.priceEok);
      const compatible = candidates.find((row) => isMetadataCompatible(row, { aptDong, dealingType }));
      const dedupeKey = compatible
        ? compatible.dedupeKey // 기존 행에 병합 (정보가 많은 쪽이 남는다)
        : candidates.length === 0
          ? baseKey // 신규 거래
          : makeTransactionVariantKey(baseKey, aptDong, dealingType); // 동·거래유형이 모순되는 실제 복수 거래

      txStmt.run(
        dedupeKey,
        complexId,
        region.lawdCode,
        tx.dealDate,
        tx.priceEok,
        tx.areaM2 ?? null,
        areaKey,
        tx.floor ?? null,
        now,
        tx.cancelDate ?? null,
        dealingType,
        aptDong,
        registeredDate,
        now  // updated_at
      );
    }

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export type DedupeCleanupResult = {
  /** 삭제(병합)된 중복 행 수 */
  removedRows: number;
  /** 1건으로 병합된 그룹 수 */
  mergedGroups: number;
  /** 실제 복수 거래로 판단해 그대로 보존한 그룹 수 */
  preservedGroups: number;
};

type CleanupRow = {
  rowid: number;
  dedupeKey: string;
  complexId: string;
  dealDate: string;
  areaKey: number | null;
  areaM2: number | null;
  floor: number | null;
  priceEok: number;
  cancelDate: string | null;
  dealingType: string | null;
  aptDong: string | null;
  registeredDate: string | null;
  updatedAt: string | null;
  collectedAt: string | null;
};

/** 행이 보유한 정보량 — 병합 시 남길 행을 고르는 기준 */
function cleanupRowScore(row: CleanupRow): number {
  const fields: Array<string | number | null> = [row.aptDong, row.dealingType, row.registeredDate, row.cancelDate, row.areaKey, row.floor, row.updatedAt];
  return fields.reduce<number>((score, value) => (value !== null && value !== undefined && value !== "" ? score + 1 : score), 0);
}

/**
 * 기존 중복 거래 백로그 정리
 *
 * 키 문자열 모양(`%||||`)이 아니라 핵심 식별자(단지+거래일+면적+층+가격)와 메타데이터 모순 여부로 판단한다.
 * - 같은 핵심 식별자인데 동·거래유형이 모순되지 않으면: 정보가 가장 많은 행 1건만 남기고 나머지 정보를 병합
 * - 동 또는 거래유형이 2가지 이상 섞여 있으면: 실제 복수 거래로 보고 그대로 보존
 */
export function cleanupDuplicateTransactions(): DedupeCleanupResult {
  const db = getDb();
  const result: DedupeCleanupResult = { removedRows: 0, mergedGroups: 0, preservedGroups: 0 };

  const rows = db.prepare(`
    SELECT rowid AS rowid, dedupe_key AS dedupeKey, complex_id AS complexId, deal_date AS dealDate,
           area_key AS areaKey, area_m2 AS areaM2, floor AS floor, price_eok AS priceEok,
           cancel_date AS cancelDate, dealing_type AS dealingType, apt_dong AS aptDong,
           registered_date AS registeredDate, updated_at AS updatedAt, collected_at AS collectedAt
    FROM transactions
    ORDER BY complex_id, deal_date, rowid
  `).all() as unknown as CleanupRow[];

  const groups = new Map<string, CleanupRow[]>();
  for (const row of rows) {
    const areaKey = resolveAreaKey(row.areaKey, row.areaM2) ?? "";
    const priceBucket = Math.round(row.priceEok * 20000);
    const groupKey = [row.complexId, row.dealDate, areaKey, row.floor ?? "", priceBucket].join("\u0001");
    const bucket = groups.get(groupKey);
    if (bucket) bucket.push(row);
    else groups.set(groupKey, [row]);
  }

  const updateStmt = db.prepare(`
    UPDATE transactions
    SET apt_dong = ?, dealing_type = ?, registered_date = ?, cancel_date = ?, area_key = ?
    WHERE dedupe_key = ?
  `);

  const pendingUpdatesList: { values: (string | number | null)[]; dedupeKey: string }[] = [];
  const doomedKeys: string[] = [];

  for (const group of groups.values()) {
    if (group.length < 2) continue;

    const dongValues = new Set(group.map((row) => normalizeMetaValue(row.aptDong)).filter(Boolean));
    const typeValues = new Set(group.map((row) => normalizeMetaValue(row.dealingType)).filter(Boolean));
    if (dongValues.size >= 2 || typeValues.size >= 2) {
      result.preservedGroups += 1;
      continue;
    }

    // 정보가 가장 많은 행을 남긴다. (동률이면 최신 갱신 → 최신 rowid)
    const survivor = [...group].sort((a, b) => {
      const scoreDiff = cleanupRowScore(b) - cleanupRowScore(a);
      if (scoreDiff !== 0) return scoreDiff;
      const aTime = a.updatedAt ?? a.collectedAt ?? "";
      const bTime = b.updatedAt ?? b.collectedAt ?? "";
      if (aTime !== bTime) return aTime < bTime ? 1 : -1;
      return b.rowid - a.rowid;
    })[0];

    const pick = <T>(read: (row: CleanupRow) => T | null | undefined): T | null => {
      const own = read(survivor);
      if (own !== null && own !== undefined && own !== ("" as unknown as T)) return own;
      for (const row of group) {
        const value = read(row);
        if (value !== null && value !== undefined && value !== ("" as unknown as T)) return value;
      }
      return null;
    };

    pendingUpdatesList.push({
      values: [
        pick((row) => row.aptDong),
        pick((row) => row.dealingType),
        pick((row) => row.registeredDate),
        pick((row) => row.cancelDate),
        pick((row) => row.areaKey),
      ],
      dedupeKey: survivor.dedupeKey,
    });
    for (const row of group) {
      if (row.dedupeKey !== survivor.dedupeKey) doomedKeys.push(row.dedupeKey);
    }
    result.mergedGroups += 1;
  }

  if (pendingUpdatesList.length === 0) return result;

  // 인덱스가 많은 테이블이라 행 단위 DELETE는 느리다 — PK(dedupe_key) 배치로 지운다.
  const DELETE_CHUNK_SIZE = 200;
  db.exec("BEGIN TRANSACTION");
  try {
    for (const update of pendingUpdatesList) {
      updateStmt.run(...update.values, update.dedupeKey);
    }
    for (let i = 0; i < doomedKeys.length; i += DELETE_CHUNK_SIZE) {
      const chunk = doomedKeys.slice(i, i + DELETE_CHUNK_SIZE);
      db.prepare(`DELETE FROM transactions WHERE dedupe_key IN (${chunk.map(() => "?").join(",")})`).run(...chunk);
    }
    result.removedRows = doomedKeys.length;
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }

  return result;
}

/**
 * 다중 필터 조합 검색
 * - SARGable 직접 범위 비교 적용 (인덱스 레인지 스캔 활성화)
 * - t.lawd_code 직접 필터링
 * - 해제 거래(cancel_date IS NOT NULL) 제외
 * - LIMIT 안전 가드 적용
 */
interface RawSearchTxRow {
  regionName: string;
  lawdCode: string;
  apartmentName: string;
  dealDate: string;
  priceEok: number;
  areaM2?: number;
  supplyAreaM2?: number | null;
  floor?: number;
  dedupeKey: string;
  cancelDate?: string | null;
  dealingType?: string | null;
  aptDong?: string | null;
}

export function searchTransactions(filter: GraphFilter): SearchTransactionsResult {
  const db = getDb();
  
  let queryStr = `
    SELECT r.display_name AS regionName, r.lawd_code AS lawdCode, c.name AS apartmentName,
           t.deal_date AS dealDate, t.price_eok AS priceEok, t.area_m2 AS areaM2,
           m.supply_area_m2 AS supplyAreaM2, t.floor AS floor, t.dedupe_key AS dedupeKey,
           t.cancel_date AS cancelDate, t.dealing_type AS dealingType, t.apt_dong AS aptDong
    FROM transactions t
    JOIN complexes c ON t.complex_id = c.id
    JOIN regions r ON c.lawd_code = r.lawd_code
    LEFT JOIN complex_area_mappings m ON t.complex_id = m.complex_id AND t.area_key = m.area_key
    WHERE t.cancel_date IS NULL
  `;
  const params: (string | number)[] = [];

  if (filter.lawdCodes && filter.lawdCodes.length > 0) {
    const placeholders = filter.lawdCodes.map(() => "?").join(",");
    queryStr += ` AND t.lawd_code IN (${placeholders})`;
    params.push(...filter.lawdCodes);
  } else if (filter.lawdCode) {
    queryStr += " AND t.lawd_code LIKE ? || '%'";
    params.push(filter.lawdCode);
  }

  if (filter.complexName) {
    const term = filter.complexName.trim();
    // 2글자 이상이면 FTS5 접두사 매칭 우선 시도, 실패 시 인덱스 prefix 및 fallback 포함 검색
    try {
      const sanitized = term.replace(/["*]/g, "");
      if (sanitized.length >= 2) {
        const ftsRows = db.prepare("SELECT complex_id FROM complexes_fts WHERE name MATCH ? LIMIT 100").all(`"${sanitized}"*`) as { complex_id: string }[];
        if (ftsRows.length > 0) {
          const placeholders = ftsRows.map(() => "?").join(",");
          queryStr += ` AND t.complex_id IN (${placeholders})`;
          params.push(...ftsRows.map((r) => r.complex_id));
        } else {
          queryStr += " AND (c.name LIKE ? || '%' OR c.name LIKE '%' || ? || '%')";
          params.push(sanitized, sanitized);
        }
      } else {
        queryStr += " AND (c.name LIKE ? || '%' OR c.name LIKE '%' || ? || '%')";
        params.push(term, term);
      }
    } catch {
      queryStr += " AND c.name LIKE '%' || ? || '%'";
      params.push(term);
    }
  }

  if (filter.startDate) {
    const startVal = filter.startDate.length === 7 ? `${filter.startDate}-01` : filter.startDate;
    queryStr += " AND t.deal_date >= ?";
    params.push(startVal);
  }
  if (filter.endDate) {
    const endVal = filter.endDate.length === 7 ? `${filter.endDate}-31` : filter.endDate;
    queryStr += " AND t.deal_date <= ?";
    params.push(endVal);
  }
  if (filter.minArea !== undefined && filter.minArea !== null) {
    queryStr += " AND COALESCE(m.supply_area_m2, t.area_m2 / 0.78) >= ?";
    params.push(filter.minArea);
  }
  if (filter.maxArea !== undefined && filter.maxArea !== null) {
    queryStr += " AND COALESCE(m.supply_area_m2, t.area_m2 / 0.78) <= ?";
    params.push(filter.maxArea);
  }
  if (filter.minHouseholds !== undefined && filter.minHouseholds > 0) {
    queryStr += " AND c.total_households >= ?";
    params.push(filter.minHouseholds);
  }
  if (filter.minTotalParking !== undefined && filter.minTotalParking > 0) {
    queryStr += " AND c.total_parking >= ?";
    params.push(filter.minTotalParking);
  }
  if (filter.minParkingPerHousehold !== undefined && filter.minParkingPerHousehold > 0) {
    queryStr += " AND c.parking_per_household >= ?";
    params.push(filter.minParkingPerHousehold);
  }
  if (filter.minBuildYear !== undefined && filter.minBuildYear > 0) {
    queryStr += " AND CAST(substr(c.use_approval_date, 1, 4) AS INTEGER) >= ?";
    params.push(filter.minBuildYear);
  }
  if (filter.maxBuildYear !== undefined && filter.maxBuildYear > 0) {
    queryStr += " AND CAST(substr(c.use_approval_date, 1, 4) AS INTEGER) <= ?";
    params.push(filter.maxBuildYear);
  }

  // 커서 페이징 지원 (dealDate DESC, dedupeKey DESC)
  if (filter.cursorDate && filter.cursorDedupeKey) {
    queryStr += " AND (t.deal_date < ? OR (t.deal_date = ? AND t.dedupe_key < ?))";
    params.push(filter.cursorDate, filter.cursorDate, filter.cursorDedupeKey);
  }

  const maxAllowedLimit = 50000;
  const limit = Math.min(Math.max(filter.limit || 10000, 1), maxAllowedLimit);
  queryStr += ` ORDER BY t.deal_date DESC, t.dedupe_key DESC LIMIT ${limit + 1}`;

  const rows = db.prepare(queryStr).all(...params);
  const hasMore = rows.length > limit;
  const sliced = hasMore ? rows.slice(0, limit) : rows;
  const lastItem = sliced.length > 0 ? sliced[sliced.length - 1] : null;

  const typedRows = sliced as unknown as RawSearchTxRow[];
  const result: SearchTransactionsResult = typedRows.map((r) => ({
    regionName: r.regionName,
    lawdCode: r.lawdCode,
    apartmentName: r.apartmentName,
    dealDate: r.dealDate,
    priceEok: r.priceEok,
    areaM2: r.areaM2,
    supplyAreaM2: r.supplyAreaM2,
    floor: r.floor,
    dedupeKey: r.dedupeKey,
    cancelDate: r.cancelDate,
    dealingType: r.dealingType,
    aptDong: r.aptDong,
  }));

  const typedLast = lastItem as unknown as RawSearchTxRow | null;
  // 페이지네이션 메타데이터 부착 (하위 호환성 유지)
  result.truncated = hasMore;
  result.nextCursor = hasMore && typedLast ? {
    dealDate: typedLast.dealDate,
    dedupeKey: typedLast.dedupeKey,
  } : null;

  return result;
}

/**
 * 특정 지역코드(lawdCode) 및 거래월(dealMonth: YYYYMM)에 적재된 로컬 실거래 건수 조회 (해제 거래 제외)
 */
export function getLocalTransactionsCount(lawdCode: string, dealMonth: string): number {
  const dealMonthHyphen = `${dealMonth.slice(0, 4)}-${dealMonth.slice(4, 6)}`;
  const row = getPreparedStatement(`
    SELECT COUNT(*) AS count
    FROM transactions
    WHERE lawd_code = ? AND deal_date >= ? AND deal_date <= ? AND cancel_date IS NULL
  `).get(lawdCode, `${dealMonthHyphen}-01`, `${dealMonthHyphen}-31`) as { count: number } | undefined;
  return row?.count ?? 0;
}

/**
 * 특정 지역코드(lawdCode) 및 거래월(dealMonth: YYYYMM)의 실거래 목록을 로컬 DB로부터 직접 조회 (해제 거래 제외)
 */
export function getLocalApartmentPrices(
  lawdCode: string,
  dealMonth: string
): { 
  apartmentName: string; 
  dealDate: string; 
  priceEok: number; 
  areaM2: number; 
  floor: number;
  dongName?: string | null;
  jibun?: string | null;
  roadName?: string | null;
  lat?: number | null;
  lng?: number | null;
}[] {
  const dealMonthHyphen = `${dealMonth.slice(0, 4)}-${dealMonth.slice(4, 6)}`;
  const rows = getPreparedStatement(`
    SELECT c.name AS apartmentName,
           t.deal_date AS dealDate,
           t.price_eok AS priceEok,
           t.area_m2 AS areaM2,
           t.floor AS floor,
           c.dong_name AS dongName,
           c.jibun AS jibun,
           c.road_name AS roadName,
           c.lat AS lat,
           c.lng AS lng
    FROM transactions t
    JOIN complexes c ON t.complex_id = c.id
    WHERE t.lawd_code = ? AND t.deal_date >= ? AND t.deal_date <= ? AND t.cancel_date IS NULL
    ORDER BY t.deal_date ASC
  `).all(lawdCode, `${dealMonthHyphen}-01`, `${dealMonthHyphen}-31`) as unknown as {
    apartmentName: string;
    dealDate: string;
    priceEok: number;
    areaM2: number;
    floor: number;
    dongName?: string | null;
    jibun?: string | null;
    roadName?: string | null;
    lat?: number | null;
    lng?: number | null;
  }[];
  return rows;
}


/**
 * 전용면적 대비 분양면적 매핑 정보 Upsert
 */
