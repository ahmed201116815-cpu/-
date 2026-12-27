import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Square,
  Save,
  PlusSquare,
  Spline,
  Undo2,
  Droplets,
} from 'lucide-react';
import type {
  BoardComponent,
  CatalogEntry,
  IncidentLogEntry,
  PresetCircuit,
  SavedWorkbench,
  WireConnection,
} from './types';
import { simulateCircuit } from './engine/physics';
import { CanvasWorkspace } from './components/CanvasWorkspace';
import { CatalogDrawer, UNIQUE_COMPONENT_CATALOG } from './components/CatalogDrawer';
import { CircuitsView } from './components/CircuitsView';
import { ComponentGuideToast } from './components/ComponentGuideToast';
import { getMissingPartsForComponent } from './engine/circuitAdvisor';
import {
  DiagnosticsDrawer,
  RiskReportModal,
  SaveLoadModal,
} from './components/Modals';
import { EnvironmentPanel } from './components/EnvironmentPanel';
import {
  DEFAULT_ENV_STATE,
  applyEnvironmentEffects,
  enableMediumState,
  getMissingMedia,
  type EnvironmentState,
  type MediaDomain,
} from './engine/environment';

const STORAGE_SAVES_KEY = 'electro_lab_saves_v1';
const STORAGE_THEME_KEY = 'electro_lab_theme_v1';
const WIRE_COLORS = ['#DC2626', '#2563EB', '#EA580C', '#16A34A', '#7C3AED', '#1F2937'];

interface HistoryState {
  components: BoardComponent[];
  wires: WireConnection[];
}

function cloneState(components: BoardComponent[], wires: WireConnection[]): HistoryState {
  return {
    components: components.map((c) => ({ ...c, damage: c.damage ? { ...c.damage } : undefined })),
    wires: wires.map((w) => ({ ...w })),
  };
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'board' | 'circuits'>('board');
  const [components, setComponents] = useState<BoardComponent[]>([]);
  const [wires, setWires] = useState<WireConnection[]>([]);
  const [history, setHistory] = useState<HistoryState[]>([]);
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [guideUid, setGuideUid] = useState<string | null>(null);
  const [addedHelperIds, setAddedHelperIds] = useState<string[]>([]);

  const [running, setRunning] = useState(false);
  const [disasterMode, setDisasterMode] = useState(false);
  const [strictGuard, setStrictGuard] = useState(true);
  const [wireMode, setWireMode] = useState(false);
  const [boardLocked, setBoardLocked] = useState(false);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [catalogOpen, setCatalogOpen] = useState(false);
  const [diagOpen, setDiagOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [riskOpen, setRiskOpen] = useState(false);
  const [envOpen, setEnvOpen] = useState(false);
  const [env, setEnv] = useState<EnvironmentState>(DEFAULT_ENV_STATE);
  const [toast, setToast] = useState<string | null>(null);

  const [incidents, setIncidents] = useState<IncidentLogEntry[]>([]);
  const [saves, setSaves] = useState<SavedWorkbench[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_SAVES_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [elapsedSec, setElapsedSec] = useState(0);
  const prevTempsRef = useRef<Record<string, number>>({});
  const wireColorIdxRef = useRef(0);
  const loggedFaultIdsRef = useRef<Set<string>>(new Set());

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem(STORAGE_THEME_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 2400);
  }, []);

  const pushHistory = useCallback((c: BoardComponent[], w: WireConnection[]) => {
    setHistory((prev) => [...prev.slice(-24), cloneState(c, w)]);
  }, []);

  // Simulation snapshot computed strictly from physics engine + physical environment layer
  const snapshot = useMemo(() => {
    const raw = simulateCircuit(components, wires, {
      disasterMode,
      running,
      elapsedSec,
      prevTemps: prevTempsRef.current,
    });
    const res = applyEnvironmentEffects(raw, components, env, running);
    const nextTemps: Record<string, number> = {};
    Object.values(res.telemetry).forEach((t) => {
      nextTemps[t.uid] = t.tempC;
    });
    prevTempsRef.current = nextTemps;
    return res;
  }, [components, wires, disasterMode, running, elapsedSec, env]);

  const missingMedia = useMemo(() => getMissingMedia(components, env), [components, env]);
  const guideComp = useMemo(
    () => components.find((c) => c.uid === guideUid) ?? null,
    [components, guideUid]
  );
  const guideCatalogEntry = useMemo(
    () =>
      guideComp
        ? UNIQUE_COMPONENT_CATALOG.find((e) => e.id === guideComp.catalogId)
        : undefined,
    [guideComp]
  );
  const guideMissingParts = useMemo(
    () =>
      guideComp
        ? getMissingPartsForComponent(guideComp, components, new Set(addedHelperIds))
        : [],
    [guideComp, components, addedHelperIds]
  );

  const handleEnableMedium = (domain: MediaDomain) => {
    setEnv((prev) => enableMediumState(prev, domain));
    showToast('تم تجهيز الوسط المادي وتوصيله بنجاح');
  };

  // Animation / thermal progression tick while running
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setElapsedSec((s) => s + 0.35);
      if (env.water.enabled && env.water.pipeConnected) {
        const hasFlow = components.some(
          (c) => c.category === 'water_pump' && (snapshot.telemetry[c.uid]?.flowLpm ?? 0) > 0
        );
        if (hasFlow) {
          setEnv((prev) => {
            if (!prev.water.enabled || prev.water.levelPct <= 0) return prev;
            const delta = Math.min(prev.water.levelPct, Math.max(0.4, prev.water.flowRateLpm * 0.28));
            return {
              ...prev,
              water: {
                ...prev.water,
                levelPct: Math.max(0, +(prev.water.levelPct - delta).toFixed(1)),
                upperLevelPct: Math.min(100, +(prev.water.upperLevelPct + delta).toFixed(1)),
              },
            };
          });
        }
      }
    }, 350);
    return () => window.clearInterval(id);
  }, [running, env.water.enabled, env.water.pipeConnected, components, snapshot.telemetry]);

  // Apply physical consequences when disasterMode is running & record Incident Log
  useEffect(() => {
    if (!running) return;
    const criticals = snapshot.faults.filter((f) => f.severity === 'critical');
    if (criticals.length === 0) return;

    const nowLabel = new Date().toLocaleTimeString('ar-EG', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

    const newIncidents: IncidentLogEntry[] = [];
    for (const f of criticals) {
      if (!loggedFaultIdsRef.current.has(f.id)) {
        loggedFaultIdsRef.current.add(f.id);
        newIncidents.push({
          id: `${f.id}-${Date.now()}`,
          timeLabel: nowLabel,
          code: f.code,
          severity: f.severity,
          componentLabel: f.componentLabel,
          titleAr: f.titleAr,
          rootCauseAr: f.rootCauseAr,
          mathFormulaAr: f.mathFormulaAr,
          fixAr: f.fixAr,
        });
      }
    }
    if (newIncidents.length > 0) {
      setIncidents((prev) => [...newIncidents, ...prev].slice(0, 40));
    }

    if (running) {
      setComponents((prev) => {
        let changed = false;
        const next = prev.map((c) => {
          const compFaults = criticals.filter((f) => f.componentUid === c.uid);
          if (compFaults.length === 0) return c;
          const fault =
            compFaults.find((f) => f.physicalEffect === 'blow_fuse') ??
            compFaults.find((f) => f.physicalEffect === 'explode') ??
            compFaults.find((f) => f.physicalEffect === 'burn') ??
            compFaults[0];
          const curDmg = c.damage ?? {
            burned: false,
            exploded: false,
            bulged: false,
            fuseBlown: false,
            cracked: false,
            peakTempC: 25,
          };
          // Real glass fuses always melt on a live short circuit once running (even if switch closed mid-run)
          if (fault.physicalEffect === 'blow_fuse' && !curDmg.fuseBlown && elapsedSec >= 0.35) {
            changed = true;
            return {
              ...c,
              damage: {
                ...curDmg,
                fuseBlown: true,
                peakTempC: 260,
                causeAr: fault.titleAr,
              },
            };
          }
          if (!disasterMode || elapsedSec <= 0.7) return c;
          if (fault.physicalEffect === 'explode' && !curDmg.exploded) {
            changed = true;
            return { ...c, damage: { ...curDmg, exploded: true, bulged: true, cracked: true, peakTempC: 185, causeAr: fault.titleAr } };
          }
          if ((fault.physicalEffect === 'burn' || fault.physicalEffect === 'smoke') && !curDmg.burned && elapsedSec > 1.4) {
            changed = true;
            return { ...c, damage: { ...curDmg, burned: true, peakTempC: 170, causeAr: fault.titleAr } };
          }
          if (fault.physicalEffect === 'bulge' && !curDmg.bulged) {
            changed = true;
            return { ...c, damage: { ...curDmg, bulged: true, peakTempC: 115, causeAr: fault.titleAr } };
          }
          return c;
        });
        return changed ? next : prev;
      });
    }
  }, [running, disasterMode, elapsedSec, snapshot.faults]);

  const handleToggleRun = () => {
    if (running) {
      setRunning(false);
      setDisasterMode(false);
      setElapsedSec(0);
      return;
    }

    if (components.length === 0) {
      showToast('أضف بطارية ومكونات أولاً لتشغيل المحاكاة');
      setCatalogOpen(true);
      return;
    }

    const preCheck = simulateCircuit(components, wires, {
      disasterMode: false,
      running: true,
    });
    const hasCritical = preCheck.faults.some((f) => f.severity === 'critical');

    if (hasCritical && strictGuard) {
      setRiskOpen(true);
      return;
    }

    loggedFaultIdsRef.current.clear();
    setElapsedSec(0);
    setDisasterMode(hasCritical);
    setRunning(true);
    setActiveTab('board');
    setWireMode(false);
  };

  const handleTriggerDisaster = () => {
    setRiskOpen(false);
    loggedFaultIdsRef.current.clear();
    setElapsedSec(0);
    setDisasterMode(true);
    setRunning(true);
    setActiveTab('board');
    setWireMode(false);
    showToast('تم تفعيل محاكاة الكارثة — راقب العواقب الفيزيائية');
  };

  const createBoardComponent = (entry: CatalogEntry, x: number, y: number): BoardComponent => ({
    uid: `${entry.id}-${Date.now().toString(36).slice(-4)}-${Math.random().toString(36).slice(2, 5)}`,
    catalogId: entry.id,
    code: entry.code,
    nameAr: entry.nameAr,
    category: entry.category,
    x,
    y,
    rotation: 0,
    value: entry.value,
    valueLabel: entry.valueLabel,
    unit: entry.unit,
    voltageRating: entry.voltageRating,
    currentRating: entry.currentRating,
    powerRating: entry.powerRating,
    polarized: entry.polarized,
    isElectrolytic: entry.isElectrolytic,
    isIC: entry.isIC,
    forwardVoltage: entry.forwardVoltage,
    zenerVoltage: entry.zenerVoltage,
    vOut: entry.vOut,
    dropoutV: entry.dropoutV,
    resistanceOhm: entry.resistanceOhm,
    turnsRatio: entry.turnsRatio,
    frequencyHz: entry.frequencyHz,
    colorVariant: entry.colorVariant,
    packageType: entry.packageType,
    switchClosed: entry.switchClosed ?? (entry.category === 'switch' ? true : undefined),
    potRatio: entry.potRatio ?? (entry.category === 'potentiometer' ? 0.5 : undefined),
    buckMode: entry.buckMode,
    bmsSeries: entry.bmsSeries,
    servoAngle: entry.servoAngle,
    pwmDuty: entry.pwmDuty,
    tripTempC: entry.tripTempC,
    delaySec: entry.delaySec,
    variant: entry.variant,
    sensorLevel: entry.sensorLevel,
    rgbColor: entry.rgbColor,
    logicGate: entry.logicGate,
    acAnglePct: entry.acAnglePct,
    irradiancePct: entry.irradiancePct,
    deltaT: entry.deltaT,
    couplingPct: entry.couplingPct,
    digitValue: entry.digitValue,
    displayText: entry.displayText,
    meterMode: entry.meterMode,
    switchPos: entry.switchPos,
    pinCount: entry.pinCount,
    waveform: entry.waveform,
  });

  const handleAddComponent = (entry: CatalogEntry) => {
    pushHistory(components, wires);
    const offset = (components.length % 6) * 28;
    const newComp = createBoardComponent(entry, 200 + offset, 220 + (components.length % 4) * 24);
    setComponents((prev) => [...prev, newComp]);
    setSelectedUid(newComp.uid);
    setGuideUid(newComp.uid);
    setAddedHelperIds([]);
    setActiveTab('board');
    showToast(`تمت إضافة ${entry.nameAr}`);
  };

  const handleAddMissingHelper = (catalogId: string, suggestionId: string) => {
    if (addedHelperIds.includes(catalogId) || addedHelperIds.includes(suggestionId)) return;
    const entry = UNIQUE_COMPONENT_CATALOG.find((e) => e.id === catalogId);
    if (!entry) return;
    pushHistory(components, wires);
    const step = addedHelperIds.length / 2;
    const baseX = guideComp ? guideComp.x : 200;
    const baseY = guideComp ? guideComp.y : 220;
    const newComp = createBoardComponent(
      entry,
      baseX + 115 + (Math.floor(step) % 2) * 95,
      baseY + (Math.floor(step / 2) % 3) * 80
    );
    setComponents((prev) => [...prev, newComp]);
    // Keep guideUid & selectedUid pinned on the user's component so suggestions NEVER chain or repeat!
    setAddedHelperIds((prev) => [...prev, catalogId, suggestionId]);
    showToast(`تمت إضافة ${entry.nameAr}`);
  };

  const handleMoveComponent = (uid: string, x: number, y: number) => {
    setComponents((prev) => prev.map((c) => (c.uid === uid ? { ...c, x, y } : c)));
  };

  const handleRotateComponent = (uid: string, deltaDeg: number) => {
    pushHistory(components, wires);
    setComponents((prev) =>
      prev.map((c) => (c.uid === uid ? { ...c, rotation: (c.rotation + deltaDeg) % 360 } : c))
    );
  };

  const handleDeleteComponent = (uid: string) => {
    pushHistory(components, wires);
    setComponents((prev) => prev.filter((c) => c.uid !== uid));
    setWires((prev) => prev.filter((w) => w.fromCompUid !== uid && w.toCompUid !== uid));
    if (selectedUid === uid) setSelectedUid(null);
    if (guideUid === uid) {
      setGuideUid(null);
      setAddedHelperIds([]);
    }
  };

  const handleRepairComponent = (uid: string) => {
    setComponents((prev) =>
      prev.map((c) => (c.uid === uid ? { ...c, damage: undefined } : c))
    );
    showToast('تم استبدال المكون التالف بنجاح');
  };

  const handleRepairAll = () => {
    setComponents((prev) => prev.map((c) => ({ ...c, damage: undefined })));
    setRunning(false);
    setDisasterMode(false);
    setElapsedSec(0);
    showToast('تم استبدال جميع القطع التالفة');
  };

  const handleToggleSwitch = (uid: string) => {
    setComponents((prev) =>
      prev.map((c) =>
        c.uid === uid ? { ...c, switchClosed: c.switchClosed === false ? true : false } : c
      )
    );
  };

  const handleUpdateComponent = useCallback((uid: string, patch: Partial<BoardComponent>) => {
    setComponents((prev) =>
      prev.map((c) => (c.uid === uid ? { ...c, ...patch } : c))
    );
  }, []);

  const handleAddWire = (
    fromCompUid: string,
    fromPinId: string,
    toCompUid: string,
    toPinId: string
  ) => {
    const exists = wires.some(
      (w) =>
        (w.fromCompUid === fromCompUid && w.fromPinId === fromPinId && w.toCompUid === toCompUid && w.toPinId === toPinId) ||
        (w.fromCompUid === toCompUid && w.fromPinId === toPinId && w.toCompUid === fromCompUid && w.toPinId === fromPinId)
    );
    if (exists) return;
    pushHistory(components, wires);
    const color = WIRE_COLORS[wireColorIdxRef.current % WIRE_COLORS.length];
    wireColorIdxRef.current += 1;
    setWires((prev) => [
      ...prev,
      { id: `w-${Date.now().toString(36)}`, fromCompUid, fromPinId, toCompUid, toPinId, color },
    ]);
  };

  const handleDeleteWire = (wireId: string) => {
    pushHistory(components, wires);
    setWires((prev) => prev.filter((w) => w.id !== wireId));
  };

  const handleUndo = () => {
    if (history.length === 0) {
      showToast('لا توجد خطوات سابقة للتراجع');
      return;
    }
    const last = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setComponents(last.components);
    setWires(last.wires);
    setRunning(false);
    setDisasterMode(false);
  };

  const handleLoadPreset = (preset: PresetCircuit) => {
    pushHistory(components, wires);
    const cloned = cloneState(preset.components, preset.wires);
    setComponents(cloned.components);
    setWires(cloned.wires);
    setSelectedUid(null);
    setGuideUid(null);
    setAddedHelperIds([]);
    setRunning(false);
    setDisasterMode(false);
    setElapsedSec(0);
    setWireMode(false);
    setActiveTab('board');
    loggedFaultIdsRef.current.clear();
    showToast(`تم تحميل: ${preset.titleAr}`);
  };

  const persistSaves = (next: SavedWorkbench[]) => {
    setSaves(next);
    try {
      localStorage.setItem(STORAGE_SAVES_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  };

  const handleSaveCurrent = (name: string) => {
    const cloned = cloneState(components, wires);
    const entry: SavedWorkbench = {
      id: `sv-${Date.now()}`,
      name,
      updatedAt: new Date().toISOString(),
      components: cloned.components,
      wires: cloned.wires,
    };
    persistSaves([entry, ...saves]);
    showToast(`تم حفظ "${name}"`);
  };

  const handleLoadSave = (save: SavedWorkbench) => {
    pushHistory(components, wires);
    const cloned = cloneState(save.components, save.wires);
    setComponents(cloned.components);
    setWires(cloned.wires);
    setRunning(false);
    setDisasterMode(false);
    setActiveTab('board');
    showToast(`تم فتح "${save.name}"`);
  };

  const handleDeleteSave = (id: string) => {
    persistSaves(saves.filter((s) => s.id !== id));
  };

  const handleClearBoard = () => {
    pushHistory(components, wires);
    setComponents([]);
    setWires([]);
    setSelectedUid(null);
    setGuideUid(null);
    setAddedHelperIds([]);
    setRunning(false);
    setDisasterMode(false);
    setElapsedSec(0);
    showToast('تم مسح اللوحة');
  };

  return (
    <div dir="rtl" className="h-screen w-full flex flex-col overflow-hidden bg-[#F3F4F6] dark:bg-[#0D1015]">
      {/* === COMPACT MOBILE-FIRST RTL TOP BAR (exact requested layout) === */}
      <header className="shrink-0 h-12 px-2 sm:px-3.5 bg-white dark:bg-[#161B22] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 z-30">
        {/* Right Zone (in RTL): Capsule tab switcher (الدوائر / اللوحة) */}
        <div className="inline-flex items-center p-1 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 shrink-0">
          <button
            onClick={() => setActiveTab('circuits')}
            className={`px-3 sm:px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
              activeTab === 'circuits'
                ? 'bg-white dark:bg-[#161B22] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            الدوائر
          </button>
          <button
            onClick={() => setActiveTab('board')}
            className={`px-3 sm:px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
              activeTab === 'board'
                ? 'bg-white dark:bg-[#161B22] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            اللوحة
          </button>
        </div>

        {/* Center/Primary Action: Prominent Copper/Orange Run Button */}
        <button
          onClick={handleToggleRun}
          className={`min-h-[38px] px-3.5 sm:px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-sm transition-all active:scale-[0.98] ${
            running
              ? 'bg-slate-900 hover:bg-slate-800 text-white dark:bg-red-600 dark:hover:bg-red-700'
              : 'bg-[#C2521D] hover:bg-[#A94315] text-white'
          }`}
        >
          {running ? (
            <>
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>إيقاف</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>تشغيل</span>
            </>
          )}
        </button>

        {/* Left Zone (in RTL): Compact Icon Controls (حفظ، مكون، الأسلاك، رجوع) */}
        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
          <button
            onClick={() => setSaveOpen(true)}
            title="حفظ"
            aria-label="حفظ"
            className="min-h-[40px] min-w-[38px] sm:px-2.5 rounded-xl flex items-center justify-center gap-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <Save className="w-4 h-4 shrink-0" />
            <span className="hidden md:inline text-xs font-semibold whitespace-nowrap">حفظ</span>
          </button>
          <button
            onClick={() => setCatalogOpen(true)}
            title="إضافة مكون"
            aria-label="مكون"
            className="min-h-[40px] min-w-[38px] sm:px-2.5 rounded-xl flex items-center justify-center gap-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <PlusSquare className="w-4 h-4 shrink-0" />
            <span className="hidden md:inline text-xs font-semibold whitespace-nowrap">مكون</span>
          </button>
          <button
            onClick={() => {
              setActiveTab('board');
              setWireMode((m) => !m);
            }}
            title="وضع الأسلاك"
            aria-label="الأسلاك"
            className={`min-h-[40px] min-w-[38px] sm:px-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-colors ${
              wireMode
                ? 'bg-[#FDF0E9] text-[#C2521D] dark:bg-[#C2521D]/25 dark:text-orange-300'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Spline className="w-4 h-4 shrink-0" />
            <span className="hidden md:inline text-xs font-semibold whitespace-nowrap">الأسلاك</span>
          </button>
          <button
            onClick={() => setEnvOpen(true)}
            title="البيئة والوسائط المادية"
            aria-label="البيئة"
            className="relative min-h-[40px] min-w-[38px] sm:px-2.5 rounded-xl flex items-center justify-center gap-1.5 text-sky-700 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Droplets className="w-4 h-4 shrink-0" />
            <span className="hidden md:inline text-xs font-semibold whitespace-nowrap">البيئة</span>
            {missingMedia.length > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-500" />
            )}
          </button>
          <button
            onClick={handleUndo}
            title="رجوع"
            aria-label="رجوع"
            className="min-h-[40px] min-w-[38px] sm:px-2.5 rounded-xl flex items-center justify-center gap-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-40"
            disabled={history.length === 0}
          >
            <Undo2 className="w-4 h-4 shrink-0" />
            <span className="hidden md:inline text-xs font-semibold whitespace-nowrap">رجوع</span>
          </button>
        </div>
      </header>

      {/* === MAIN WORKSPACE === */}
      <main className="flex-1 min-h-0 relative">
        {activeTab === 'board' ? (
          <CanvasWorkspace
            components={components}
            wires={wires}
            snapshot={snapshot}
            env={env}
            running={running}
            wireMode={wireMode}
            boardLocked={boardLocked}
            darkMode={darkMode}
            selectedUid={selectedUid}
            onSelect={setSelectedUid}
            onMoveComponent={handleMoveComponent}
            onDragEndSnapshot={() => pushHistory(components, wires)}
            onRotateComponent={handleRotateComponent}
            onDeleteComponent={handleDeleteComponent}
            onRepairComponent={handleRepairComponent}
            onToggleSwitch={handleToggleSwitch}
            onUpdateComponent={handleUpdateComponent}
            onAddWire={handleAddWire}
            onDeleteWire={handleDeleteWire}
            onToggleLock={() => setBoardLocked((l) => !l)}
            onToggleDark={() => setDarkMode((d) => !d)}
            onOpenCatalog={() => setCatalogOpen(true)}
            onOpenDiagnostics={() => setDiagOpen(true)}
            onOpenCircuits={() => setActiveTab('circuits')}
          />
        ) : (
          <CircuitsView onLoadPreset={handleLoadPreset} />
        )}

        {/* Quick-action banner when any component needs a missing physical medium */}
        {activeTab === 'board' && missingMedia.length > 0 && (
          <div className="fixed top-16 left-1/2 -translate-x-1/2 z-30 max-w-[94vw] flex flex-wrap items-center justify-center gap-2 px-3 py-2 rounded-2xl bg-amber-50/95 dark:bg-amber-950/90 border border-amber-300 dark:border-amber-700 shadow-lg backdrop-blur-md">
            <span className="text-[11px] font-bold text-amber-900 dark:text-amber-100">
              وسط مادي مفقود: {missingMedia[0].titleAr}
            </span>
            <button
              type="button"
              onClick={() => handleEnableMedium(missingMedia[0].domain)}
              className="px-3 py-1 rounded-lg bg-[#C2521D] hover:bg-[#A64316] text-white text-[11px] font-bold whitespace-nowrap"
            >
              تجهيز الوسط المطلوب
            </button>
          </div>
        )}

        {/* Instant guide card shown ONLY when placing a component, listing ONLY what that component is missing */}
        {activeTab === 'board' && guideComp && (
          <ComponentGuideToast
            comp={guideComp}
            catalogEntry={guideCatalogEntry}
            missingItems={guideMissingParts}
            addedAny={addedHelperIds.length > 0}
            offsetForBanner={missingMedia.length > 0}
            onAddMissing={handleAddMissingHelper}
            onDismiss={() => setGuideUid(null)}
          />
        )}

        {/* Lightweight toast feedback */}
        {toast && (
          <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold shadow-xl whitespace-nowrap pointer-events-none">
            {toast}
          </div>
        )}
      </main>

      {/* === MODALS & DRAWERS === */}
      <EnvironmentPanel
        open={envOpen}
        env={env}
        onChange={setEnv}
        onClose={() => setEnvOpen(false)}
      />
      <CatalogDrawer
        open={catalogOpen}
        onClose={() => setCatalogOpen(false)}
        onAddComponent={handleAddComponent}
      />

      <RiskReportModal
        open={riskOpen}
        faults={snapshot.faults}
        onClose={() => setRiskOpen(false)}
        onOpenDiagnostics={() => setDiagOpen(true)}
        onTriggerDisaster={handleTriggerDisaster}
      />

      <DiagnosticsDrawer
        open={diagOpen}
        onClose={() => setDiagOpen(false)}
        components={components}
        snapshot={snapshot}
        incidents={incidents}
        strictGuard={strictGuard}
        onToggleStrictGuard={() => setStrictGuard((g) => !g)}
        onRepairComponent={handleRepairComponent}
        onRepairAll={handleRepairAll}
        onClearIncidents={() => setIncidents([])}
      />

      <SaveLoadModal
        open={saveOpen}
        onClose={() => setSaveOpen(false)}
        saves={saves}
        onSaveCurrent={handleSaveCurrent}
        onLoadSave={handleLoadSave}
        onDeleteSave={handleDeleteSave}
        onClearBoard={handleClearBoard}
      />
    </div>
  );
}
