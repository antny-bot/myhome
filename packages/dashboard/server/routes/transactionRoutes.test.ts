/**
 * transactionRoutes.test.ts
 *
 * /api/transactions 적재 경로 회귀 테스트.
 * 여러 지역을 한 번에 조회해도 레코드 자신의 지역 코드로 키·단지 ID를 만들어야 한다.
 */
import test from "node:test";
import assert from "node:assert/strict";

process.env.SQLITE_DB_PATH = ":memory:";

import { buildTransactionBatchItem } from "./transactionRoutes.js";
import type { TransactionRecord } from "../types.js";

function makeRecord(overrides: Partial<TransactionRecord> = {}): TransactionRecord {
  return {
    apartmentName: "백현마을5단지(주공)",
    dealDate: "2026-11-11",
    priceEok: 25,
    areaM2: 74.76,
    floor: 12,
    aptDong: "101",
    dealingType: "중개거래",
    registeredDate: "26.11.20",
    raw: { umdNm: "백현동", jibun: "1-1", roadNm: "판교역로" },
    ...overrides,
  };
}

test("buildTransactionBatchItem: 레코드 자신의 지역 코드로 단지 ID와 dedupe 키를 만든다", () => {
  const item = buildTransactionBatchItem("41135", makeRecord());

  assert.equal(item.complexName, "백현마을5단지(주공)");
  assert.equal(item.tx.dedupeKey, "41135|백현마을5단지(주공)|2026-11-11|74.76|12|25");
  assert.equal(item.tx.aptDong, "101");
  assert.equal(item.tx.dealingType, "중개거래");
  assert.equal(item.tx.registeredDate, "26.11.20");
  assert.equal(item.addressInfo?.dongName, "백현동");
  assert.equal(item.addressInfo?.jibun, "1-1");
  assert.equal(item.addressInfo?.roadName, "판교역로");
});

test("buildTransactionBatchItem: 지역이 다르면 같은 단지·거래라도 키가 갈린다", () => {
  const first = buildTransactionBatchItem("41135", makeRecord());
  const second = buildTransactionBatchItem("11680", makeRecord());

  assert.notEqual(first.tx.dedupeKey, second.tx.dedupeKey);
  assert.ok(first.tx.dedupeKey.startsWith("41135|"));
  assert.ok(second.tx.dedupeKey.startsWith("11680|"));
});

test("buildTransactionBatchItem: 선택 메타데이터는 dedupe 키를 바꾸지 않는다", () => {
  const withMeta = buildTransactionBatchItem("41135", makeRecord());
  const withoutMeta = buildTransactionBatchItem("41135", makeRecord({ aptDong: undefined, dealingType: undefined, registeredDate: undefined }));

  assert.equal(withMeta.tx.dedupeKey, withoutMeta.tx.dedupeKey);
});
