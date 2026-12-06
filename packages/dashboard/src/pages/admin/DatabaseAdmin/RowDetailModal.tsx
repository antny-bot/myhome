import React, { useState } from "react";
import { Check, Copy, Eye } from "lucide-react";
import { classNames } from "../../../lib/format.js";
import { ResponsiveModal, Button } from "../../../components/ui/index.js";

interface RowDetailModalProps {
  selectedRowDetail: Record<string, any> | null;
  onClose: () => void;
}

export function RowDetailModal({ selectedRowDetail, onClose }: RowDetailModalProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopyText = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const copyEntireJson = () => {
    if (!selectedRowDetail) return;
    handleCopyText("all", JSON.stringify(selectedRowDetail, null, 2));
  };

  return (
    <ResponsiveModal
      isOpen={Boolean(selectedRowDetail)}
      onClose={onClose}
      title="행 상세 데이터"
      size="lg"
      footer={
        <div className="flex items-center justify-between w-full gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={copyEntireJson}
            leftIcon={copiedKey === "all" ? Check : Copy}
          >
            {copiedKey === "all" ? "복사됨" : "JSON 복사"}
          </Button>
          <Button variant="primary" size="sm" onClick={onClose}>
            닫기
          </Button>
        </div>
      }
    >
      {selectedRowDetail && (
        <div className="border border-normal rounded-xl overflow-hidden divide-y divide-normal/40 max-h-[60vh] overflow-y-auto">
          {Object.entries(selectedRowDetail).map(([colName, val]) => {
            const valStr = val === null || val === undefined ? "" : String(val);
            const isNull = val === null || val === undefined;

            return (
              <div
                key={colName}
                className="grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-1 sm:gap-4 p-3 hover:bg-alternative/30 items-start transition-colors"
              >
                <span className="text-xs font-bold text-neutral font-mono select-all">{colName}</span>
                <div className="flex items-start justify-between gap-2 min-w-0">
                  <span
                    className={classNames(
                      "text-xs font-mono break-all select-all",
                      isNull ? "text-assistive italic" : "text-strong font-semibold"
                    )}
                  >
                    {isNull ? "NULL" : valStr}
                  </span>
                  {!isNull && (
                    <button
                      type="button"
                      onClick={() => handleCopyText(colName, valStr)}
                      className="p-1 rounded text-neutral hover:text-primary hover:bg-alternative shrink-0 transition-colors"
                      title="값 복사"
                    >
                      {copiedKey === colName ? (
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </ResponsiveModal>
  );
}
