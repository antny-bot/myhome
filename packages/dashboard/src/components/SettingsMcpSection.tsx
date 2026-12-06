import React, { useState, useEffect } from "react";
import {
  Key,
  Copy,
  Check,
  Trash2,
  Cpu,
  Bot,
  ShieldAlert,
  Server,
  RefreshCw,
  Search,
  Building,
  History,
  BarChart3,
  MapPin,
  Bell,
  Code2,
  Plus,
} from "lucide-react";
import { SectionCard } from "./SectionCard";
import { ResponsiveModal } from "./ui/ResponsiveModal";
import { ConfirmDialog } from "./ui/ConfirmDialog";
import { Button } from "./ui/Button";
import { TableRowsSkeleton } from "./ui/Skeleton";
import { useToast } from "./ui/Toast";
import { classNames } from "../lib/format";
import {
  getMcpTokens,
  createMcpToken,
  deleteMcpToken,
  type McpToken,
  type CreatedMcpTokenResponse,
} from "../api";
import { type Translations } from "../locales/ko";

interface SettingsMcpSectionProps {
  t: Translations;
  userEmail?: string;
}

export function SettingsMcpSection({ t }: SettingsMcpSectionProps) {
  const toast = useToast();

  const [tokens, setTokens] = useState<McpToken[]>([]);
  const [loading, setLoading] = useState(true);
  const [newTokenName, setNewTokenName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [issuedToken, setIssuedToken] = useState<CreatedMcpTokenResponse | null>(null);

  const [issueModalOpen, setIssueModalOpen] = useState(false);
  const [guideModalOpen, setGuideModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [copiedToken, setCopiedToken] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedConfig, setCopiedConfig] = useState(false);
  const [clientTab, setClientTab] = useState<"claude" | "cursor" | "antigravity">("claude");

  const [errorMsg, setErrorMsg] = useState("");

  const sseUrl = `${window.location.origin}/api/v1/mcp/sse`;

  useEffect(() => {
    void loadTokens();
  }, []);

  const loadTokens = async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const data = await getMcpTokens();
      setTokens(data);
    } catch (err: any) {
      setErrorMsg(err.message || t.mcpFetchTokensFailed || "MCP 토큰 목록을 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setErrorMsg("");
    setIsSubmitting(true);
    try {
      const created = await createMcpToken(newTokenName.trim() || "MCP AI Client Token");
      setIssuedToken(created);
      setNewTokenName("");
      await loadTokens();
    } catch (err: any) {
      toast.error(err.message || t.mcpIssueTokenFailed || "토큰 발급에 실패했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDeleteToken = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteMcpToken(deleteTarget.id);
      if (issuedToken?.id === deleteTarget.id) {
        setIssuedToken(null);
      }
      toast.success(t.mcpDeleteTokenSuccess || "토큰이 성공적으로 폐기되었습니다.");
      setDeleteTarget(null);
      await loadTokens();
    } catch (err: any) {
      toast.error(err.message || t.mcpDeleteTokenFailed || "토큰 폐기에 실패했습니다.");
    } finally {
      setDeleting(false);
    }
  };

  const copyToClipboard = async (text: string, type: "token" | "url" | "config") => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === "token") {
        setCopiedToken(true);
        setTimeout(() => setCopiedToken(false), 2000);
      } else if (type === "url") {
        setCopiedUrl(true);
        setTimeout(() => setCopiedUrl(false), 2000);
      } else {
        setCopiedConfig(true);
        setTimeout(() => setCopiedConfig(false), 2000);
      }
    } catch {
      toast.error(t.mcpClipboardCopyFailed || "클립보드 복사에 실패했습니다.");
    }
  };

  const getClientConfigJson = () => {
    const tokenDisplay = issuedToken ? issuedToken.raw_token : "myh_mcp_YOUR_TOKEN_HERE";

    if (clientTab === "claude") {
      return JSON.stringify(
        {
          mcpServers: {
            "myhome-realestate": {
              command: "npx",
              args: [
                "-y",
                "mcp-remote",
                sseUrl,
                "--header",
                `Authorization: Bearer ${tokenDisplay}`,
              ],
            },
          },
        },
        null,
        2
      );
    }

    if (clientTab === "cursor") {
      return JSON.stringify(
        {
          mcpServers: {
            myhome: {
              url: sseUrl,
              headers: {
                Authorization: `Bearer ${tokenDisplay}`,
              },
            },
          },
        },
        null,
        2
      );
    }

    return JSON.stringify(
      {
        mcpServers: {
          "myhome-mcp": {
            url: sseUrl,
            headers: {
              Authorization: `Bearer ${tokenDisplay}`,
            },
          },
        },
      },
      null,
      2
    );
  };

  const toolsList = [
    { name: "search_complexes", desc: t.toolSearchComplexes, icon: Search },
    { name: "get_complex_detail", desc: t.toolGetComplexDetail, icon: Building },
    { name: "get_recent_transactions", desc: t.toolGetRecentTransactions, icon: History },
    { name: "get_transaction_stats", desc: t.toolGetTransactionStats, icon: BarChart3 },
    { name: "search_regions", desc: t.toolSearchRegions, icon: MapPin },
    { name: "list_monitoring_rules", desc: t.toolListMonitoringRules, icon: Bell },
  ];

  return (
    <div className="space-y-6">
      {errorMsg && (
        <div className="p-4 rounded-xl bg-warn-light border border-warn/30 text-warn text-sm flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* 1. SSE 엔드포인트 URL 복사 카드 */}
      <SectionCard
        title={
          <div className="flex items-center gap-2">
            <Server className="w-5 h-5 text-primary" />
            <span>{t.mcpSseEndpointTitle}</span>
          </div>
        }
        subtitle={t.mcpSseEndpointDesc}
        right={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => setGuideModalOpen(true)}>
              <Code2 className="w-4 h-4" />
              <span>{t.mcpConfigGuideTitle}</span>
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setIssuedToken(null);
                setIssueModalOpen(true);
              }}
            >
              <Plus className="w-4 h-4" />
              <span>{t.mcpIssueTokenBtn}</span>
            </Button>
          </div>
        }
      >
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="flex-1 px-3.5 py-2.5 rounded-lg bg-alternative border border-normal font-mono text-xs sm:text-sm text-strong select-all break-all">
            {sseUrl}
          </div>
          <Button size="sm" onClick={() => void copyToClipboard(sseUrl, "url")} className="shrink-0">
            {copiedUrl ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copiedUrl ? t.mcpCopied : t.mcpCopyUrl}</span>
          </Button>
        </div>
      </SectionCard>

      {/* 2. 발급된 활성 토큰 목록 */}
      <SectionCard
        title={
          <div className="flex items-center gap-2">
            <Key className="w-5 h-5 text-warning" />
            <span>
              {t.mcpTokenListTitle} ({tokens.length})
            </span>
          </div>
        }
        subtitle={t.mcpTokensSectionDesc}
        right={
          <button
            type="button"
            onClick={() => void loadTokens()}
            disabled={loading}
            className="text-xs text-neutral hover:text-strong flex items-center gap-1 transition-colors cursor-pointer"
          >
            <RefreshCw className={classNames("w-3.5 h-3.5", loading && "animate-spin")} />
            <span>{t.mcpRefresh || "새로고침"}</span>
          </button>
        }
      >
        {loading ? (
          <TableRowsSkeleton columns={5} rows={4} />
        ) : tokens.length === 0 ? (
          <div className="py-10 text-center text-xs sm:text-sm text-neutral border border-dashed border-normal rounded-xl">
            {t.mcpNoTokens}
          </div>
        ) : (
          <div className="overflow-x-auto border border-normal rounded-xl">
            <table className="w-full text-left text-xs sm:text-sm whitespace-nowrap">
              <thead className="bg-alternative border-b border-normal text-neutral">
                <tr>
                  <th className="py-2.5 px-3 font-medium">{t.mcpThName}</th>
                  <th className="py-2.5 px-3 font-medium">{t.mcpThPrefix}</th>
                  <th className="py-2.5 px-3 font-medium hidden md:table-cell">{t.mcpThCreatedAt}</th>
                  <th className="py-2.5 px-3 font-medium hidden sm:table-cell">{t.mcpThLastUsedAt}</th>
                  <th className="py-2.5 px-3 font-medium text-right">{t.mcpThDelete || "삭제"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-normal/60 text-neutral">
                {tokens.map((tok) => (
                  <tr key={tok.id} className="hover:bg-alternative/40 transition-colors">
                    <td className="py-2.5 px-3 font-medium text-strong">{tok.name}</td>
                    <td className="py-2.5 px-3 font-mono text-xs text-assistive">{tok.token_prefix}</td>
                    <td className="py-2.5 px-3 text-xs text-assistive hidden md:table-cell tabular-nums">
                      {tok.created_at ? new Date(tok.created_at).toLocaleString() : "-"}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-assistive hidden sm:table-cell tabular-nums">
                      {tok.last_used_at ? new Date(tok.last_used_at).toLocaleString() : t.mcpNeverUsed}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ id: tok.id, name: tok.name })}
                        className="p-1.5 text-warn hover:bg-warn-light rounded transition-colors cursor-pointer"
                        title={t.mcpDeleteToken}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      {/* 신규 토큰 발급 & 1회성 원문 키 복사 모달 */}
      <ResponsiveModal
        isOpen={issueModalOpen}
        onClose={() => setIssueModalOpen(false)}
        size="md"
        title={t.mcpIssueTokenBtn}
        description={t.mcpTokensSectionDesc}
      >
        <div className="space-y-4">
          <form onSubmit={handleCreateToken} className="space-y-3">
            <label className="block text-xs font-semibold text-strong">{t.mcpTokenNameLabel}</label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={newTokenName}
                onChange={(e) => setNewTokenName(e.target.value)}
                placeholder={t.mcpTokenNamePlaceholder}
                className="flex-1 px-3.5 py-2 rounded-lg border border-normal bg-normal text-sm text-strong focus:outline-none focus:ring-2 focus:ring-primary"
                autoFocus
              />
              <Button type="submit" loading={isSubmitting} disabled={isSubmitting}>
                {isSubmitting ? t.mcpIssuingToken : t.mcpIssueTokenBtn}
              </Button>
            </div>
          </form>

          {issuedToken && (
            <div className="p-4 rounded-xl bg-warning-light border border-warning/30 space-y-3">
              <div className="flex items-center gap-2 font-semibold text-sm text-strong">
                <ShieldAlert className="w-4 h-4 text-warning shrink-0" />
                <span>{t.mcpNewTokenIssuedTitle}</span>
              </div>
              <p className="text-xs text-neutral leading-relaxed">{t.mcpNewTokenIssuedWarning}</p>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                <div className="flex-1 px-3 py-2 rounded-lg bg-normal border border-warning/30 font-mono text-xs text-strong select-all break-all">
                  {issuedToken.raw_token}
                </div>
                <Button size="sm" onClick={() => void copyToClipboard(issuedToken.raw_token, "token")}>
                  {copiedToken ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedToken ? t.mcpCopied : t.mcpCopyToken}</span>
                </Button>
              </div>
            </div>
          )}
        </div>
      </ResponsiveModal>

      {/* 클라이언트 연동 가이드 & 지원 MCP Tools 명세 모달 */}
      <ResponsiveModal
        isOpen={guideModalOpen}
        onClose={() => setGuideModalOpen(false)}
        size="lg"
        title={t.mcpConfigGuideTitle}
        description={t.mcpConfigGuideDesc}
        footer={
          <Button variant="secondary" size="sm" onClick={() => setGuideModalOpen(false)}>
            {t.close || "닫기"}
          </Button>
        }
      >
        <div className="space-y-6">
          {/* 클라이언트 JSON 가이드 */}
          <div className="space-y-3">
            <div className="flex overflow-x-auto scrollbar-none border-b border-normal gap-2">
              {(["claude", "cursor", "antigravity"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setClientTab(tab)}
                  className={classNames(
                    "whitespace-nowrap shrink-0 px-3.5 py-2 text-xs sm:text-sm font-medium border-b-2 transition-colors -mb-px flex items-center gap-1.5 cursor-pointer",
                    clientTab === tab
                      ? "border-primary text-primary font-bold"
                      : "border-transparent text-neutral hover:text-strong"
                  )}
                >
                  <Bot className="w-4 h-4" />
                  <span>
                    {tab === "claude"
                      ? t.mcpTabClaude
                      : tab === "cursor"
                        ? t.mcpTabCursor
                        : t.mcpTabAntigravity}
                  </span>
                </button>
              ))}
            </div>

            <div className="text-xs text-neutral">
              {clientTab === "claude" && <span>{t.mcpHintClaude}</span>}
              {clientTab === "cursor" && <span>{t.mcpHintCursor}</span>}
              {clientTab === "antigravity" && <span>{t.mcpHintAntigravity}</span>}
            </div>

            <div className="relative">
              <pre className="p-4 pt-11 sm:pt-4 rounded-xl bg-alternative border border-normal font-mono text-xs text-strong overflow-x-auto leading-relaxed">
                {getClientConfigJson()}
              </pre>
              <button
                type="button"
                onClick={() => void copyToClipboard(getClientConfigJson(), "config")}
                className="absolute top-2.5 right-2.5 flex items-center gap-1 px-3 py-1.5 rounded-lg bg-elevated hover:bg-normal text-strong text-xs font-medium transition-colors shadow-xs border border-normal cursor-pointer"
              >
                {copiedConfig ? <Check className="w-3.5 h-3.5 text-signal" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedConfig ? t.mcpCopied : t.mcpCopyConfig}</span>
              </button>
            </div>
          </div>

          {/* 지원 MCP Tools 6종 명세 */}
          <div className="space-y-3 pt-4 border-t border-normal">
            <div className="flex items-center gap-2 text-sm font-bold text-strong">
              <Cpu className="w-4 h-4 text-signal" />
              <span>{t.mcpSupportedToolsTitle}</span>
            </div>
            <p className="text-xs text-neutral">{t.mcpSupportedToolsDesc}</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {toolsList.map((tool) => {
                const Icon = tool.icon;
                return (
                  <div
                    key={tool.name}
                    className="p-3.5 rounded-xl border border-normal bg-alternative/40 flex items-start gap-3"
                  >
                    <div className="p-2 rounded-lg bg-primary-light text-primary shrink-0 mt-0.5">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-mono text-xs font-semibold text-strong mb-0.5">{tool.name}</div>
                      <div className="text-xs text-neutral leading-relaxed">{tool.desc}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </ResponsiveModal>

      {/* 토큰 폐기 확인 다이얼로그 */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDeleteToken()}
        title={t.mcpDeleteToken}
        message={
          deleteTarget
            ? t.mcpDeleteTokenConfirm || `정말 '${deleteTarget.name}' 토큰을 폐기하시겠습니까?`
            : ""
        }
        confirmText={t.mcpDeleteToken}
        tone="danger"
        loading={deleting}
      />
    </div>
  );
}
