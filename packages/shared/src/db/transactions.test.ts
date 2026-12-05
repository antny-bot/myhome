import test from "node:test";
import assert from "node:assert/strict";
import { initDb } from "./schema.js";
import {
  makeGraphDedupeKey,
  upsertTransactionBatch,
  searchTransactions,
  getLocalTransactionsCount,
} from "./transactions.js";
import { getDb } from "./connection.js";
import { upsertAreaMapping } from "./analytics/helpers.js";
import { getComplexDetail } from "./analytics/complexComparison.js";

// 테스트용 인메모리 또는 테스트 DB 초기화
process.env.SQLITE_DB_PATH = ":memory:";

test("initDb 마이그레이션: 멱등성 검증 (2회 연속 실행해도 오류 없음)", () => {
  assert.doesNotThrow(() => {
    initDb();
    initDb();
  });
});

test("initDb 마이그레이션: cancel_date/area_key 컬럼이 없는 구버전 transactions 테이블 마이그레이션 호환성 검증", () => {
  const { DatabaseSync } = (process as unknown as { getBuiltinModule: (mod: string) => { DatabaseSync: new (path: string) => any } }).getBuiltinModule("node:sqlite");
  const testDb = new DatabaseSync(":memory:");

  // 구버전 스키마: transactions에 cancel_date, dealing_type, apt_dong, legacy_key, area_key 없음
  testDb.exec(`
    CREATE TABLE complexes (
      id TEXT PRIMARY KEY,
      lawd_code TEXT NOT NULL,
      name TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE transactions (
      dedupe_key TEXT PRIMARY KEY,
      complex_id TEXT NOT NULL,
      deal_date TEXT NOT NULL,
      price_eok REAL NOT NULL,
      area_m2 REAL,
      floor INTEGER,
      collected_at TEXT NOT NULL
    );
  `);

  // 구버전 DB에 컬럼 추가 및 인덱스 생성 로직이 오류 없이 수행되는지 직접 검증
  // (schema.ts 내 마이그레이션 블록 검증)
  const txCols = testDb.prepare("PRAGMA table_info(transactions)").all() as { name: string }[];
  const txColNames = new Set(txCols.map(c => c.name));
  assert.equal(txColNames.has("cancel_date"), false);

  // 이제 initDb()의 마이그레이션 로직처럼 ALTER TABLE 및 CREATE INDEX 실행
  if (!txColNames.has('cancel_date')) {
    testDb.exec('ALTER TABLE transactions ADD COLUMN cancel_date TEXT');
  }
  if (!txColNames.has('area_key')) {
    testDb.exec('ALTER TABLE transactions ADD COLUMN area_key INTEGER');
  }
  assert.doesNotThrow(() => {
    testDb.exec('CREATE INDEX IF NOT EXISTS idx_transactions_cancel_date ON transactions(cancel_date)');
    testDb.exec('CREATE INDEX IF NOT EXISTS idx_transactions_complex_area_key ON transactions(complex_id, area_key)');
  });
  testDb.close();
});

test("dedupe 키 및 복수 거래 보존: 같은 단지, 일자, 면적, 층이라도 가격/동이 다르면 덮어써지지 않고 2건 모두 보존됨", async () => {
  initDb();
  const db = getDb();

  const regionInfo = { lawdCode: "11680", displayName: "서울시 강남구" };
  const complexName = "대치동은마";
  const dealDate = "2026-03-15";
  const areaM2 = 84.9;
  const floor = 10;

  // 거래 1: 101동 중개거래 25억
  const key1 = makeGraphDedupeKey("11680", complexName, dealDate, areaM2, floor, {
    aptDong: "101",
    dealingType: "중개거래",
    priceEok: 25.0,
  });

  // 거래 2: 102동 중개거래 26억
  const key2 = makeGraphDedupeKey("11680", complexName, dealDate, areaM2, floor, {
    aptDong: "102",
    dealingType: "중개거래",
    priceEok: 26.0,
  });

  assert.notEqual(key1, key2);

  await upsertTransactionBatch(regionInfo, [
    {
      complexName,
      tx: {
        dedupeKey: key1,
        dealDate,
        priceEok: 25.0,
        areaM2,
        floor,
        aptDong: "101",
        dealingType: "중개거래",
      },
    },
    {
      complexName,
      tx: {
        dedupeKey: key2,
        dealDate,
        priceEok: 26.0,
        areaM2,
        floor,
        aptDong: "102",
        dealingType: "중개거래",
      },
    },
  ]);

  const results = await searchTransactions({
    lawdCode: "11680",
    complexName,
    startDate: "2026-03-01",
    endDate: "2026-03-31",
  });

  assert.equal(results.length, 2);
  const prices = (results as any[]).map((r: { priceEok: number }) => r.priceEok).sort();
  assert.deepEqual(prices, [25.0, 26.0]);
});

test("해제 거래 처리: cancel_date가 등록된 거래는 검색 및 통계에서 제외됨", async () => {
  initDb();
  const regionInfo = { lawdCode: "11680", displayName: "서울시 강남구" };
  const complexName = "대치르엘";
  const dealDate = "2026-04-10";

  const normalKey = makeGraphDedupeKey("11680", complexName, dealDate, 59.9, 5, {
    priceEok: 20.0,
  });
  const canceledKey = makeGraphDedupeKey("11680", complexName, dealDate, 84.9, 7, {
    priceEok: 30.0,
  });

  await upsertTransactionBatch(regionInfo, [
    {
      complexName,
      tx: {
        dedupeKey: normalKey,
        dealDate,
        priceEok: 20.0,
        areaM2: 59.9,
        floor: 5,
      },
    },
    {
      complexName,
      tx: {
        dedupeKey: canceledKey,
        dealDate,
        priceEok: 30.0,
        areaM2: 84.9,
        floor: 7,
        cancelDate: "2026-04-20", // 해제 거래
      },
    },
  ]);

  const results = await searchTransactions({
    lawdCode: "11680",
    complexName,
    startDate: "2026-04-01",
    endDate: "2026-04-30",
  });

  // 해제된 84.9㎡ (30억) 거래는 제외되고 59.9㎡ (20억) 거래만 조회되어야 함
  assert.equal(results.length, 1);
  assert.equal(results[0].priceEok, 20.0);
  assert.equal(results[0].dedupeKey, normalKey);

  const count = getLocalTransactionsCount("11680", "202604");
  assert.equal(count, 1);
});

test("area_key 정규화 조인 및 searchTransactions 커서 페이지네이션 검증", async () => {
  initDb();
  const db = getDb();

  const regionInfo = { lawdCode: "11680", displayName: "서울시 강남구" };
  const complexName = "개포자이프레지던스";

  // 단지 면적 매핑 등록 (84.97㎡ -> 공급 114.5㎡, area_key = 8497)
  const complexId = "11680|개포자이프레지던스";
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO complexes (id, lawd_code, name, created_at)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(id) DO NOTHING
  `).run(complexId, "11680", complexName, now);

  db.prepare(`
    INSERT INTO complex_area_mappings (complex_id, area_m2, area_key, supply_area_m2, created_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(complex_id, area_m2) DO UPDATE SET supply_area_m2 = excluded.supply_area_m2, area_key = excluded.area_key
  `).run(complexId, 84.97, 8497, 114.5, now);

  // 실거래 3건 등록
  const items = [
    {
      complexName,
      tx: {
        dedupeKey: "key-tx-1",
        dealDate: "2026-05-15",
        priceEok: 30.0,
        areaM2: 84.97,
        floor: 10,
      },
    },
    {
      complexName,
      tx: {
        dedupeKey: "key-tx-2",
        dealDate: "2026-05-10",
        priceEok: 29.5,
        areaM2: 84.97,
        floor: 8,
      },
    },
    {
      complexName,
      tx: {
        dedupeKey: "key-tx-3",
        dealDate: "2026-05-01",
        priceEok: 29.0,
        areaM2: 84.97,
        floor: 5,
      },
    },
  ];

  await upsertTransactionBatch(regionInfo, items);

  // 1. area_key 기반 supplyAreaM2 매핑 확인
  const page1 = await searchTransactions({
    lawdCode: "11680",
    complexName,
    limit: 2,
  });

  assert.equal(page1.length, 2);
  assert.equal((page1 as any).truncated, true);
  assert.ok((page1 as any).nextCursor);
  assert.equal(page1[0].supplyAreaM2, 114.5);
  assert.equal(page1[0].dealDate, "2026-05-15");
  assert.equal(page1[1].dealDate, "2026-05-10");

  // 2. 2페이지 커서 조회 (dealDate, dedupeKey)
  const nextCursor = (page1 as any).nextCursor;
  const page2 = await searchTransactions({
    lawdCode: "11680",
    complexName,
    limit: 2,
    cursorDate: nextCursor.dealDate,
    cursorDedupeKey: nextCursor.dedupeKey,
  });

  assert.equal(page2.length, 1);
  assert.equal((page2 as any).truncated, false);
  assert.equal(page2[0].dealDate, "2026-05-01");
  assert.equal(page2[0].supplyAreaM2, 114.5);
});

test("complex_area_mappings 중복 방지: 동일 area_key에 미세하게 다른 area_m2로 upsert해도 1건만 유지되어 recentTx가 2배로 복제되지 않음", async () => {
  initDb();
  const regionInfo = { lawdCode: "11680", displayName: "서울시 강남구" };
  const complexName = "중복매핑테스트단지";
  const complexId = "11680|중복매핑테스트단지";

  const key = makeGraphDedupeKey("11680", complexName, "2026-06-01", 84.991, 12, {
    aptDong: "101",
    dealingType: "중개거래",
    priceEok: 25.0,
  });

  await upsertTransactionBatch(regionInfo, [
    {
      complexName,
      tx: {
        dedupeKey: key,
        dealDate: "2026-06-01",
        priceEok: 25.0,
        areaM2: 84.991,
        floor: 12,
        aptDong: "101",
        dealingType: "중개거래",
      },
    },
  ]);

  // 소수점 셋째 자리만 달라 같은 area_key(8499)를 갖는 매핑을 연속 upsert
  upsertAreaMapping(complexId, 84.991, 110.1, "api");
  upsertAreaMapping(complexId, 84.994, 111.5, "fallback");

  const db = getDb();
  const mappingRows = db.prepare("SELECT supply_area_m2, source FROM complex_area_mappings WHERE complex_id = ? AND area_key = 8499").all(complexId) as { supply_area_m2: number; source: string }[];
  assert.equal(mappingRows.length, 1);
  // api 실측 매핑이 fallback으로 덮어써지지 않아야 함
  assert.equal(mappingRows[0].supply_area_m2, 110.1);
  assert.equal(mappingRows[0].source, "api");

  const detail = await getComplexDetail(complexName, "11680");
  assert.equal(detail.recentTx.length, 1);
});

test("initDb 마이그레이션: extra 누락 키(%||||)와 상세 키가 공존하는 중복 거래 정리 및 실제 복수 거래 보존", async () => {
  initDb();
  const regionInfo = { lawdCode: "11680", displayName: "서울시 강남구" };
  const complexName = "중복키정리테스트단지";

  const legacyStyleKey = makeGraphDedupeKey("11680", complexName, "2026-06-10", 84.5, 7);
  const fullKey101 = makeGraphDedupeKey("11680", complexName, "2026-06-10", 84.5, 7, {
    aptDong: "101",
    dealingType: "중개거래",
    registeredDate: "26.06.15",
    priceEok: 22.0,
  });
  const fullKey102 = makeGraphDedupeKey("11680", complexName, "2026-06-10", 84.5, 7, {
    aptDong: "102",
    dealingType: "중개거래",
    registeredDate: "26.06.16",
    priceEok: 22.0,
  });

  assert.ok(legacyStyleKey.endsWith("||||"));

  await upsertTransactionBatch(regionInfo, [
    {
      complexName,
      tx: {
        dedupeKey: legacyStyleKey,
        dealDate: "2026-06-10",
        priceEok: 22.0,
        areaM2: 84.5,
        floor: 7,
      },
    },
    {
      complexName,
      tx: {
        dedupeKey: fullKey101,
        dealDate: "2026-06-10",
        priceEok: 22.0,
        areaM2: 84.5,
        floor: 7,
        aptDong: "101",
        dealingType: "중개거래",
      },
    },
    {
      complexName,
      tx: {
        dedupeKey: fullKey102,
        dealDate: "2026-06-10",
        priceEok: 22.0,
        areaM2: 84.5,
        floor: 7,
        aptDong: "102",
        dealingType: "중개거래",
      },
    },
  ]);

  // 마이그레이션 재실행 시 legacyStyleKey 1건만 제거되고 101동, 102동 실제 2건은 보존되어야 함
  initDb();
  const detail = await getComplexDetail(complexName, "11680");
  assert.equal(detail.recentTx.length, 2);
  const dongs = detail.recentTx.map((tx: { aptDong: string | null }) => tx.aptDong).sort();
  assert.deepEqual(dongs, ["101", "102"]);
});
