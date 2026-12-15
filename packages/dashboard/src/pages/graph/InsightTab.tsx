import React, { useState, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { GraphFilter, Insight } from "@myhome/shared";
import { loadGraphContext, loadInsights, saveInsight, deleteInsight, generateInsight } from "../../api";
import { promptTemplates, compileTemplate } from "./PromptTemplates";
import {
  Clipboard,
  Check,
  Save,
  Sparkles,
  Trash2,
  Calendar,
  FileText,
  ChevronDown,
  ChevronUp,
  Maximize2,
  HelpCircle,
  Code2,
} from "lucide-react";
import { useLocale } from "../../lib/i18n";
import { BentoGrid, BentoItem } from "../../components/common/BentoGrid";
import { ResponsiveModal } from "../../components/ui/ResponsiveModal";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { Button } from "../../components/ui/Button";
import { SegmentedControl } from "../../components/ui/SegmentedControl";
import { CardListSkeleton } from "../../components/ui/Skeleton";
import { useToast } from "../../components/ui/Toast";

const MarkdownComponents = {
  h1: ({ ...props }) => <h1 className="text-base font-bold border-b border-normal pb-1.5 mb-3 mt-5 text-strong" {...props} />,
  h2: ({ ...props }) => <h2 className="text-sm font-bold border-b border-normal pb-1 mb-2.5 mt-4 text-strong" {...props} />,
  h3: ({ ...props }) => <h3 className="text-xs font-bold mb-2 mt-3.5 text-strong" {...props} />,
  p: ({ ...props }) => <p className="mb-2.5 text-neutral leading-relaxed text-xs" {...props} />,
  ul: ({ ...props }) => <ul className="list-disc pl-4 mb-3 space-y-1 text-neutral text-xs" {...props} />,
  ol: ({ ...props }) => <ol className="list-decimal pl-4 mb-3 space-y-1 text-neutral text-xs" {...props} />,
  li: ({ ...props }) => <li className="text-neutral text-xs" {...props} />,
  strong: ({ ...props }) => <strong className="font-bold text-strong" {...props} />,
  em: ({ ...props }) => <em className="italic" {...props} />,
  code: ({ className, children, ...props }: any) => {
    const match = /language-(\w+)/.exec(className || "");
    const inline = !match;
    return inline ? (
      <code className="bg-normal border border-normal px-1 py-0.5 rounded text-xs font-mono text-primary" {...props}>
        {children}
      </code>
    ) : (
      <pre className="bg-normal border border-normal p-3 rounded-lg overflow-x-auto text-xs font-mono text-neutral mb-3.5 leading-relaxed">
        <code className={className} {...props}>
          {children}
        </code>
      </pre>
    );
  },
  blockquote: ({ ...props }) => (
    <blockquote className="border-l-3 border-primary pl-2.5 italic my-3 text-assistive text-xs" {...props} />
  ),
  table: ({ ...props }) => (
    <div className="overflow-x-auto my-3 border border-normal rounded-lg">
      <table className="min-w-full divide-y divide-normal text-left text-xs" {...props} />
    </div>
  ),
  thead: ({ ...props }) => <thead className="bg-alternative text-neutral" {...props} />,
  tbody: ({ ...props }) => <tbody className="divide-y divide-normal bg-elevated/40" {...props} />,
  tr: ({ ...props }) => <tr {...props} />,
  th: ({ ...props }) => <th className="px-3 py-1.5 font-semibold text-strong" {...props} />,
  td: ({ ...props }) => <td className="px-3 py-1.5 text-neutral" {...props} />,
};

interface InsightTabProps {
  filter: GraphFilter;
  regionName?: string;
  geminiConfigured?: boolean;
}

export default function InsightTab({ filter, regionName, geminiConfigured }: InsightTabProps) {
  const { t, locale } = useLocale();
  const toast = useToast();

  const [dataContext, setDataContext] = useState("");
  const [selectedTemplateId, setSelectedTemplateId] = useState(promptTemplates[0].id);
  const [compiledPrompt, setCompiledPrompt] = useState("");
  const [llmResponse, setLlmResponse] = useState("");
  const [insightTitle, setInsightTitle] = useState("");
  const [writeMode, setWriteMode] = useState<"write" | "preview">("write");

  const [builderModalOpen, setBuilderModalOpen] = useState(false);
  const [builderTab, setBuilderTab] = useState<"prompt" | "manual">("prompt");
  const [modalInsight, setModalInsight] = useState<Insight | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const [loadingContext, setLoadingContext] = useState(false);
  const [loadingInsights, setLoadingInsights] = useState(true);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [savedInsights, setSavedInsights] = useState<Insight[]>([]);
  const [expandedInsightId, setExpandedInsightId] = useState<string | null>(null);

  const fetchContext = async () => {
    setLoadingContext(true);
    try {
      const text = await loadGraphContext(filter);
      setDataContext(text);
    } catch (err) {
      console.error("Failed to load data context", err);
      setDataContext("");
    } finally {
      setLoadingContext(false);
    }
  };

  const fetchInsights = async () => {
    setLoadingInsights(true);
    try {
      const data = await loadInsights();
      setSavedInsights(data.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    } catch (err) {
      console.error("Failed to load insights history", err);
    } finally {
      setLoadingInsights(false);
    }
  };

  useEffect(() => {
    void fetchContext();
  }, [filter]);

  useEffect(() => {
    void fetchInsights();
  }, []);

  useEffect(() => {
    const activeTemplate = promptTemplates.find((tpl) => tpl.id === selectedTemplateId);
    if (activeTemplate) {
      const compiled = compileTemplate(activeTemplate.template, dataContext);
      setCompiledPrompt(compiled);
    }
  }, [selectedTemplateId, dataContext]);

  const handleCopy = () => {
    void navigator.clipboard.writeText(compiledPrompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveResult = async () => {
    if (!insightTitle.trim()) {
      toast.warning(t.insightInputTitleAlert);
      return;
    }
    if (!llmResponse.trim()) {
      toast.warning(t.insightInputResponseAlert);
      return;
    }

    setSaving(true);
    try {
      await saveInsight({
        title: insightTitle,
        filter,
        promptTemplate: selectedTemplateId,
        generatedPrompt: compiledPrompt,
        response: llmResponse,
        source: "manual",
      });
      setInsightTitle("");
      setLlmResponse("");
      setBuilderModalOpen(false);
      await fetchInsights();
      toast.success(t.insightReportSaved);
    } catch (err) {
      console.error("Failed to save insight", err);
      toast.error(t.insightSaveFailed);
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateInsight = async () => {
    const targetLawdCode = filter.lawdCode || filter.lawdCodes?.[0];
    if (!targetLawdCode) {
      toast.warning(t.insightSelectRegionAlert);
      return;
    }
    setGenerating(true);
    try {
      const newInsight = await generateInsight(targetLawdCode, filter.complexName, regionName);
      setInsightTitle("");
      setLlmResponse("");
      await fetchInsights();
      toast.success(t.insightGenerateSuccess);
      if (newInsight && newInsight.id) {
        setExpandedInsightId(newInsight.id);
      }
    } catch (err: any) {
      console.error("AI Insight generation failed:", err);
      toast.error(err.message || t.insightSaveFailed);
    } finally {
      setGenerating(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTargetId) return;
    setDeleting(true);
    try {
      await deleteInsight(deleteTargetId);
      setDeleteTargetId(null);
      await fetchInsights();
    } catch (err) {
      console.error("Failed to delete insight", err);
      toast.error(t.insightSaveFailed);
    } finally {
      setDeleting(false);
    }
  };

  const templateLabel = (templateId: string) => {
    if (templateId === "price-trend") return t.insightPriceTrend;
    if (templateId === "investment-eval") return t.insightInvestmentEval;
    return t.insightAbnormalDetect;
  };

  const conditionSummary = [
    regionName || (filter.lawdCode ? filter.lawdCode : null),
    filter.complexName,
    filter.startDate || filter.endDate ? `${filter.startDate || ""}~${filter.endDate || ""}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="space-y-3 text-strong">
      {/* 1. 상단 히어로 카드: 현재 조회 조건 요약 + 원클릭 Gemini AI 리포트 생성 + 프롬프트 빌더/수동 등록 */}
      <div className="rounded-2xl border border-normal bg-elevated p-3 md:p-4 shadow-xs flex flex-col md:flex-row md:flex-wrap md:items-center justify-between gap-3">
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="w-8 h-8 rounded-xl bg-primary-light text-primary flex items-center justify-center shrink-0">
              <Sparkles size={16} />
            </span>
            <h3 className="text-sm sm:text-base font-bold text-strong">{t.insightHeroTitle}</h3>
            {conditionSummary && (
              <span className="px-2.5 py-0.5 rounded-full bg-alternative border border-normal text-[11px] font-semibold text-neutral truncate max-w-full">
                {conditionSummary}
              </span>
            )}
          </div>
          <p className="text-xs text-neutral leading-relaxed">{t.insightHeroDesc}</p>
          {geminiConfigured === false && (
            <p className="text-[11px] text-warn font-medium">{t.insightGeminiNotConfigured}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            variant="secondary"
            size="md"
            onClick={() => {
              setBuilderTab("prompt");
              setBuilderModalOpen(true);
            }}
          >
            <Code2 size={15} />
            <span>{t.insightBuilderBtn}</span>
          </Button>
          <Button
            size="md"
            onClick={() => void handleGenerateInsight()}
            loading={generating}
            disabled={generating || loadingContext || geminiConfigured === false}
          >
            <Sparkles size={15} />
            <span>{generating ? t.insightGeneratingAi : t.insightGenerateAi}</span>
          </Button>
        </div>
      </div>

      {/* 2. 저장된 AI 분석 보고서 (주인공 영역) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-strong flex items-center gap-1.5">
            <FileText size={16} className="text-primary" />
            <span>{t.insightAiReportHistory}</span>
            <span className="text-xs font-semibold text-assistive tabular-nums">
              ({savedInsights.length})
            </span>
          </h3>
        </div>

        {loadingInsights ? (
          <CardListSkeleton count={4} />
        ) : savedInsights.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 rounded-2xl border border-normal bg-elevated text-assistive">
            <FileText size={32} className="mb-2 opacity-25" />
            <p className="text-xs font-medium">{t.insightNoSavedReports}</p>
          </div>
        ) : (
          <BentoGrid>
            {savedInsights.map((insight) => {
              const isExpanded = expandedInsightId === insight.id;
              return (
                <BentoItem key={insight.id} md={6} lg={isExpanded ? 12 : 6}>
                  <div className="border border-normal rounded-2xl overflow-hidden bg-elevated shadow-xs flex flex-col">
                    <div
                      onClick={() => setExpandedInsightId(isExpanded ? null : insight.id)}
                      className="flex justify-between items-center p-3 hover:bg-alternative/60 cursor-pointer transition-colors"
                    >
                      <div className="space-y-1 min-w-0 flex-1 pr-2">
                        <p className="font-semibold text-sm text-strong truncate">{insight.title}</p>
                        <div className="flex items-center gap-2.5 text-[11px] text-assistive flex-wrap">
                          <span className="flex items-center gap-1 tabular-nums">
                            <Calendar size={11} />
                            {new Date(insight.createdAt).toLocaleDateString(locale === "en" ? "en-US" : "ko-KR")}
                          </span>
                          <span className="px-2 py-0.5 bg-alternative rounded-full text-[10px] font-semibold text-neutral">
                            {templateLabel(insight.promptTemplate)}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setModalInsight(insight);
                          }}
                          className="p-2 hover:bg-alternative text-assistive hover:text-primary rounded-lg transition-colors"
                          title={t.insightViewInModal}
                        >
                          <Maximize2 size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteTargetId(insight.id);
                          }}
                          className="p-2 hover:bg-alternative text-assistive hover:text-warn rounded-lg transition-colors"
                          title={t.insightDeleteReport}
                        >
                          <Trash2 size={14} />
                        </button>
                        {isExpanded ? (
                          <ChevronUp size={16} className="text-neutral" />
                        ) : (
                          <ChevronDown size={16} className="text-neutral" />
                        )}
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="p-3 border-t border-normal bg-alternative/20 text-neutral text-xs leading-relaxed space-y-4 max-h-[420px] overflow-y-auto">
                        <div className="space-y-1.5">
                          <span className="text-[10px] font-bold text-assistive uppercase block">
                            {t.insightSummaryTitle}
                          </span>
                          <div className="text-strong border-l-2 border-primary pl-3">
                            <ReactMarkdown remarkPlugins={[remarkGfm]} components={MarkdownComponents}>
                              {insight.response}
                            </ReactMarkdown>
                          </div>
                        </div>

                        <div className="border-t border-normal/60 pt-3 space-y-1.5">
                          <span className="text-[10px] font-bold text-assistive uppercase block">
                            {t.insightPromptTitle}
                          </span>
                          <details className="cursor-pointer group">
                            <summary className="text-[11px] text-assistive hover:text-neutral outline-none select-none">
                              {t.insightPromptSourceFolding}
                            </summary>
                            <pre className="mt-2 p-3 bg-elevated border border-normal rounded-lg text-xs font-mono text-assistive whitespace-pre-wrap select-all">
                              {insight.generatedPrompt}
                            </pre>
                          </details>
                        </div>
                      </div>
                    )}
                  </div>
                </BentoItem>
              );
            })}
          </BentoGrid>
        )}
      </div>

      {/* 3. 프롬프트 빌더 / 수동 등록 통합 모달 */}
      <ResponsiveModal
        isOpen={builderModalOpen}
        onClose={() => setBuilderModalOpen(false)}
        size="xl"
        title={t.insightBuilderBtn}
        description={
          builderTab === "prompt" ? t.insightPromptBuilderDesc : t.insightRegisterReportDesc
        }
        footer={
          builderTab === "manual" ? (
            <>
              <Button variant="secondary" size="sm" onClick={() => setBuilderModalOpen(false)}>
                {t.buttonCancel}
              </Button>
              <Button
                size="sm"
                onClick={() => void handleSaveResult()}
                loading={saving}
                disabled={saving || generating}
              >
                <Save size={14} />
                <span>{saving ? t.insightSavingReport : t.insightSaveReport}</span>
              </Button>
            </>
          ) : (
            <Button variant="secondary" size="sm" onClick={() => setBuilderModalOpen(false)}>
              {t.close}
            </Button>
          )
        }
      >
        <div className="space-y-4">
          <SegmentedControl
            value={builderTab}
            onChange={setBuilderTab}
            options={[
              { value: "prompt", label: t.insightTabPrompt },
              { value: "manual", label: t.insightTabManual },
            ]}
          />

          {builderTab === "prompt" ? (
            <div className="space-y-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-neutral font-semibold">{t.insightTemplateType}</label>
                <div className="grid grid-cols-3 gap-2">
                  {promptTemplates.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedTemplateId(item.id)}
                      className={`py-2 px-3 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                        selectedTemplateId === item.id
                          ? "bg-primary-light border-primary text-primary"
                          : "bg-normal border-normal hover:bg-alternative text-neutral"
                      }`}
                    >
                      {templateLabel(item.id)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-xs text-neutral font-semibold">{t.insightCompiledPrompt}</label>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="text-xs text-primary flex items-center gap-1 hover:underline cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check size={13} />
                        <span>{t.insightCopied}</span>
                      </>
                    ) : (
                      <>
                        <Clipboard size={13} />
                        <span>{t.insightCopyToClipboard}</span>
                      </>
                    )}
                  </button>
                </div>
                <textarea
                  value={compiledPrompt}
                  readOnly
                  className="w-full h-64 bg-normal border border-normal rounded-lg p-3 text-xs text-neutral font-mono focus:outline-none leading-relaxed resize-none"
                />
              </div>

              <div className="bg-alternative/50 border border-normal rounded-lg p-3 text-xs text-neutral leading-relaxed flex items-start gap-1.5">
                <HelpCircle size={14} className="text-neutral mt-0.5 shrink-0" />
                <span>{t.insightUsageTips}</span>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-neutral font-semibold">{t.insightReportTitle}</label>
                <input
                  type="text"
                  value={insightTitle}
                  onChange={(e) => setInsightTitle(e.target.value)}
                  placeholder={t.insightTitlePlaceholder}
                  className="w-full bg-normal border border-normal rounded-lg px-3 py-2 text-sm text-strong focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-xs text-neutral font-semibold">{t.insightLlmResponseLabel}</label>
                  <div className="flex gap-1 bg-normal border border-normal rounded-md p-0.5">
                    <button
                      type="button"
                      onClick={() => setWriteMode("write")}
                      className={`px-2 py-0.5 text-[11px] font-semibold rounded transition ${
                        writeMode === "write" ? "bg-primary text-white" : "text-neutral hover:bg-alternative"
                      }`}
                    >
                      {t.insightWrite}
                    </button>
                    <button
                      type="button"
                      onClick={() => setWriteMode("preview")}
                      className={`px-2 py-0.5 text-[11px] font-semibold rounded transition ${
                        writeMode === "preview" ? "bg-primary text-white" : "text-neutral hover:bg-alternative"
                      }`}
                    >
                      {t.insightPreview}
                    </button>
                  </div>
                </div>
                {writeMode === "write" ? (
                  <textarea
                    value={llmResponse}
                    onChange={(e) => setLlmResponse(e.target.value)}
                    placeholder={t.insightLlmResponsePlaceholder}
                    className="w-full h-64 bg-normal border border-normal rounded-lg p-3 text-xs text-strong placeholder-assistive focus:outline-none focus:ring-2 focus:ring-primary leading-relaxed resize-none"
                  />
                ) : (
                  <div className="w-full h-64 bg-normal border border-normal rounded-lg p-3 text-xs text-strong overflow-y-auto leading-relaxed border-l-2 border-primary">
                    {llmResponse.trim() ? (
                      <ReactMarkdown remarkPlugins={[remarkGfm]} components={MarkdownComponents}>
                        {llmResponse}
                      </ReactMarkdown>
                    ) : (
                      <p className="text-assistive italic text-center mt-20">{t.insightNoContent}</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </ResponsiveModal>

      {/* 4. 분석 보고서 상세 모달 */}
      <ResponsiveModal
        isOpen={Boolean(modalInsight)}
        onClose={() => setModalInsight(null)}
        size="xl"
        title={modalInsight?.title}
        description={
          modalInsight
            ? `${new Date(modalInsight.createdAt).toLocaleDateString(
                locale === "en" ? "en-US" : "ko-KR"
              )} · ${templateLabel(modalInsight.promptTemplate)}`
            : undefined
        }
        footer={
          <Button size="sm" onClick={() => setModalInsight(null)}>
            {t.close}
          </Button>
        }
      >
        {modalInsight && (
          <div className="space-y-5 text-neutral text-xs leading-relaxed">
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold text-assistive uppercase block">
                {t.insightSummaryTitle}
              </span>
              <div className="text-strong border-l-2 border-primary pl-3">
                <ReactMarkdown remarkPlugins={[remarkGfm]} components={MarkdownComponents}>
                  {modalInsight.response}
                </ReactMarkdown>
              </div>
            </div>

            <div className="border-t border-normal/60 pt-4 space-y-1.5">
              <span className="text-[10px] font-bold text-assistive uppercase block">
                {t.insightPromptTitle}
              </span>
              <details className="cursor-pointer group">
                <summary className="text-[11px] text-assistive hover:text-neutral outline-none select-none">
                  {t.insightPromptSourceFolding}
                </summary>
                <pre className="mt-2 p-3 bg-alternative/40 border border-normal rounded-lg text-[11px] font-mono text-assistive whitespace-pre-wrap select-all">
                  {modalInsight.generatedPrompt}
                </pre>
              </details>
            </div>
          </div>
        )}
      </ResponsiveModal>

      {/* 5. 삭제 확인 다이얼로그 */}
      <ConfirmDialog
        isOpen={Boolean(deleteTargetId)}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={() => void handleConfirmDelete()}
        title={t.insightDeleteTitle}
        message={t.insightDeleteConfirm}
        confirmText={t.insightDeleteReport}
        cancelText={t.buttonCancel}
        tone="danger"
        loading={deleting}
      />
    </div>
  );
}
