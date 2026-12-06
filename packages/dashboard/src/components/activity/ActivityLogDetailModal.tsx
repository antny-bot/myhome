import React from "react";
import { Activity } from "lucide-react";
import { ResponsiveModal } from "../ui/ResponsiveModal";
import { Button } from "../ui/Button";

interface ActivityLogDetailModalProps {
  payload: string | null;
  onClose: () => void;
}

export function ActivityLogDetailModal({ payload, onClose }: ActivityLogDetailModalProps) {
  const formattedPayload = React.useMemo(() => {
    if (payload === null) return "";
    try {
      const parsed = JSON.parse(payload);
      return JSON.stringify(parsed, null, 2);
    } catch {
      return payload;
    }
  }, [payload]);

  return (
    <ResponsiveModal
      isOpen={payload !== null}
      onClose={onClose}
      title="상세 페이로드 데이터 (JSON)"
      size="lg"
      footer={
        <div className="flex justify-end w-full">
          <Button variant="primary" size="sm" onClick={onClose}>
            닫기
          </Button>
        </div>
      }
    >
      <div className="p-4 rounded-xl border border-normal bg-alternative/40 font-mono text-[11px] text-strong leading-relaxed whitespace-pre-wrap select-all max-h-[60vh] overflow-y-auto">
        {formattedPayload}
      </div>
    </ResponsiveModal>
  );
}
