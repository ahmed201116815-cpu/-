import { CheckCircle2, Plus, Sparkles, X } from 'lucide-react';
import type { BoardComponent } from '../types';
import { getComponentQuickGuide, type MissingPartSuggestion } from '../engine/circuitAdvisor';
import { PartThumbnail } from './RealisticPartSVG';

interface Props {
  comp: BoardComponent;
  catalogEntry?: { descriptionAr?: string; keySpec?: string };
  missingItems: MissingPartSuggestion[];
  addedAny: boolean;
  offsetForBanner?: boolean;
  onAddMissing: (catalogId: string, suggestionId: string) => void;
  onDismiss: () => void;
}

/**
 * Compact floating card shown ONLY when a user places a component on the board:
 * explains what it is, how to run it, and lists ONLY the missing parts THIS component needs
 * with 1-click "+ أضف" buttons that add once and never repeat.
 */
export function ComponentGuideToast({
  comp,
  catalogEntry,
  missingItems,
  addedAny,
  offsetForBanner = false,
  onAddMissing,
  onDismiss,
}: Props) {
  const guide = getComponentQuickGuide({
    category: comp.category,
    nameAr: comp.nameAr,
    descriptionAr: catalogEntry?.descriptionAr,
    keySpec: catalogEntry?.keySpec,
  });

  return (
    <div
      data-interactive="true"
      className={`fixed ${
        offsetForBanner ? 'top-[122px]' : 'top-16'
      } right-2.5 sm:right-4 z-40 w-[312px] max-w-[92vw] rounded-2xl bg-white/95 dark:bg-[#161B22]/95 backdrop-blur-md border border-[#C2521D]/40 shadow-2xl p-3 space-y-2.5 transition-all`}
    >
      <div className="flex items-start gap-2.5">
        <div className="w-11 h-9 rounded-lg bg-[#FAF8F4] dark:bg-[#0D1015] border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
          <PartThumbnail
            entry={{
              id: comp.uid,
              code: comp.code,
              nameAr: comp.nameAr,
              category: comp.category,
              value: comp.value,
              valueLabel: comp.valueLabel,
              unit: comp.unit,
              voltageRating: comp.voltageRating,
              forwardVoltage: comp.forwardVoltage,
              zenerVoltage: comp.zenerVoltage,
              vOut: comp.vOut,
              isElectrolytic: comp.isElectrolytic,
              colorVariant: comp.colorVariant,
              packageType: comp.packageType,
              variant: comp.variant,
              rgbColor: comp.rgbColor,
              pinCount: comp.pinCount,
              waveform: comp.waveform,
              switchClosed: comp.switchClosed,
              potRatio: comp.potRatio,
            }}
            sizeClass="w-10 h-8"
          />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1 text-[10px] font-bold text-[#C2521D]">
            <Sparkles className="w-3 h-3" />
            <span>دليل المكوّن اللي ضفته</span>
          </div>
          <div className="text-xs font-extrabold text-slate-900 dark:text-slate-100 truncate">
            {comp.nameAr}
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="إغلاق"
          className="w-6 h-6 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="text-[11px] leading-relaxed text-slate-700 dark:text-slate-200 space-y-1">
        <div>
          <span className="font-bold text-sky-700 dark:text-sky-300">بتاع إيه: </span>
          {guide.whatIsIt}
        </div>
        <div>
          <span className="font-bold text-emerald-700 dark:text-emerald-300">أشغّله إزاي: </span>
          {guide.howToRun}
        </div>
        <div>
          <span className="font-bold text-amber-700 dark:text-amber-300">بيشتغل مع: </span>
          {guide.neededWith}
        </div>
      </div>

      {missingItems.length > 0 ? (
        <div className="pt-2 border-t border-slate-200 dark:border-slate-700/80 space-y-1.5">
          <div className="text-[10.5px] font-extrabold text-rose-700 dark:text-rose-300">
            ناقصه عشان يشتغل صح ({missingItems.length}):
          </div>
          {missingItems.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 dark:bg-[#0D1117] border border-slate-200/80 dark:border-slate-800"
            >
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-slate-900 dark:text-slate-100 truncate">
                  {item.labelAr}
                </div>
                <div className="text-[10px] text-slate-600 dark:text-slate-400 leading-snug">
                  {item.reasonAr}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onAddMissing(item.catalogId, item.id)}
                className="px-2.5 py-1 rounded-lg bg-[#C2521D] hover:bg-[#A64316] text-white text-[10.5px] font-bold flex items-center gap-1 shrink-0 whitespace-nowrap transition-colors"
              >
                <Plus className="w-3 h-3" />
                إضافة
              </button>
            </div>
          ))}
        </div>
      ) : addedAny ? (
        <div className="pt-2 border-t border-slate-200 dark:border-slate-700/80 flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>تمام! كل المكونات اللي ناقصاه اتضافت.</span>
        </div>
      ) : null}
    </div>
  );
}
