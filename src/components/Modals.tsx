import { useState } from 'react';
import {
  X,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Wrench,
  Flame,
  Save,
  Trash2,
  FolderOpen,
  History,
  Activity,
} from 'lucide-react';
import type {
  BoardComponent,
  FaultReport,
  IncidentLogEntry,
  SavedWorkbench,
  SimulationSnapshot,
} from '../types';
import { formatSI, getSolverFamily, SOLVER_FAMILY_LABELS_AR } from '../engine/pinMap';
import { ToolHelpButton } from './ToolHelpTip';

/* === STRICT BEGINNER GUARD RISK REPORT MODAL === */
interface RiskProps {
  open: boolean;
  faults: FaultReport[];
  onClose: () => void;
  onOpenDiagnostics: () => void;
  onTriggerDisaster: () => void;
}

export function RiskReportModal({
  open,
  faults,
  onClose,
  onOpenDiagnostics,
  onTriggerDisaster,
}: RiskProps) {
  if (!open) return null;
  const criticals = faults.filter((f) => f.severity === 'critical');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#161B22] border border-red-200 dark:border-red-900 shadow-2xl overflow-hidden">
        <div className="p-5 bg-red-50 dark:bg-red-950/50 border-b border-red-100 dark:border-red-900/60 flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <h2 className="text-base sm:text-lg font-extrabold font-display text-red-950 dark:text-red-100">
              تقرير مخاطر — وضع المبتدئ الصارم
            </h2>
            <p className="text-xs text-red-800 dark:text-red-200 mt-0.5">
              تم منع التشغيل التلقائي لوجود {criticals.length} خطأ كهربائي فادح قد يُتلف الدائرة.
            </p>
          </div>
        </div>

        <div className="p-5 max-h-[48vh] overflow-y-auto space-y-3">
          {criticals.map((f) => (
            <div
              key={f.id}
              className="p-3.5 rounded-2xl border border-red-200/80 dark:border-red-900/60 bg-white dark:bg-[#0D1015] space-y-1.5"
            >
              <div className="text-sm font-bold text-red-700 dark:text-red-300">
                {f.titleAr}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {f.rootCauseAr}
              </p>
              <div
                dir="ltr"
                className="text-[11px] font-mono tabular-nums px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-left"
              >
                {f.mathFormulaAr}
              </div>
              <p className="text-xs text-emerald-700 dark:text-emerald-300 font-medium">
                طريقة الإصلاح: {f.fixAr}
              </p>
            </div>
          ))}
        </div>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row gap-2">
          <button
            onClick={onClose}
            className="flex-1 min-h-[42px] px-4 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold"
          >
            إصلاح الدائرة أولاً
          </button>
          <button
            onClick={() => {
              onClose();
              onOpenDiagnostics();
            }}
            className="min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold"
          >
            التشخيص الكامل
          </button>
          <div className="flex items-center gap-1.5">
            <button
              onClick={onTriggerDisaster}
              className="min-h-[42px] px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Flame className="w-4 h-4" />
              محاكاة الكارثة
            </button>
            <ToolHelpButton toolId="guard_disaster" placement="top" />
          </div>
        </div>
      </div>
    </div>
  );
}

/* === DIAGNOSTICS & INCIDENT LOG DRAWER === */
interface DiagProps {
  open: boolean;
  onClose: () => void;
  components: BoardComponent[];
  snapshot: SimulationSnapshot;
  incidents: IncidentLogEntry[];
  strictGuard: boolean;
  onToggleStrictGuard: () => void;
  onRepairComponent: (uid: string) => void;
  onRepairAll: () => void;
  onClearIncidents: () => void;
}

export function DiagnosticsDrawer({
  open,
  onClose,
  components,
  snapshot,
  incidents,
  strictGuard,
  onToggleStrictGuard,
  onRepairComponent,
  onRepairAll,
  onClearIncidents,
}: DiagProps) {
  const [tab, setTab] = useState<'diag' | 'log'>('diag');
  if (!open) return null;

  const hasDamaged = components.some(
    (c) => c.damage?.burned || c.damage?.exploded || c.damage?.fuseBlown
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-sm">
      <div className="w-full sm:w-[92vw] sm:max-w-3xl h-[86vh] sm:h-[80vh] bg-white dark:bg-[#161B22] rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-700 shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <h2 className="text-base sm:text-lg font-bold font-display text-slate-900 dark:text-slate-100">
              التشخيص وسجل الأعطال
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {hasDamaged && (
              <button
                onClick={onRepairAll}
                className="min-h-[36px] px-3 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Wrench className="w-3.5 h-3.5" />
                استبدال التالف
              </button>
            )}
            <button
              onClick={onClose}
              aria-label="إغلاق"
              className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Mode bar */}
        <div className="px-5 py-2.5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70 dark:bg-[#0D1015]/50">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/80 dark:bg-slate-800">
            <button
              onClick={() => setTab('diag')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
                tab === 'diag'
                  ? 'bg-white dark:bg-[#161B22] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              التشخيص الحالي ({snapshot.faults.length})
            </button>
            <ToolHelpButton toolId="diagnostics" placement="bottom" />
            <button
              onClick={() => setTab('log')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
                tab === 'log'
                  ? 'bg-white dark:bg-[#161B22] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              سجل الأعطال ({incidents.length})
            </button>
            <ToolHelpButton toolId="incident_log" placement="bottom" />
          </div>

          <div className="flex items-center gap-1.5">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={strictGuard}
                onChange={onToggleStrictGuard}
                className="w-4 h-4 accent-[#C2521D]"
              />
              وضع المبتدئ الصارم
            </label>
            <ToolHelpButton toolId="guard_disaster" placement="bottom" />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {tab === 'diag' ? (
            <>
              {/* Numeric Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <div className="text-slate-500 dark:text-slate-400">جهد المصدر</div>
                  <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                    {snapshot.supplyVoltageV.toFixed(1)} V
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <div className="text-slate-500 dark:text-slate-400">التيار الكلي</div>
                  <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                    {formatSI(snapshot.totalCurrentA, 'A')}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <div className="text-slate-500 dark:text-slate-400">القدرة الكلية</div>
                  <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                    {formatSI(snapshot.totalPowerW, 'W')}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <div className="text-slate-500 dark:text-slate-400">العقد الكهربائية</div>
                  <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                    {snapshot.nodeCount}
                  </div>
                </div>
              </div>

              {/* Faults / Safety Audit */}
              <div className="space-y-2.5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  نتائج فحص الأمان والفيزياء
                </h3>
                {snapshot.faults.length === 0 ? (
                  <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-emerald-900 dark:text-emerald-200 text-xs flex items-center gap-2 font-semibold">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    جميع الفحوصات الكهربائية والحرارية والقطبية سليمة تماماً.
                  </div>
                ) : (
                  snapshot.faults.map((f) => (
                    <div
                      key={f.id}
                      className={`p-3.5 rounded-2xl border text-xs space-y-1.5 ${
                        f.severity === 'critical'
                          ? 'bg-red-50/70 dark:bg-red-950/30 border-red-200 dark:border-red-900'
                          : f.severity === 'warning'
                          ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900'
                          : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-bold text-slate-900 dark:text-slate-100">
                        <div className="flex items-center gap-2 min-w-0">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-red-600 dark:text-red-400" />
                          <span className="truncate">{f.titleAr}</span>
                        </div>
                        {f.componentUid &&
                          components.some(
                            (c) =>
                              c.uid === f.componentUid &&
                              (c.damage?.burned ||
                                c.damage?.exploded ||
                                c.damage?.fuseBlown ||
                                c.damage?.bulged)
                          ) && (
                          <button
                            type="button"
                            onClick={() => onRepairComponent(f.componentUid!)}
                            className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10.5px] font-bold flex items-center gap-1 shrink-0 whitespace-nowrap"
                          >
                            <Wrench className="w-3 h-3" />
                            استبدال
                          </button>
                        )}
                      </div>
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{f.rootCauseAr}</p>
                      {(f.measuredV !== undefined || f.measuredI !== undefined || f.measuredP !== undefined || f.ratedLimit) && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5 font-mono text-[10.5px] tabular-nums" dir="ltr">
                          {f.measuredV !== undefined && (
                            <span className="px-2 py-0.5 rounded-md bg-white/80 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200">
                              V: {f.measuredV.toFixed(2)}V
                            </span>
                          )}
                          {f.measuredI !== undefined && (
                            <span className="px-2 py-0.5 rounded-md bg-white/80 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200">
                              I: {formatSI(f.measuredI, 'A')}
                            </span>
                          )}
                          {f.measuredP !== undefined && (
                            <span className="px-2 py-0.5 rounded-md bg-white/80 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200">
                              P: {formatSI(f.measuredP, 'W')}
                            </span>
                          )}
                          {f.ratedLimit && (
                            <span className="px-2 py-0.5 rounded-md bg-red-100 dark:bg-red-950/60 border border-red-200 dark:border-red-900 text-red-800 dark:text-red-300">
                              Limit: {f.ratedLimit}
                            </span>
                          )}
                        </div>
                      )}
                      <div dir="ltr" className="font-mono text-[11px] tabular-nums text-left text-slate-800 dark:text-slate-200 pt-1">
                        {f.mathFormulaAr}
                      </div>
                      <p className="text-emerald-700 dark:text-emerald-300 font-medium pt-0.5">
                        الحل: {f.fixAr}
                      </p>
                    </div>
                  ))
                )}
              </div>

              {/* Per-component readings table */}
              {components.length > 0 && (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      القراءات الفيزيائية لكل مكون
                    </h3>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      تم ربط{' '}
                      {components.filter((c) => {
                        const fam = snapshot.telemetry[c.uid]?.solverFamily ?? getSolverFamily(c.category);
                        return Boolean(SOLVER_FAMILY_LABELS_AR[fam]);
                      }).length}
                      /{components.length} مكون بعائلات الـ Solver
                    </span>
                  </div>
                  <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                    <table className="w-full text-xs text-right">
                      <thead className="bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400">
                        <tr>
                          <th className="py-2.5 px-3 font-semibold">المكون</th>
                          <th className="py-2.5 px-3 font-semibold">العائلة الفيزيائية (Solver)</th>
                          <th className="py-2.5 px-3 font-semibold">الجهد (V)</th>
                          <th className="py-2.5 px-3 font-semibold">التيار (I)</th>
                          <th className="py-2.5 px-3 font-semibold">القدرة (P)</th>
                          <th className="py-2.5 px-3 font-semibold">الحرارة</th>
                          <th className="py-2.5 px-3 font-semibold">الحالة</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono tabular-nums">
                        {components.map((c) => {
                          const t = snapshot.telemetry[c.uid];
                          const dmg = Boolean(c.damage?.burned || c.damage?.exploded || c.damage?.fuseBlown);
                          const fam = t?.solverFamily ?? getSolverFamily(c.category);
                          return (
                            <tr key={c.uid} className={`text-slate-800 dark:text-slate-200 ${dmg ? 'bg-red-50/60 dark:bg-red-950/20' : ''}`}>
                              <td className="py-2 px-3 font-sans font-semibold">{c.code}</td>
                              <td className="py-2 px-3 font-sans text-[10.5px] text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                                ✓ {SOLVER_FAMILY_LABELS_AR[fam]}
                              </td>
                              <td className="py-2 px-3">{(t?.voltageAcross ?? 0).toFixed(2)}V</td>
                              <td className="py-2 px-3">{formatSI(t?.currentA ?? 0, 'A')}</td>
                              <td className="py-2 px-3">{formatSI(t?.powerW ?? 0, 'W')}</td>
                              <td className={`py-2 px-3 font-bold ${(t?.tempC ?? 25) >= 65 ? 'text-red-600 dark:text-red-400' : ''}`}>
                                {Math.round(t?.tempC ?? 25)}°C
                              </td>
                              <td className="py-2 px-3 font-sans">
                                <div className="flex items-center gap-2">
                                  <span>{t?.statusLabelAr ?? 'جاهز'}</span>
                                  {dmg && (
                                    <button
                                      type="button"
                                      onClick={() => onRepairComponent(c.uid)}
                                      className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold hover:bg-emerald-700"
                                    >
                                      إصلاح
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  سجل الأعطال الكهربائية والحوادث المسجلة في هذه الجلسة
                </span>
                {incidents.length > 0 && (
                  <button
                    onClick={onClearIncidents}
                    className="text-xs text-red-600 dark:text-red-400 hover:underline"
                  >
                    مسح السجل
                  </button>
                )}
              </div>
              {incidents.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                  لا توجد أعطال مسجلة حتى الآن.
                </div>
              ) : (
                incidents.map((inc) => (
                  <div
                    key={inc.id}
                    className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0D1015] text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      <span className="font-sans font-bold text-red-600 dark:text-red-400">
                        {inc.componentLabel} · {inc.titleAr}
                      </span>
                      <span>{inc.timeLabel}</span>
                    </div>
                    <p className="text-slate-700 dark:text-slate-300">{inc.rootCauseAr}</p>
                    <div dir="ltr" className="font-mono text-[11px] tabular-nums text-left text-slate-600 dark:text-slate-400">
                      {inc.mathFormulaAr}
                    </div>
                    <p className="text-emerald-700 dark:text-emerald-300 font-medium">
                      الإصلاح: {inc.fixAr}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* === SAVE / LOAD MODAL === */
interface SaveProps {
  open: boolean;
  onClose: () => void;
  saves: SavedWorkbench[];
  onSaveCurrent: (name: string) => void;
  onLoadSave: (save: SavedWorkbench) => void;
  onDeleteSave: (id: string) => void;
  onClearBoard: () => void;
}

export function SaveLoadModal({
  open,
  onClose,
  saves,
  onSaveCurrent,
  onLoadSave,
  onDeleteSave,
  onClearBoard,
}: SaveProps) {
  const [name, setName] = useState('مشروعي الجديد');
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#161B22] border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-bold font-display text-slate-900 dark:text-slate-100">
            حفظ وإدارة اللوحات
          </h2>
          <button
            onClick={onClose}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex gap-2">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="اسم الدائرة..."
              className="flex-1 h-10 px-3 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
            />
            <button
              onClick={() => {
                if (name.trim()) {
                  onSaveCurrent(name.trim());
                  setName('');
                }
              }}
              className="h-10 px-4 rounded-xl bg-[#C2521D] hover:bg-[#A94315] text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
            >
              <Save className="w-4 h-4" />
              حفظ
            </button>
          </div>

          <div className="space-y-2 max-h-56 overflow-y-auto">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              اللوحات المحفوظة محلياً ({saves.length})
            </div>
            {saves.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">لا توجد دوائر محفوظة بعد.</p>
            ) : (
              saves.map((s) => (
                <div
                  key={s.id}
                  className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                      {s.name}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      {s.components.length} مكونات · {s.wires.length} أسلاك
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => {
                        onLoadSave(s);
                        onClose();
                      }}
                      className="h-8 px-2.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold flex items-center gap-1"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      فتح
                    </button>
                    <button
                      onClick={() => onDeleteSave(s.id)}
                      aria-label="حذف"
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <button
            onClick={() => {
              onClearBoard();
              onClose();
            }}
            className="w-full min-h-[40px] rounded-xl border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 text-xs font-semibold hover:bg-red-50 dark:hover:bg-red-950/30"
          >
            مسح اللوحة الحالية والبدء من جديد
          </button>
        </div>
      </div>
    </div>
  );
}
