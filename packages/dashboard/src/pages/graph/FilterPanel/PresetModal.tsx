import { Save } from "lucide-react";
import { useLocale } from "../../../lib/i18n.js";
import { ResponsiveModal } from "../../../components/ui/ResponsiveModal.js";
import { Button } from "../../../components/ui/Button.js";

interface PresetModalProps {
  isOpen: boolean;
  onClose: () => void;
  presetName: string;
  onPresetNameChange: (val: string) => void;
  onSave: () => void;
  errorMessage?: string;
}

export function PresetModal({
  isOpen,
  onClose,
  presetName,
  onPresetNameChange,
  onSave,
  errorMessage,
}: PresetModalProps) {
  const { t } = useLocale();

  return (
    <ResponsiveModal
      isOpen={isOpen}
      onClose={onClose}
      size="sm"
      title={
        <span className="inline-flex items-center gap-1.5">
          <Save size={16} className="text-primary shrink-0" />
          <span>{t.presetModalTitle}</span>
        </span>
      }
      description={t.presetModalDesc}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose}>
            {t.buttonCancel}
          </Button>
          <Button size="sm" onClick={onSave}>
            {t.buttonSave}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-1.5">
        <label className="text-xs text-neutral font-semibold">{t.presetNameLabel}</label>
        <input
          type="text"
          value={presetName}
          onChange={(e) => onPresetNameChange(e.target.value)}
          placeholder={t.presetNamePlaceholder}
          className="w-full bg-normal border border-normal rounded-lg px-3 py-2 text-xs text-strong focus:outline-none focus:ring-1 focus:ring-primary"
          autoFocus
        />
        {errorMessage && (
          <p className="text-xs text-warn mt-1">
            {(t as Record<string, string>)[errorMessage] || errorMessage}
          </p>
        )}
      </div>
    </ResponsiveModal>
  );
}
