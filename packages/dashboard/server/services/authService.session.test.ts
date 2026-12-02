/**
 * authService.session.test.ts
 *
 * 30일 세션 유지(모바일/PWA) 보완 검증:
 *  - 세션 쿠키의 표준 Expires=<GMT> 속성
 *  - 슬라이딩 만료(남은 29일 미만 또는 마지막 갱신 후 1시간 경과 시 30일 연장)
 *  - 인증 미들웨어에서의 Set-Cookie 재발급
 *
 * 실행: node --import tsx/esm --test server/services/authService.session.test.ts
 */
import test from "node:test";
import assert from "node:assert/strict";

process.env.SQLITE_DB_PATH = ":memory:";
process.env.GOOGLE_CLIENT_ID = "test-client-id.apps.googleusercontent.com";
process.env.GOOGLE_REDIRECT_URI = "https://myhome.example.com/auth/google/callback";
process.env.ALLOWED_EMAILS = "owner@example.com";
process.env.ADMIN_EMAILS = "owner@example.com";

const { initDb, getSession, saveSession } = await import("@myhome/shared");
initDb();

const {
  buildSessionCookie,
  shouldRefreshSession,
  verifySession,
  createSession,
  SESSION_MAX_AGE_SECONDS,
  SESSION_REFRESH_INTERVAL_SECONDS,
  SESSION_REFRESH_THRESHOLD_SECONDS,
} = await import("./authService.js");
const { authMiddleware } = await import("../authRoutes.js");

const TEST_EMAIL = "owner@example.com";
const now = () => Math.floor(Date.now() / 1000);

test("buildSessionCookie: Max-Age와 함께 표준 Expires(GMT)를 발급", () => {
  const before = Date.now();
  const cookie = buildSessionCookie("session-abc", SESSION_MAX_AGE_SECONDS, {
    headers: { "x-forwarded-proto": "https" },
  } as any);

  assert.ok(cookie.includes("session_id=session-abc"));
  assert.ok(cookie.includes("Max-Age=2592000"));
  assert.ok(cookie.includes("HttpOnly"));
  assert.ok(cookie.includes("SameSite=Lax"));
  assert.ok(cookie.includes("Secure"));

  const match = cookie.match(/Expires=([^;]+)/);
  assert.ok(match, "Expires 속성이 있어야 합니다.");
  const expiresMs = Date.parse(match![1]);
  assert.ok(Number.isFinite(expiresMs), "Expires는 파싱 가능한 날짜여야 합니다.");
  assert.ok(match![1].endsWith("GMT"), "Expires는 GMT 형식이어야 합니다.");

  const expectedMs = before + SESSION_MAX_AGE_SECONDS * 1000;
  assert.ok(
    Math.abs(expiresMs - expectedMs) < 5000,
    `Expires가 현재+30일이어야 합니다. (diff=${expiresMs - expectedMs}ms)`
  );
});

test("buildSessionCookie: 로그아웃(Max-Age=0) 쿠키의 Expires는 과거", () => {
  const cookie = buildSessionCookie("", 0);
  assert.ok(cookie.includes("Max-Age=0"));
  const match = cookie.match(/Expires=([^;]+)/);
  assert.ok(match);
  assert.equal(Date.parse(match![1]), 0);
});

test("shouldRefreshSession: 만료·신선·29일 미만·1시간 경과 경계", () => {
  const base = 1_800_000_000;
  // 만료된 세션 → 연장하지 않음(인증 실패 처리)
  assert.equal(shouldRefreshSession(base - 1, base), false);
  assert.equal(shouldRefreshSession(base, base), false);

  // 막 발급된 세션(남은 30일) → 연장 불필요
  assert.equal(shouldRefreshSession(base + SESSION_MAX_AGE_SECONDS, base), false);

  // 남은 30일에서 1시간 미만 지난 상태(29일+23시간) → 아직 갱신 간격 전이라 연장 불필요
  assert.equal(shouldRefreshSession(base + SESSION_MAX_AGE_SECONDS - 60, base), false);

  // 남은 시간이 29일 미만 → 즉시 연장
  assert.equal(shouldRefreshSession(base + SESSION_REFRESH_THRESHOLD_SECONDS - 1, base), true);
  assert.equal(shouldRefreshSession(base + 24 * 60 * 60, base), true);

  // 남은 29일~30일 사이: 마지막 갱신 후 1시간이 지났으면 연장(쓰기 1시간 스로틀)
  const oneHourAgoExpiry = base + SESSION_MAX_AGE_SECONDS - SESSION_REFRESH_INTERVAL_SECONDS;
  assert.equal(shouldRefreshSession(oneHourAgoExpiry, base), true);
  assert.equal(shouldRefreshSession(oneHourAgoExpiry + 1, base), false);
});

test("verifySession(touch): 유효 세션은 30일로 연장하고 refreshed=true 반환", () => {
  const t0 = now();
  const { sessionId } = createSession(TEST_EMAIL, "google", SESSION_MAX_AGE_SECONDS);
  const created = getSession(sessionId);
  assert.ok(created);
  assert.ok(Math.abs(created!.expiresAt - (t0 + SESSION_MAX_AGE_SECONDS)) <= 2);

  // 즉시 다시 확인하면 신선한 세션이라 DB 갱신 없음
  const fresh = verifySession(sessionId, { touch: true });
  assert.equal(fresh.isAuthenticated, true);
  assert.equal(fresh.refreshed, false);
  assert.equal(fresh.email, TEST_EMAIL);
  assert.equal(fresh.isAdmin, true);

  // 2시간 뒤 요청 → 남은 기간이 줄어 30일로 연장
  const t1 = t0 + 2 * 60 * 60;
  const extended = verifySession(sessionId, { touch: true, now: t1 });
  assert.equal(extended.isAuthenticated, true);
  assert.equal(extended.refreshed, true);
  const after = getSession(sessionId);
  assert.equal(after!.expiresAt, t1 + SESSION_MAX_AGE_SECONDS);

  // 연장 직후 재요청은 다시 쓰지 않음(1시간 스로틀)
  const again = verifySession(sessionId, { touch: true, now: t1 + 30 });
  assert.equal(again.refreshed, false);
});

test("verifySession(touch): 만료된 세션은 연장하지 않고 인증 실패", () => {
  const t0 = now();
  const { sessionId } = createSession(TEST_EMAIL, "local", 60);
  const expired = verifySession(sessionId, { touch: true, now: t0 + 3600 });
  assert.equal(expired.isAuthenticated, false);
  assert.notEqual(expired.refreshed, true);
});

test("authMiddleware: 슬라이딩 연장 시 30일 Set-Cookie 재발급, 401에는 쿠키 없음", () => {
  const t0 = now();
  const { sessionId } = createSession(TEST_EMAIL, "google", SESSION_MAX_AGE_SECONDS);
  // 2시간 지난 세션으로 만들기 위해 만료 시각을 앞당긴다.
  saveSession(sessionId, TEST_EMAIL, t0 + SESSION_MAX_AGE_SECONDS - 2 * 60 * 60, "google");

  const cookies: string[] = [];
  const req = {
    path: "/api/rules",
    headers: { cookie: `session_id=${sessionId}`, "x-forwarded-proto": "https" },
  } as any;
  const res = {
    append: (name: string, value: string) => {
      assert.equal(name, "Set-Cookie");
      cookies.push(value);
      return res;
    },
    status: () => res,
    json: () => res,
    setHeader: () => res,
  } as any;

  let nextCalled = false;
  authMiddleware(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true, "유효 세션은 next()로 통과해야 합니다.");
  assert.equal(req.user.email, TEST_EMAIL);
  assert.equal(cookies.length, 1, "슬라이딩 연장 시 Set-Cookie를 한 번 재발급해야 합니다.");
  assert.ok(cookies[0].includes(`session_id=${sessionId}`));
  assert.ok(cookies[0].includes("Max-Age=2592000"));
  assert.ok(cookies[0].includes("Expires="));
  assert.ok(Math.abs(getSession(sessionId)!.expiresAt - (now() + SESSION_MAX_AGE_SECONDS)) <= 2);

  // 잘못된 세션 → 401, 쿠키 재발급 없음
  const badCookies: string[] = [];
  const badReq = { path: "/api/rules", headers: { cookie: "session_id=unknown" } } as any;
  let statusCode = 0;
  const badRes = {
    append: (name: string, value: string) => {
      badCookies.push(value);
      return badRes;
    },
    status: (code: number) => {
      statusCode = code;
      return badRes;
    },
    json: () => badRes,
    setHeader: () => badRes,
  } as any;
  let badNext = false;
  authMiddleware(badReq, badRes, () => {
    badNext = true;
  });
  assert.equal(badNext, false);
  assert.equal(statusCode, 401);
  assert.equal(badCookies.length, 0);
});
