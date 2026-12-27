import { useState } from 'react';
import {
  Play,
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  RotateCcw,
  ChevronLeft,
  Zap,
} from 'lucide-react';
import { PRESET_CIRCUITS } from '../data/presets';
import { PSU_STAGES } from '../data/psuLab';
import type { PresetCircuit } from '../types';

interface Props {
  onLoadPreset: (preset: PresetCircuit) => void;
}

export function CircuitsView({ onLoadPreset }: Props) {
  const [subTab, setSubTab] = useState<'presets' | 'psu'>('psu');
  const [selectedPresetId, setSelectedPresetId] = useState<string>(PRESET_CIRCUITS[0].id);

  // Interactive PSU Assembly Lab state
  const [installedIds, setInstalledIds] = useState<string[]>(['ac-fuse', 'earth-pe', 'transformer']);
  const [reversedIds, setReversedIds] = useState<string[]>([]);
  const [activeStageId, setActiveStageId] = useState<string>(PSU_STAGES[0].id);

  const selectedPreset = PRESET_CIRCUITS.find((p) => p.id === selectedPresetId) ?? PRESET_CIRCUITS[0];
  const activeStage = PSU_STAGES.find((s) => s.id === activeStageId) ?? PSU_STAGES[0];

  const toggleStage = (id: string) => {
    setActiveStageId(id);
    setInstalledIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleReverse = (id: string) => {
    setReversedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  // Strict PSU Lab safety & order validation
  const missingFuse = !installedIds.includes('ac-fuse');
  const missingEarth = !installedIds.includes('earth-pe');
  const missingXfmr = !installedIds.includes('transformer');
  const missingBridge = !installedIds.includes('bridge');
  const missingCap = !installedIds.includes('filter-cap');
  const missingReg = !installedIds.includes('regulator');
  const missingDecouple = !installedIds.includes('decoupling');
  const anyReversed = reversedIds.some((id) => installedIds.includes(id));

  const psuIssues: { severity: 'critical' | 'warning'; text: string }[] = [];
  if (missingFuse) psuIssues.push({ severity: 'critical', text: 'غياب الفيوز: خطر حريق وتلف فوري عند أي قصر على دخل 220V.' });
  if (missingEarth) psuIssues.push({ severity: 'critical', text: 'غياب التأريض الأرضي PE: خطر صعق كهربائي عند تماس الهيكل.' });
  if (missingXfmr && (installedIds.includes('bridge') || installedIds.includes('filter-cap') || installedIds.includes('regulator'))) {
    psuIssues.push({ severity: 'critical', text: 'ترتيب كارثي: توصيل القنطرة/المكثفات مباشرة بـ 220V دون محول خافض يؤدي لانفجار فوري!' });
  }
  if (missingBridge && installedIds.includes('filter-cap')) {
    psuIssues.push({ severity: 'critical', text: 'خطأ قاتل: تيار AC مباشر على المكثف الإلكتروليتي يسبب غليانه وانفجاره.' });
  }
  reversedIds.forEach((rid) => {
    if (!installedIds.includes(rid)) return;
    const st = PSU_STAGES.find((s) => s.id === rid);
    if (st?.ifReversedAr) {
      psuIssues.push({ severity: 'critical', text: `${st.shortTitleAr}: ${st.ifReversedAr}` });
    }
  });
  if (missingCap && installedIds.includes('regulator')) {
    psuIssues.push({ severity: 'warning', text: 'غياب مكثف التنعيم 2200µF: تموّج Ripple عنيف يمنع المنظم من التثبيت.' });
  }
  if (missingDecouple && installedIds.includes('regulator')) {
    psuIssues.push({ severity: 'warning', text: 'غياب مكثف 100nF: قد يتذبذب المنظم عند الترددات العالية.' });
  }
  if (missingReg && installedIds.includes('output-load')) {
    psuIssues.push({ severity: 'warning', text: 'غياب المنظم 7812: الخرج غير منظم (~20V) وقد يحرق الأحمال.' });
  }

  const psuAllInstalled = PSU_STAGES.every((s) => installedIds.includes(s.id));
  const psuSafe = psuIssues.filter((i) => i.severity === 'critical').length === 0;
  const fullPsuPreset = PRESET_CIRCUITS.find((p) => p.id === 'bench-psu-complete')!;

  return (
    <div className="h-full overflow-y-auto bg-[#F3F4F6] dark:bg-[#0D1015]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-6 pb-20">
        {/* Top intro & segmented switcher */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-display text-slate-900 dark:text-slate-100 leading-tight">
              الدوائر والمختبر التعليمي
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              مشاريع جاهزة مشروحة خطوة بخطوة ومختبر تجميع باور سبلاي صارم
            </p>
          </div>
          <div className="inline-flex items-center p-1 rounded-xl bg-slate-200/80 dark:bg-slate-800 self-start">
            <button
              onClick={() => setSubTab('psu')}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
                subTab === 'psu'
                  ? 'bg-white dark:bg-[#161B22] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              مختبر الباور سبلاي
            </button>
            <button
              onClick={() => setSubTab('presets')}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
                subTab === 'presets'
                  ? 'bg-white dark:bg-[#161B22] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              الدوائر الجاهزة ({PRESET_CIRCUITS.length})
            </button>
          </div>
        </div>

        {/* === PSU ASSEMBLY LAB === */}
        {subTab === 'psu' && (
          <div className="space-y-5">
            {/* Signal Flow Strip */}
            <div className="rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-base sm:text-lg font-bold font-display text-slate-900 dark:text-slate-100">
                    مسار تجميع Bench PSU (220V AC → 12.0V DC)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    المراحل المركّبة: {installedIds.length} / {PSU_STAGES.length} · انقر على أي مرحلة لتركيبها أو فحصها
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setInstalledIds(PSU_STAGES.map((s) => s.id));
                      setReversedIds([]);
                    }}
                    className="min-h-[38px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
                  >
                    تركيب الكل
                  </button>
                  <button
                    onClick={() => {
                      setInstalledIds([]);
                      setReversedIds([]);
                    }}
                    className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-semibold flex items-center gap-1 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    تصفير
                  </button>
                  <button
                    onClick={() => onLoadPreset(fullPsuPreset)}
                    className="min-h-[38px] px-4 rounded-xl bg-[#C2521D] hover:bg-[#A94315] text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shadow-sm"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    فتح على اللوحة
                  </button>
                </div>
              </div>

              {/* Horizontal ordered block diagram */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-2">
                {PSU_STAGES.map((st, idx) => {
                  const installed = installedIds.includes(st.id);
                  const reversed = reversedIds.includes(st.id) && installed;
                  const active = activeStageId === st.id;
                  return (
                    <div key={st.id} className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => toggleStage(st.id)}
                        className={`w-[122px] p-2.5 rounded-xl border text-right transition-all ${
                          reversed
                            ? 'bg-red-50 dark:bg-red-950/40 border-red-400 text-red-900 dark:text-red-200'
                            : installed
                            ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-400/70 text-slate-900 dark:text-slate-100'
                            : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 opacity-80'
                        } ${active ? 'ring-2 ring-[#C2521D]/60' : ''}`}
                      >
                        <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                          <span>0{st.order}</span>
                          <span className="font-sans font-bold">
                            {reversed ? 'معكوس!' : installed ? 'مركّب' : 'ناقص'}
                          </span>
                        </div>
                        <div className="text-xs font-bold mt-1 truncate">{st.shortTitleAr}</div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 truncate font-mono">
                          {st.componentCode}
                        </div>
                      </button>
                      {idx < PSU_STAGES.length - 1 && (
                        <ChevronLeft className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0" />
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Overall safety verdict */}
              <div
                className={`mt-4 p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${
                  !psuSafe
                    ? 'bg-red-50 dark:bg-red-950/35 border-red-200 dark:border-red-900 text-red-900 dark:text-red-200'
                    : psuIssues.length > 0
                    ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900 text-amber-900 dark:text-amber-200'
                    : psuAllInstalled
                    ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-900 dark:text-emerald-200'
                    : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 font-bold">
                  {!psuSafe ? (
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                  ) : psuIssues.length > 0 ? (
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  )}
                  <span>
                    {!psuSafe
                      ? `فشل فحص الأمان: يوجد ${psuIssues.filter((i) => i.severity === 'critical').length} خطأ فادح يمنع التشغيل!`
                      : psuAllInstalled && !anyReversed
                      ? 'الباور سبلاي مكتمل وآمن — الخرج المستقر 12.0V DC جاهز للاختبار'
                      : 'استمر في تركيب جميع المراحل الثماني بالترتيب الصحيح'}
                  </span>
                </div>
                <span className="font-mono tabular-nums text-[11px] opacity-80">
                  {psuAllInstalled && psuSafe ? 'OUT: 12.0V ± 0.05V' : 'STATUS: CHECKING'}
                </span>
              </div>
            </div>

            {/* Stage Inspector + Active Hazards */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      المرحلة 0{activeStage.order} · {activeStage.componentCode}
                    </div>
                    <h3 className="text-lg font-bold font-display text-slate-900 dark:text-slate-100 mt-0.5">
                      {activeStage.titleAr}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    {activeStage.polarized && installedIds.includes(activeStage.id) && (
                      <button
                        onClick={() => toggleReverse(activeStage.id)}
                        className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold border transition-colors ${
                          reversedIds.includes(activeStage.id)
                            ? 'bg-red-600 text-white border-red-600'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {reversedIds.includes(activeStage.id) ? 'إعادة القطبية الصحيحة' : 'جرّب عكس القطبية'}
                      </button>
                    )}
                    <button
                      onClick={() => toggleStage(activeStage.id)}
                      className={`min-h-[36px] px-3.5 rounded-xl text-xs font-bold ${
                        installedIds.includes(activeStage.id)
                          ? 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                          : 'bg-[#C2521D] text-white'
                      }`}
                    >
                      {installedIds.includes(activeStage.id) ? 'إزالة للاختبار' : 'تركيب المرحلة'}
                    </button>
                  </div>
                </div>

                <div className="space-y-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  <div>
                    <div className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">وظيفة المرحلة</div>
                    <p>{activeStage.roleAr}</p>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">لماذا لا يمكن الاستغناء عنها؟</div>
                    <p>{activeStage.whyEssentialAr}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                    <span className="text-xs text-slate-500 dark:text-slate-400">المعادلة الفيزيائية</span>
                    <span className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums" dir="ltr">
                      {activeStage.keyFormula}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-red-50/70 dark:bg-red-950/25 border border-red-200/70 dark:border-red-900/60 text-xs text-red-900 dark:text-red-200">
                    <strong className="font-bold">ماذا يحدث عند غيابها؟ </strong>
                    {activeStage.ifMissingAr}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 p-5 flex flex-col">
                <h3 className="text-base font-bold font-display text-slate-900 dark:text-slate-100 mb-3">
                  تقرير الفحص الصارم للمرحلة
                </h3>
                {psuIssues.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center py-8 text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="w-10 h-10 mb-2 opacity-80" />
                    <p className="text-sm font-bold">لا توجد أخطاء في التركيب الحالي</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      اضغط "فتح على اللوحة" لمشاهدة الدائرة تعمل فعلياً.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5 flex-1 overflow-y-auto">
                    {psuIssues.map((iss, i) => (
                      <div
                        key={i}
                        className={`p-3 rounded-xl border text-xs leading-relaxed ${
                          iss.severity === 'critical'
                            ? 'bg-red-50 dark:bg-red-950/35 border-red-200 dark:border-red-900 text-red-900 dark:text-red-200'
                            : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900 text-amber-900 dark:text-amber-200'
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                          <span>{iss.text}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* === PRESET CIRCUITS TAB === */}
        {subTab === 'presets' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-5 space-y-2.5">
              {PRESET_CIRCUITS.map((preset) => {
                const selected = preset.id === selectedPresetId;
                return (
                  <button
                    key={preset.id}
                    onClick={() => setSelectedPresetId(preset.id)}
                    className={`w-full text-right p-4 rounded-2xl border transition-all ${
                      selected
                        ? 'bg-white dark:bg-[#161B22] border-[#C2521D] shadow-sm'
                        : 'bg-white/70 dark:bg-[#161B22]/70 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className={preset.isFaultLab ? 'text-red-600 dark:text-red-400 font-bold' : 'font-medium'}>
                        {preset.difficulty}
                      </span>
                      <span className="tabular-nums font-mono">{preset.components.length} مكونات</span>
                    </div>
                    <h3 className="text-sm sm:text-base font-bold font-display text-slate-900 dark:text-slate-100 mt-1">
                      {preset.titleAr}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {preset.subtitleAr}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-2xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5 sticky top-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {selectedPreset.difficulty} · {selectedPreset.bom.length} قطع في القائمة
                    </div>
                    <h2 className="text-xl font-bold font-display text-slate-900 dark:text-slate-100 mt-0.5">
                      {selectedPreset.titleAr}
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                      {selectedPreset.goalAr}
                    </p>
                  </div>
                  <button
                    onClick={() => onLoadPreset(selectedPreset)}
                    className="min-h-[44px] px-5 rounded-xl bg-[#C2521D] hover:bg-[#A94315] text-white text-sm font-bold flex items-center justify-center gap-2 whitespace-nowrap shrink-0 shadow-sm transition-colors"
                  >
                    <Zap className="w-4 h-4" />
                    تحميل على اللوحة
                  </button>
                </div>

                {selectedPreset.warningAr && (
                  <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/35 border border-red-200 dark:border-red-900 text-xs text-red-900 dark:text-red-200 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{selectedPreset.warningAr}</span>
                  </div>
                )}

                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-2">
                    خطوات الفهم والتوصيل
                  </h3>
                  <ol className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                    {selectedPreset.stepsAr.map((step, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span className="w-5 h-5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-mono font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                          {i + 1}
                        </span>
                        <span className="leading-relaxed">{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-2.5">
                    قائمة القطع (BOM)
                  </h3>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                    {selectedPreset.bom.map((item, i) => (
                      <div key={i} className="py-2 flex items-center justify-between gap-3">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {item.nameAr}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                          ×{item.qty} · {item.spec}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
