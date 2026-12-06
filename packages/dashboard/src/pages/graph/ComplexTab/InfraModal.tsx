import React from "react";
import { HelpCircle } from "lucide-react";
import { useLocale } from "../../../lib/i18n.js";
import { ResponsiveModal } from "../../../components/ui/ResponsiveModal.js";
import { Button } from "../../../components/ui/Button.js";

interface InfraModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function InfraModal({ isOpen, onClose }: InfraModalProps) {
  const { t } = useLocale();

  return (
    <ResponsiveModal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      title={
        <span className="inline-flex items-center gap-2">
          <HelpCircle size={16} className="text-primary" />
          <span>{t.infraModalTitle}</span>
        </span>
      }
      footer={
        <Button size="sm" onClick={onClose}>
          {t.close || "닫기"}
        </Button>
      }
    >
      <div className="space-y-4 text-xs text-neutral leading-relaxed">
        <p className="bg-alternative/60 p-3 rounded-xl border border-normal text-strong font-medium">
          {t.infraModalIntro}
        </p>

        <div className="space-y-2">
          <h4 className="font-bold text-xs text-primary">
            {t.infraModalFormulaTitle}
          </h4>
          <p>{t.infraModalFormulaDesc}</p>
          <div className="p-2.5 bg-normal rounded-lg border border-normal font-mono text-[11px] text-strong">
            {t.infraModalFormulaMath}
          </div>
        </div>

        <div className="space-y-2">
          <h4 className="font-bold text-xs text-primary">
            {t.infraModalRadiusTitle}
          </h4>
          <p>{t.infraModalRadiusDesc}</p>
          <ul className="list-disc list-inside space-y-1 pl-1 text-[11px]">
            <li>{t.infraModalSubwayDesc}</li>
            <li>{t.infraModalSchoolDesc}</li>
            <li>{t.infraModalHospitalDesc}</li>
            <li>{t.infraModalMartDesc}</li>
            <li>{t.infraModalPharmacyDesc}</li>
            <li>{t.infraModalConvDesc}</li>
            <li>{t.infraModalNaturalDesc}</li>
          </ul>
        </div>

        <div className="space-y-2">
          <h4 className="font-bold text-xs text-primary">
            {t.infraModalWeightTitle}
          </h4>
          <p>{t.infraModalWeightDesc}</p>
          <p className="font-semibold text-strong">{t.infraModalWeightList}</p>
        </div>
      </div>
    </ResponsiveModal>
  );
}
