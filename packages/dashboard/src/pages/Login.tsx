import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, Home, Sun, Moon } from "lucide-react";
import { useTheme } from "../useTheme";
import { useLocale } from "../lib/i18n";
import ShaderBackground from "../components/ui/ShaderBackground";
import { loginLocal } from "../api";

const SAVE_EMAIL_KEY = "myhome_saved_email";
const REMEMBER_KEY = "myhome_remember_email";

const copy = {
  ko: {
    noAccess: "대시보드 접근 권한이 없습니다. 등록된 Google 계정으로 로그인해 주세요.",
    oauthFailed: "Google 로그인에 실패했습니다. 다시 시도해 주세요.",
    title: "MyHome",
    subtitle: "아파트 알림 & 실거래 분석 대시보드",
    description: "이 서비스는 등록된 사용자 전용 대시보드입니다.\n구글 OAuth 로그인을 통해 인증 후 이용할 수 있습니다.",
    googleLogin: "Google 계정으로 로그인",
    email: "이메일",
    password: "비밀번호",
    rememberEmail: "이메일 저장",
    login: "로그인",
    loggingIn: "로그인 중...",
    or: "또는",
    emailNotSupported: "이메일 로그인 기능은 비활성화되어 있습니다. Google 로그인을 이용해 주세요.",
    otpLabel: "2차 인증 번호 (OTP)",
    otpPlaceholder: "000000",
    otpHint: "Google OTP 앱에 표시된 6자리 번호를 입력해 주세요.",
    trustDevice: "이 기기를 30일 동안 신뢰함 (2차 인증 생략)",
    mfaButton: "인증 및 로그인",
    mfaVerifying: "인증 중...",
    goBack: "이전 화면으로 돌아가기"
  },
  en: {
    noAccess: "Access denied. Please log in with a registered Google account.",
    oauthFailed: "Google login failed. Please try again.",
    title: "MyHome",
    subtitle: "Apartment Alert & Analysis Dashboard",
    description: "This service is for registered users only.\nPlease authenticate via Google OAuth to proceed.",
    googleLogin: "Sign in with Google",
    email: "Email",
    password: "Password",
    rememberEmail: "Remember email",
    login: "Sign In",
    loggingIn: "Signing in...",
    or: "or",
    emailNotSupported: "Email login is disabled on this server. Please use Google Login.",
    otpLabel: "Two-Factor Authentication (OTP)",
    otpPlaceholder: "000000",
    otpHint: "Enter the 6-digit code shown in your Google OTP app.",
    trustDevice: "Trust this device for 30 days",
    mfaButton: "Verify and Sign In",
    mfaVerifying: "Verifying...",
    goBack: "Go back to previous screen"
  }
};

function readQueryErrorMessage(search: string, locale: "ko" | "en") {
  const params = new URLSearchParams(search);
  const errSlug = params.get("error");
  const t = copy[locale];

  if (errSlug === "no_access") {
    return t.noAccess;
  }
  if (errSlug === "oauth_failed") {
    return t.oauthFailed;
  }

  return null;
}

export interface LoginPageProps {
  onNavigate?: (route: "home" | "privacy" | "terms") => void;
}

export function LoginPage({ onNavigate }: LoginPageProps = {}) {
  const { locale, setLocale } = useLocale();
  const t = copy[locale];
  const [email, setEmail] = useState(() => localStorage.getItem(SAVE_EMAIL_KEY) || "");
  const [password, setPassword] = useState("");
  const [rememberEmail, setRememberEmail] = useState(() => localStorage.getItem(REMEMBER_KEY) === "true");
  const [showLocalForm, setShowLocalForm] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [trustDevice, setTrustDevice] = useState(false);
  const [isMfaRequired, setIsMfaRequired] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { isDark, setTheme } = useTheme();

  useEffect(() => {
    localStorage.setItem(REMEMBER_KEY, String(rememberEmail));
    if (!rememberEmail) {
      localStorage.removeItem(SAVE_EMAIL_KEY);
    }
  }, [rememberEmail]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const queryError = readQueryErrorMessage(window.location.search, locale);
    if (queryError) {
      setError(queryError);
    }
    if (params.get("oauth_mfa") === "1") {
      setIsMfaRequired(true);
    }
    if (queryError || params.get("oauth_mfa")) {
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, [locale]);

  const handleGoogleLogin = () => {
    window.location.href = "/api/v1/auth/google";
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    
    try {
      const res = await loginLocal(email, password);
      if (res.ok) {
        window.location.href = "/";
      }
    } catch (err: any) {
      setError(err.message || (locale === "ko" ? "로그인에 실패했습니다." : "Login failed. Please check your credentials."));
    } finally {
      setLoading(false);
    }
  };

  const handleMfaSubmit = (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    setTimeout(() => {
      setError(t.emailNotSupported);
      setLoading(false);
    }, 800);
  };

  const toggleTheme = () => {
    setTheme(isDark ? "light" : "dark");
  };

  useEffect(() => {
    if (rememberEmail && email) {
      localStorage.setItem(SAVE_EMAIL_KEY, email);
    }
  }, [email, rememberEmail]);

  return (
    <div className="relative font-app-ui flex min-h-dvh flex-col items-center justify-center p-4 py-12 overflow-x-hidden">
      <ShaderBackground />
      <div className="absolute inset-0 bg-normal/40 pointer-events-none -z-10" />

      {/* 우측 상단: 언어 전환(KO/EN) & 다크모드 토글 */}
      <div className="absolute right-4 top-[calc(1rem+env(safe-area-inset-top,0px))] flex items-center gap-2">
        <button
          type="button"
          onClick={() => setLocale(locale === "ko" ? "en" : "ko")}
          aria-label="Switch language"
          className="min-w-[44px] min-h-[44px] px-3 flex items-center justify-center rounded-xl border border-normal bg-elevated/80 text-xs font-bold text-neutral shadow-md backdrop-blur-md transition-colors hover:text-strong hover:bg-elevated cursor-pointer"
        >
          {locale === "ko" ? "EN" : "KO"}
        </button>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? (locale === "ko" ? "라이트 모드로 전환" : "Switch to light mode") : (locale === "ko" ? "다크 모드로 전환" : "Switch to dark mode")}
          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border border-normal bg-elevated/80 text-neutral shadow-md backdrop-blur-md transition-colors hover:text-strong hover:bg-elevated cursor-pointer"
        >
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>

      <div className="w-full max-w-sm relative z-10">
        {/* 서비스 타이틀 & 로고 */}
        <div className="mb-8 flex animate-fade-in-up flex-col items-center text-center">
          <img
            src="/logo.svg"
            alt="MyHome Logo"
            className="mb-4 h-16 w-16 rounded-2xl shadow-xl shadow-primary/20 ring-2 ring-normal"
          />
          <h1 className="text-3xl font-extrabold tracking-tight text-strong drop-shadow-sm">
            {t.title}
          </h1>
          <p className="mt-2 text-sm font-medium text-neutral">
            {t.subtitle}
          </p>
        </div>

        {/* 로그인 카드 */}
        <div
          className="animate-fade-in-up rounded-2xl border border-normal bg-elevated/80 p-6 shadow-2xl backdrop-blur-2xl"
          style={{ animationDelay: "80ms" }}
        >
          {error && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-warn/30 bg-warn-light p-3.5 text-sm text-warn animate-fade-in">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <span className="font-medium leading-relaxed">{error}</span>
            </div>
          )}

          {isMfaRequired ? (
            <form onSubmit={handleMfaSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-strong">
                  {t.otpLabel}
                </label>
                <input
                  type="text"
                  required
                  pattern="[0-9]*"
                  inputMode="numeric"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  className="w-full rounded-xl border border-normal bg-normal px-3.5 py-2.5 text-center text-lg font-bold tracking-widest text-strong transition-all focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
                  placeholder={t.otpPlaceholder}
                  autoComplete="one-time-code"
                  autoFocus
                />
                <p className="mt-2 text-center text-xs text-neutral">
                  {t.otpHint}
                </p>
              </div>

              <div className="flex items-center gap-2 px-1">
                <input
                  type="checkbox"
                  id="trustDevice"
                  checked={trustDevice}
                  onChange={(e) => setTrustDevice(e.target.checked)}
                  className="h-4 w-4 cursor-pointer rounded border-normal text-primary focus:ring-primary"
                />
                <label htmlFor="trustDevice" className="cursor-pointer select-none text-xs text-neutral">
                  {t.trustDevice}
                </label>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 w-full rounded-xl bg-primary py-2.5 text-sm font-bold text-white shadow-lg shadow-primary/20 transition-opacity hover:opacity-90 disabled:opacity-60 disabled:pointer-events-none cursor-pointer"
              >
                {loading ? t.mfaVerifying : t.mfaButton}
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsMfaRequired(false);
                  setOtpCode("");
                  setError(null);
                }}
                className="mt-2 block w-full py-2 text-center text-xs text-neutral transition-colors hover:text-primary cursor-pointer"
              >
                {t.goBack}
              </button>
            </form>
          ) : (
            <>
              {/* 주 인증 수단: Google OAuth 최상단 Primary CTA */}
              <button
                type="button"
                onClick={handleGoogleLogin}
                className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-primary py-3 text-sm font-bold text-white shadow-lg shadow-primary/25 transition-opacity hover:opacity-95 cursor-pointer"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white">
                  <svg width="14" height="14" viewBox="0 0 48 48" aria-hidden="true" className="shrink-0">
                    <path fill="#4285F4" d="M44.5 20H24v8.5h11.9C34.2 33.5 29.6 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.1 8 2.9l6.4-6.4C34.5 6.1 29.5 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20c11 0 19.6-7.7 19.6-20 0-1.3-.1-2.7-.1-4z" />
                    <path fill="#34A853" d="M6.3 14.7l7 5.1C15 16.5 19.2 14 24 14c3.1 0 5.8 1.1 8 2.9l6.4-6.4C34.5 6.1 29.5 4 24 4c-7.8 0-14.4 4.6-17.7 10.7z" />
                    <path fill="#FBBC05" d="M24 44c5.4 0 10.3-1.8 14.1-4.9l-6.5-5.4C29.6 35.4 27 36 24 36c-5.5 0-10.1-2.5-12-6.5l-7 5.4C8.6 41.3 15.8 44 24 44z" />
                    <path fill="#EA4335" d="M44.5 20H24v8.5h11.9c-1 2.7-2.9 4.9-5.4 6.5l6.5 5.4C41.4 36.4 44 30.9 44 24c0-1.3-.1-2.7-.5-4z" />
                  </svg>
                </span>
                <span>{t.googleLogin}</span>
              </button>

              <div className="relative my-4">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-normal" />
                </div>
                <div className="relative flex justify-center text-xs">
                  <button
                    type="button"
                    onClick={() => setShowLocalForm((prev) => !prev)}
                    className="bg-elevated px-2.5 py-0.5 rounded-full border border-normal text-neutral hover:text-strong transition-colors cursor-pointer"
                  >
                    {locale === "ko"
                      ? showLocalForm
                        ? "이메일 로그인 접기"
                        : "이메일 · 임시비밀번호 로그인"
                      : showLocalForm
                        ? "Hide email login"
                        : "Sign in with Email"}
                  </button>
                </div>
              </div>

              {showLocalForm && (
                <form onSubmit={handleSubmit} className="space-y-3.5 animate-fade-in">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-strong">
                      {t.email}
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-xl border border-normal bg-normal px-3.5 py-2.5 text-base sm:text-sm text-strong transition-all focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
                      placeholder="admin@example.com"
                      autoComplete="email"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-strong">
                      {t.password}
                    </label>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-xl border border-normal bg-normal px-3.5 py-2.5 text-base sm:text-sm text-strong transition-all focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
                      placeholder="••••••••"
                      autoComplete="current-password"
                    />
                  </div>

                  <div className="flex items-center gap-2 px-1">
                    <input
                      type="checkbox"
                      id="rememberEmail"
                      checked={rememberEmail}
                      onChange={(e) => setRememberEmail(e.target.checked)}
                      className="h-4 w-4 cursor-pointer rounded border-normal text-primary focus:ring-primary"
                    />
                    <label htmlFor="rememberEmail" className="cursor-pointer select-none text-xs text-neutral">
                      {t.rememberEmail}
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-xl border border-normal bg-normal hover:bg-alternative py-2.5 text-sm font-bold text-strong transition-colors disabled:opacity-60 disabled:pointer-events-none cursor-pointer"
                  >
                    {loading ? t.loggingIn : t.login}
                  </button>
                </form>
              )}
            </>
          )}
        </div>

        {/* 법적 고지 및 공개 링크 (홈, 개인정보, 이용약관) */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-2 gap-y-2 text-xs text-slate-500 dark:text-slate-400 animate-fade-in-up" style={{ animationDelay: "120ms" }}>
          <button
            type="button"
            onClick={() => onNavigate ? onNavigate("home") : (window.location.href = "/home")}
            className="py-2 px-1.5 hover:text-blue-600 dark:hover:text-blue-400 hover:underline transition-colors font-medium"
          >
            {locale === "ko" ? "홈페이지" : "Home"}
          </button>
          <span>•</span>
          <button
            type="button"
            onClick={() => onNavigate ? onNavigate("privacy") : (window.location.href = "/privacy")}
            className="py-2 px-1.5 hover:text-blue-600 dark:hover:text-blue-400 hover:underline transition-colors font-medium"
          >
            {locale === "ko" ? "개인정보처리방침" : "Privacy Policy"}
          </button>
          <span>•</span>
          <button
            type="button"
            onClick={() => onNavigate ? onNavigate("terms") : (window.location.href = "/terms")}
            className="py-2 px-1.5 hover:text-blue-600 dark:hover:text-blue-400 hover:underline transition-colors font-medium"
          >
            {locale === "ko" ? "이용약관" : "Terms"}
          </button>
        </div>
      </div>
    </div>
  );
}
