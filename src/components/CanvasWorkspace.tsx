import React, { useMemo, useRef, useState } from 'react';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Lock,
  Unlock,
  Sun,
  Moon,
  AlertTriangle,
  Activity,
  X,
} from 'lucide-react';
import type {
  BoardComponent,
  SimulationSnapshot,
  WireConnection,
} from '../types';
import { getComponentSize, getLocalPins, getWorldPinPosition, formatSI } from '../engine/pinMap';
import { RealisticPartSVG } from './RealisticPartSVG';
import { ComponentInspector } from './ComponentInspector';
import { EnvironmentOverlay } from './EnvironmentOverlay';
import { ToolHelpButton } from './ToolHelpTip';
import type { EnvironmentState } from '../engine/environment';

interface Props {
  components: BoardComponent[];
  wires: WireConnection[];
  snapshot: SimulationSnapshot;
  env: EnvironmentState;
  running: boolean;
  wireMode: boolean;
  boardLocked: boolean;
  darkMode: boolean;
  selectedUid: string | null;
  onSelect: (uid: string | null) => void;
  onMoveComponent: (uid: string, x: number, y: number) => void;
  onDragEndSnapshot: () => void;
  onRotateComponent: (uid: string, deltaDeg: number) => void;
  onDeleteComponent: (uid: string) => void;
  onRepairComponent: (uid: string) => void;
  onToggleSwitch: (uid: string) => void;
  onUpdateComponent: (uid: string, patch: Partial<BoardComponent>) => void;
  onAddWire: (fromCompUid: string, fromPinId: string, toCompUid: string, toPinId: string) => void;
  onDeleteWire: (wireId: string) => void;
  onToggleLock: () => void;
  onToggleDark: () => void;
  onOpenCatalog: () => void;
  onOpenDiagnostics: () => void;
  onOpenCircuits: () => void;
}

function getWirePath(x1: number, y1: number, x2: number, y2: number): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  const sag = Math.min(48, Math.max(12, dist * 0.2));
  const cx1 = x1 + dx * 0.28;
  const cy1 = y1 + dy * 0.1 + sag;
  const cx2 = x2 - dx * 0.28;
  const cy2 = y2 - dy * 0.1 + sag;
  return `M ${x1} ${y1} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${x2} ${y2}`;
}

export function CanvasWorkspace({
  components,
  wires,
  snapshot,
  env,
  running,
  wireMode,
  boardLocked,
  darkMode,
  selectedUid,
  onSelect,
  onMoveComponent,
  onDragEndSnapshot,
  onRotateComponent,
  onDeleteComponent,
  onRepairComponent,
  onToggleSwitch,
  onUpdateComponent,
  onAddWire,
  onDeleteWire,
  onToggleLock,
  onToggleDark,
  onOpenCatalog,
  onOpenDiagnostics,
  onOpenCircuits,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(0.72);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [showGuide, setShowGuide] = useState(true);

  const [wireStart, setWireStart] = useState<{ uid: string; pinId: string; x: number; y: number } | null>(null);
  const [pointerWorld, setPointerWorld] = useState<{ x: number; y: number } | null>(null);

  const dragState = useRef<{
    type: 'comp' | 'pan';
    uid?: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);

  const selectedComp = useMemo(
    () => components.find((c) => c.uid === selectedUid) ?? null,
    [components, selectedUid]
  );

  const screenToWorld = (clientX: number, clientY: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (clientX - rect.left - pan.x) / zoom,
      y: (clientY - rect.top - pan.y) / zoom,
    };
  };

  const handleFitView = () => {
    if (components.length === 0) {
      setZoom(0.72);
      setPan({ x: 0, y: 0 });
      return;
    }
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    components.forEach((c) => {
      minX = Math.min(minX, c.x - 80);
      minY = Math.min(minY, c.y - 80);
      maxX = Math.max(maxX, c.x + 80);
      maxY = Math.max(maxY, c.y + 80);
    });
    const bw = Math.max(240, maxX - minX);
    const bh = Math.max(240, maxY - minY);
    const newZoom = Math.min(1.0, Math.max(0.35, Math.min((rect.width - 72) / bw, (rect.height - 170) / bh)));
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    setZoom(newZoom);
    setPan({
      x: rect.width / 2 - cx * newZoom,
      y: rect.height / 2 - cy * newZoom + 16,
    });
  };

  const captureOnContainer = (pointerId: number) => {
    try {
      containerRef.current?.setPointerCapture(pointerId);
    } catch {
      // ignore if browser rejects synthetic/invalid pointerId
    }
  };

  const releaseOnContainer = (pointerId: number) => {
    try {
      if (containerRef.current?.hasPointerCapture(pointerId)) {
        containerRef.current.releasePointerCapture(pointerId);
      }
    } catch {
      // ignore if not captured
    }
  };

  const handleCanvasPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (wireStart) {
      setWireStart(null);
      setPointerWorld(null);
      return;
    }
    if ((e.target as Element).closest?.('[data-interactive="true"]')) return;
    onSelect(null);
    if (boardLocked) return;
    dragState.current = {
      type: 'pan',
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
      moved: false,
    };
    captureOnContainer(e.pointerId);
  };

  const handleCompPointerDown = (e: React.PointerEvent, comp: BoardComponent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.stopPropagation();
    if (wireMode || wireStart) return;
    onSelect(comp.uid);
    if (boardLocked) return;
    dragState.current = {
      type: 'comp',
      uid: comp.uid,
      startX: e.clientX,
      startY: e.clientY,
      origX: comp.x,
      origY: comp.y,
      moved: false,
    };
    captureOnContainer(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (wireStart) {
      setPointerWorld(screenToWorld(e.clientX, e.clientY));
    }
    const ds = dragState.current;
    if (!ds) return;
    const dx = e.clientX - ds.startX;
    const dy = e.clientY - ds.startY;
    if (Math.hypot(dx, dy) > 3) ds.moved = true;
    if (ds.type === 'pan') {
      setPan({ x: ds.origX + dx, y: ds.origY + dy });
    } else if (ds.type === 'comp' && ds.uid) {
      const snap = 10;
      const nx = Math.round((ds.origX + dx / zoom) / snap) * snap;
      const ny = Math.round((ds.origY + dy / zoom) / snap) * snap;
      onMoveComponent(ds.uid, nx, ny);
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    const ds = dragState.current;
    if (ds) {
      if (ds.type === 'comp' && ds.moved) {
        onDragEndSnapshot();
      } else if (ds.type === 'comp' && !ds.moved && ds.uid) {
        const comp = components.find((c) => c.uid === ds.uid);
        if (comp?.category === 'switch') {
          onToggleSwitch(comp.uid);
        }
      }
    }
    dragState.current = null;
    releaseOnContainer(e.pointerId);
  };

  const handlePinTap = (e: React.PointerEvent, comp: BoardComponent, pinId: string) => {
    if (!wireMode && !wireStart) return;
    e.stopPropagation();
    const wp = getWorldPinPosition(comp, pinId);
    if (!wireStart) {
      setWireStart({ uid: comp.uid, pinId, x: wp.x, y: wp.y });
      setPointerWorld(wp);
      return;
    }
    if (wireStart.uid === comp.uid && wireStart.pinId === pinId) {
      setWireStart(null);
      setPointerWorld(null);
      return;
    }
    onAddWire(wireStart.uid, wireStart.pinId, comp.uid, pinId);
    setWireStart(null);
    setPointerWorld(null);
  };

  // Dynamic guidance card content based on real board state
  const criticalCount = snapshot.faults.filter((f) => f.severity === 'critical').length;
  const warningCount = snapshot.faults.filter((f) => f.severity === 'warning').length;

  let guideTitle = 'ابدأ ببطارية';
  let guideBody = 'حط بطارية ووصّل الأطراف بأسلاك عشان الدائرة تشتغل';
  let guideTone: 'neutral' | 'ok' | 'warn' | 'danger' = 'neutral';

  if (components.length === 0) {
    guideTitle = 'ابدأ ببطارية';
    guideBody = 'حط بطارية من زر (مكون) أو افتح دائرة جاهزة من تبويب (الدوائر)';
    guideTone = 'neutral';
  } else if (!snapshot.hasPowerSource) {
    guideTitle = 'ينقصك مصدر طاقة';
    guideBody = 'أضف بطارية DC أو مصدر AC لتبدأ الحسابات الفيزيائية للدائرة';
    guideTone = 'warn';
  } else if (criticalCount > 0) {
    const f = snapshot.faults.find((x) => x.severity === 'critical')!;
    guideTitle = f.titleAr;
    guideBody = f.fixAr;
    guideTone = 'danger';
  } else if (wires.length === 0) {
    guideTitle = 'وصّل الأطراف بالأسلاك';
    guideBody = 'اضغط أيقونة (الأسلاك) بالأعلى ثم انقر طرفين لإنشاء سلك توصيل منحني';
    guideTone = 'neutral';
  } else if (warningCount > 0) {
    const f = snapshot.faults.find((x) => x.severity === 'warning')!;
    guideTitle = f.titleAr;
    guideBody = f.fixAr;
    guideTone = 'warn';
  } else if (running && snapshot.totalCurrentA > 0.0001) {
    guideTitle = 'الدائرة تعمل بدقة';
    guideBody = `التيار الكلي ${formatSI(snapshot.totalCurrentA, 'A')} · القدرة ${formatSI(snapshot.totalPowerW, 'W')}`;
    guideTone = 'ok';
  } else if (running) {
    guideTitle = 'المسار مفتوح';
    guideBody = 'تحقق من إغلاق المفتاح واكتمال مسار العودة من (+) إلى (−)';
    guideTone = 'warn';
  } else {
    guideTitle = 'الدائرة جاهزة للاختبار';
    guideBody = 'اضغط زر (تشغيل) لمشاهدة سريان التيار والحسابات الفيزيائية';
    guideTone = 'neutral';
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden dot-grid-canvas touch-none select-none"
      onPointerDown={handleCanvasPointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onWheel={(e) => {
        if (boardLocked) return;
        const factor = e.deltaY > 0 ? 0.92 : 1.08;
        setZoom((z) => Math.max(0.25, Math.min(2.2, z * factor)));
      }}
    >
      {/* Interactive SVG Canvas */}
      <svg className="w-full h-full block">
        <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
          {/* Physical Media & Environment Layer */}
          <EnvironmentOverlay components={components} snapshot={snapshot} env={env} running={running} />
          {/* Wire soft grounded shadow layer */}
          {wires.map((w) => {
            const c1 = components.find((c) => c.uid === w.fromCompUid);
            const c2 = components.find((c) => c.uid === w.toCompUid);
            if (!c1 || !c2) return null;
            const p1 = getWorldPinPosition(c1, w.fromPinId);
            const p2 = getWorldPinPosition(c2, w.toPinId);
            const d = getWirePath(p1.x, p1.y, p2.x, p2.y);
            return (
              <path
                key={`sh-${w.id}`}
                d={d}
                transform="translate(0,6)"
                fill="none"
                stroke="rgba(15,23,42,0.22)"
                strokeWidth="6.5"
                strokeLinecap="round"
                className="pointer-events-none"
              />
            );
          })}

          {/* Photorealistic Bezier rubber-insulated wires + short-circuit heat glow & junction sparks */}
          {wires.map((w) => {
            const c1 = components.find((c) => c.uid === w.fromCompUid);
            const c2 = components.find((c) => c.uid === w.toCompUid);
            if (!c1 || !c2) return null;
            const p1 = getWorldPinPosition(c1, w.fromPinId);
            const p2 = getWorldPinPosition(c2, w.toPinId);
            const d = getWirePath(p1.x, p1.y, p2.x, p2.y);
            const curr = snapshot.wireCurrents[w.id] ?? 0;
            const hasShortFault = snapshot.faults.some(
              (f) =>
                f.code === 'SHORT_CIRCUIT' &&
                (f.componentUid === c1.uid || f.componentUid === c2.uid)
            );
            const hotWire = running && (curr > 1.5 || hasShortFault);
            return (
              <g
                key={w.id}
                className={wireMode ? 'cursor-pointer' : ''}
                onClick={(e) => {
                  if (wireMode) {
                    e.stopPropagation();
                    onDeleteWire(w.id);
                  }
                }}
              >
                {/* Wide transparent hit area for easy wire removal in wire mode */}
                <path
                  d={d}
                  fill="none"
                  stroke="transparent"
                  strokeWidth="20"
                />
                {/* Molten orange/red thermal halo when short-circuited or overloaded */}
                {hotWire && (
                  <path
                    d={d}
                    fill="none"
                    stroke="#F97316"
                    strokeLinecap="round"
                    className="animate-wire-heat pointer-events-none"
                  />
                )}
                {/* Dark outer rubber insulation border for crisp depth */}
                <path
                  d={d}
                  fill="none"
                  stroke="#0F172A"
                  strokeOpacity={darkMode ? 0.85 : 0.42}
                  strokeWidth={hotWire ? 7.6 : 6.2}
                  strokeLinecap="round"
                />
                {/* Primary colored rubber jacket */}
                <path
                  d={d}
                  fill="none"
                  stroke={hotWire ? '#DC2626' : w.color}
                  strokeWidth={hotWire ? 5.6 : 4.4}
                  strokeLinecap="round"
                />
                {/* Glossy rubber specular sheen */}
                <path
                  d={d}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeOpacity={hotWire ? 0.48 : 0.32}
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
                {/* Heat-shrink boot collars at wire endpoints */}
                <circle cx={p1.x} cy={p1.y} r="4.6" fill="#0F172A" stroke={w.color} strokeWidth="1.2" className="pointer-events-none" />
                <circle cx={p2.x} cy={p2.y} r="4.6" fill="#0F172A" stroke={w.color} strokeWidth="1.2" className="pointer-events-none" />
                {/* Current flow animation pulses */}
                {running && (curr > 0.0005 || hotWire) && (
                  <path
                    d={d}
                    fill="none"
                    stroke={hotWire ? '#FEF08A' : '#FDE68A'}
                    strokeWidth={hotWire ? 3.2 : 2.3}
                    strokeDasharray={hotWire ? '8 14' : '6 18'}
                    strokeLinecap="round"
                    className={`${hotWire ? 'animate-current-flow-fast' : 'animate-current-flow'} pointer-events-none`}
                  />
                )}
                {/* Flickering electric sparks directly at pin junctions during short circuit */}
                {hotWire && (
                  <g className="pointer-events-none">
                    <g transform={`translate(${p1.x}, ${p1.y})`} className="animate-spark">
                      <path d="M 0 -13 L 3 -3 L 12 -5 L 4 1 L 7 10 L 0 3 L -8 9 L -4 1 L -12 -5 L -3 -3 Z" fill="#FEF08A" stroke="#EA580C" strokeWidth="0.9" />
                      <circle cx="0" cy="0" r="3" fill="#FFFFFF" />
                    </g>
                    <g transform={`translate(${p2.x}, ${p2.y})`} className="animate-spark-fast">
                      <path d="M 0 -12 L 3 -3 L 11 -4 L 3 1 L 7 9 L 0 3 L -8 8 L -3 1 L -11 -4 L -3 -3 Z" fill="#FEF08A" stroke="#EA580C" strokeWidth="0.9" />
                      <circle cx="0" cy="0" r="2.8" fill="#FFFFFF" />
                    </g>
                  </g>
                )}
              </g>
            );
          })}

          {/* Pending live wire */}
          {wireStart && pointerWorld && (
            <path
              d={getWirePath(wireStart.x, wireStart.y, pointerWorld.x, pointerWorld.y)}
              fill="none"
              stroke="#C2521D"
              strokeWidth="3.5"
              strokeDasharray="8 6"
              strokeLinecap="round"
              className="pointer-events-none"
            />
          )}

          {/* Components layer */}
          {components.map((comp) => {
            const isSelected = comp.uid === selectedUid;
            const tel = snapshot.telemetry[comp.uid];
            const pins = getLocalPins(comp.category);
            const size = getComponentSize(comp.category);
            const hitW = Math.max(size.w, 84);
            const hitH = Math.max(size.h, 64);

            return (
              <g
                key={comp.uid}
                transform={`translate(${comp.x}, ${comp.y}) rotate(${comp.rotation})`}
                onPointerDown={(e) => handleCompPointerDown(e, comp)}
                className={wireMode ? 'cursor-crosshair' : boardLocked ? 'cursor-default' : 'cursor-grab active:cursor-grabbing'}
                style={{ touchAction: 'none' }}
              >
                {/* Generous invisible drag hitbox so thin parts (resistors/diodes/switches) move easily */}
                <rect
                  x={-hitW / 2}
                  y={-hitH / 2}
                  width={hitW}
                  height={hitH}
                  rx="12"
                  fill="transparent"
                />

                {/* Selection ring */}
                {isSelected && (
                  <rect
                    x={-Math.max(hitW / 2, 56) - 6}
                    y={-Math.max(hitH / 2, 48) - 6}
                    width={Math.max(hitW, 112) + 12}
                    height={Math.max(hitH, 96) + 12}
                    rx="14"
                    fill="#C2521D"
                    fillOpacity="0.06"
                    stroke="#C2521D"
                    strokeWidth="1.6"
                    strokeDasharray="5 4"
                    className="pointer-events-none"
                  />
                )}

                <g className="pointer-events-none">
                  <RealisticPartSVG comp={comp} telemetry={tel} running={running} />
                </g>

                {/* Interactive solder pads / pins (only intercept pointer in wire mode) */}
                {pins.map((pin) => {
                  const isStart = wireStart?.uid === comp.uid && wireStart?.pinId === pin.id;
                  const pinActive = wireMode || !!wireStart;
                  const pinRadius = pinActive || isStart ? 9 : 5.5;
                  return (
                    <g
                      key={pin.id}
                      transform={`translate(${pin.x}, ${pin.y})`}
                      onPointerDown={(e) => handlePinTap(e, comp, pin.id)}
                      className={pinActive ? 'cursor-crosshair' : 'pointer-events-none'}
                    >
                      {/* Large invisible touch target active only in wire mode */}
                      {pinActive && <circle r="20" fill="transparent" />}
                      <circle
                        r={pinRadius}
                        fill={
                          isStart
                            ? '#C2521D'
                            : pin.polarity === '+'
                            ? '#DC2626'
                            : pin.polarity === 'PE'
                            ? '#16A34A'
                            : darkMode
                            ? '#E2E8F0'
                            : '#F8FAFC'
                        }
                        stroke={isStart ? '#FFF' : pinActive ? '#C2521D' : '#334155'}
                        strokeWidth={isStart || pinActive ? 2.5 : 1.6}
                      />
                    </g>
                  );
                })}
              </g>
            );
          })}

          {/* Crisp non-rotated component status & live °C thermal gauge pills when running */}
          {running &&
            components.map((comp) => {
              const tel = snapshot.telemetry[comp.uid];
              if (!tel || !tel.statusLabelAr) return null;
              if (comp.category === 'ground') return null;
              const isErr = tel.status === 'fault' || tel.status === 'damaged';
              const isWarn = tel.status === 'warning' || tel.status === 'blocked';
              const showTemp = tel.tempC >= 38;
              const tempColor =
                tel.tempC >= 95 ? '#DC2626' : tel.tempC >= 60 ? '#EA580C' : '#D97706';
              return (
                <g key={`lbl-${comp.uid}`} transform={`translate(${comp.x}, ${comp.y - 62})`} className="pointer-events-none">
                  {showTemp && (
                    <g transform="translate(0, -21)">
                      <rect
                        x="-28"
                        y="-10"
                        width="56"
                        height="17"
                        rx="8.5"
                        fill={tempColor}
                        stroke="#FFFFFF"
                        strokeOpacity="0.65"
                        strokeWidth="1"
                      />
                      <text
                        x="0"
                        y="2"
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize="9"
                        fontWeight="800"
                        fontFamily="IBM Plex Mono, monospace"
                        className="tabular-nums"
                      >
                        {Math.round(tel.tempC)}°C
                      </text>
                    </g>
                  )}
                  <rect
                    x="-50"
                    y="-12"
                    width="100"
                    height="20"
                    rx="6"
                    fill={isErr ? '#991B1B' : isWarn ? '#92400E' : darkMode ? '#1E293B' : '#FFFFFF'}
                    stroke={isErr ? '#FCA5A5' : isWarn ? '#FCD34D' : darkMode ? '#475569' : '#CBD5E1'}
                    strokeWidth="1"
                  />
                  <text
                    x="0"
                    y="2"
                    textAnchor="middle"
                    fill={isErr || isWarn ? '#FFFFFF' : darkMode ? '#F1F5F9' : '#0F172A'}
                    fontSize="9.2"
                    fontWeight="700"
                    className="tabular-nums"
                  >
                    {tel.statusLabelAr}
                  </text>
                </g>
              );
            })}
        </g>
      </svg>

      {/* Floating Guidance Card at the top of the board (matches reference UI) */}
      {showGuide && (
        <div
          data-interactive="true"
          className="absolute top-2.5 right-2.5 left-2.5 sm:left-auto sm:w-[300px] z-20 rounded-2xl bg-white/95 dark:bg-[#161B22]/95 backdrop-blur-md shadow-md shadow-slate-900/5 border border-slate-200/80 dark:border-slate-700/80 p-2.5 sm:p-3 transition-all"
        >
          <div className="flex items-start gap-2.5">
            <div
              className={`mt-0.5 shrink-0 w-7 h-7 rounded-lg flex items-center justify-center ${
                guideTone === 'danger'
                  ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300'
                  : guideTone === 'warn'
                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                  : guideTone === 'ok'
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                  : 'bg-[#FDF0E9] text-[#C2521D] dark:bg-[#C2521D]/20 dark:text-orange-300'
              }`}
            >
              {guideTone === 'danger' || guideTone === 'warn' ? (
                <AlertTriangle className="w-4 h-4" />
              ) : (
                <Activity className="w-4 h-4" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 font-display leading-snug">
                  {guideTitle}
                </h2>
                <button
                  onClick={() => setShowGuide(false)}
                  aria-label="إخفاء التوجيه"
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5 shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                {guideBody}
              </p>
              <div className="flex items-center gap-3 mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                {components.length === 0 ? (
                  <>
                    <button
                      onClick={onOpenCatalog}
                      className="font-semibold text-[#C2521D] hover:underline whitespace-nowrap shrink-0"
                    >
                      إضافة بطارية
                    </button>
                    <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                    <button
                      onClick={onOpenCircuits}
                      className="font-medium text-slate-600 dark:text-slate-300 hover:underline whitespace-nowrap shrink-0"
                    >
                      تصفح الدوائر الجاهزة
                    </button>
                  </>
                ) : (
                  <button
                    onClick={onOpenDiagnostics}
                    className="font-semibold text-[#C2521D] hover:underline whitespace-nowrap shrink-0"
                  >
                    تشغيل التشخيص الكامل (Diagnostics)
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Re-open guide chip & quick Diagnostics trigger */}
      <div
        data-interactive="true"
        className={`absolute ${showGuide ? 'top-2.5 left-2.5' : 'top-3 right-3'} z-20 flex items-center gap-2`}
      >
        {!showGuide && (
          <button
            onClick={() => setShowGuide(true)}
            className="px-3 py-1.5 rounded-xl bg-white/95 dark:bg-[#161B22]/95 border border-slate-200 dark:border-slate-700 shadow-sm text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap"
          >
            إظهار التوجيه
          </button>
        )}
        {(components.length > 0 || criticalCount > 0) && (
          <div className="flex items-center gap-1">
            <button
              onClick={onOpenDiagnostics}
              className={`px-3 py-1.5 rounded-xl shadow-md text-xs font-bold flex items-center gap-1.5 whitespace-nowrap border transition-colors ${
                criticalCount > 0
                  ? 'bg-red-600 hover:bg-red-700 text-white border-red-500'
                  : warningCount > 0
                  ? 'bg-amber-500 hover:bg-amber-600 text-white border-amber-400'
                  : 'bg-white/95 dark:bg-[#161B22]/95 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700 hover:border-[#C2521D]'
              }`}
            >
              {criticalCount > 0 ? (
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Activity className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>تشخيص</span>
              {snapshot.faults.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-black/20 font-mono text-[10.5px] tabular-nums">
                  {snapshot.faults.length}
                </span>
              )}
            </button>
            <ToolHelpButton toolId="diagnostics" placement="bottom" />
          </div>
        )}
      </div>

      {/* Active Wire Mode hint strip */}
      {wireMode && (
        <div
          data-interactive="true"
          className="absolute bottom-4 right-1/2 translate-x-1/2 z-20 px-3.5 py-2 rounded-xl bg-[#C2521D] text-white text-xs font-semibold shadow-lg whitespace-nowrap flex items-center gap-2"
        >
          <span>
            {wireStart
              ? 'اختر الطرف الثاني لإكمال السلك'
              : 'وضع الأسلاك: انقر على طرف للتوصيل أو على سلك لحذفه'}
          </span>
          <ToolHelpButton toolId="snap_wires" placement="top" />
        </div>
      )}

      {/* Manual Component Inspector / Tuner Bottom Sheet */}
      {selectedComp && !wireMode && (
        <ComponentInspector
          comp={selectedComp}
          telemetry={snapshot.telemetry[selectedComp.uid]}
          running={running}
          onUpdate={onUpdateComponent}
          onRotate={onRotateComponent}
          onRepair={onRepairComponent}
          onDelete={onDeleteComponent}
          onClose={() => onSelect(null)}
        />
      )}

      {/* Floating Vertical Toolbar at bottom corner (matches reference UI) */}
      <div
        data-interactive="true"
        className="absolute bottom-3 left-2.5 z-20 flex flex-col items-center gap-1 p-1 rounded-2xl bg-white/95 dark:bg-[#161B22]/95 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/80 shadow-lg"
      >
        <div className="pt-0.5 pb-0.5">
          <ToolHelpButton toolId="board_tools" placement="right" />
        </div>
        <button
          onClick={() => setZoom((z) => Math.min(2.2, +(z + 0.12).toFixed(2)))}
          title="تكبير"
          aria-label="تكبير"
          className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          onClick={() => setZoom((z) => Math.max(0.25, +(z - 0.12).toFixed(2)))}
          title="تصغير"
          aria-label="تصغير"
          className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          onClick={handleFitView}
          title="احتواء الإطار"
          aria-label="احتواء الإطار"
          className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
        <div className="h-px bg-slate-200 dark:bg-slate-700 mx-1.5" />
        <button
          onClick={onToggleLock}
          title={boardLocked ? 'إلغاء قفل اللوحة' : 'قفل وتثبيت اللوحة'}
          aria-label="قفل اللوحة"
          className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
            boardLocked
              ? 'bg-[#FDF0E9] text-[#C2521D] dark:bg-[#C2521D]/25 dark:text-orange-300'
              : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          {boardLocked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
        </button>
        <button
          onClick={onToggleDark}
          title={darkMode ? 'الوضع الفاتح' : 'الوضع الداكن'}
          aria-label="تبديل المظهر"
          className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}
