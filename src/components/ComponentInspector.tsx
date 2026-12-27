import React, { useMemo, useRef, useState } from 'react';
import {
  RotateCw,
  FlipHorizontal2,
  Trash2,
  Wrench,
  X,
  ChevronDown,
  ChevronUp,
  Power,
} from 'lucide-react';
import type { BoardComponent, ComponentTelemetry } from '../types';
import { formatSI, getResistorColorBands } from '../engine/pinMap';
import { PartThumbnail } from './RealisticPartSVG';
import { renderExtendedInspector } from './ExtendedInspector';
import { renderMegaInspector } from './MegaInspector';
import { renderBenchInspector } from './BenchInspector';
import { ToolHelpButton } from './ToolHelpTip';

interface Props {
  comp: BoardComponent;
  telemetry?: ComponentTelemetry;
  running: boolean;
  onUpdate: (uid: string, patch: Partial<BoardComponent>) => void;
  onRotate: (uid: string, deltaDeg: number) => void;
  onRepair: (uid: string) => void;
  onDelete: (uid: string) => void;
  onClose: () => void;
}

const RESISTOR_UNITS = [
  { id: 'Ω', label: 'Ω', factor: 1, min: 1, max: 999, step: 1 },
  { id: 'kΩ', label: 'kΩ', factor: 1e3, min: 0.1, max: 999, step: 0.1 },
  { id: 'MΩ', label: 'MΩ', factor: 1e6, min: 0.1, max: 22, step: 0.1 },
] as const;

const CAP_UNITS = [
  { id: 'pF', label: 'pF', factor: 1e-12, min: 1, max: 999, step: 1 },
  { id: 'nF', label: 'nF', factor: 1e-9, min: 1, max: 999, step: 1 },
  { id: 'µF', label: 'µF', factor: 1e-6, min: 0.1, max: 10000, step: 0.1 },
] as const;

const IND_UNITS = [
  { id: 'µH', label: 'µH', factor: 1e-6, min: 1, max: 999, step: 1 },
  { id: 'mH', label: 'mH', factor: 1e-3, min: 0.1, max: 999, step: 0.1 },
  { id: 'H', label: 'H', factor: 1, min: 0.01, max: 10, step: 0.01 },
] as const;

const CURR_UNITS = [
  { id: 'mA', label: 'mA', factor: 1e-3, min: 10, max: 999, step: 10 },
  { id: 'A', label: 'A', factor: 1, min: 0.1, max: 30, step: 0.1 },
] as const;

const LED_COLORS = [
  { hex: '#EF4444', name: 'أحمر', vf: 2.0 },
  { hex: '#22C55E', name: 'أخضر', vf: 2.2 },
  { hex: '#3B82F6', name: 'أزرق', vf: 3.1 },
  { hex: '#F59E0B', name: 'أصفر', vf: 2.1 },
  { hex: '#F8FAFC', name: 'أبيض', vf: 3.2 },
];

const WATTAGES = [0.125, 0.25, 0.5, 1, 2, 5, 10];

type UnitDef = {
  id: string;
  label: string;
  factor: number;
  min: number;
  max: number;
  step: number;
};

function pickUnit(rawValue: number, units: readonly UnitDef[]): UnitDef {
  for (let i = units.length - 1; i >= 0; i--) {
    if (rawValue >= units[i].factor) return units[i];
  }
  return units[0];
}

function cleanNum(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Number(n.toFixed(n >= 100 ? 0 : n >= 10 ? 1 : 2));
}

function formatWithUnit(displayVal: number, unitLabel: string): string {
  return `${cleanNum(displayVal)} ${unitLabel}`;
}

interface TunerRowProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  units?: readonly UnitDef[];
  activeUnit?: UnitDef;
  unitSuffix?: string;
  onChangeValue: (v: number) => void;
  onChangeUnit?: (unitId: string) => void;
  sliderMax?: number;
  quickValues?: number[];
}

function TunerRow({
  label,
  value,
  min,
  max,
  step,
  units,
  activeUnit,
  unitSuffix,
  onChangeValue,
  onChangeUnit,
  sliderMax,
  quickValues,
}: TunerRowProps) {
  const sMax = sliderMax ?? max;
  const clampedSlider = Math.max(min, Math.min(sMax, Number.isFinite(value) ? value : min));

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap">
          {label}
        </span>
        <div className="flex items-center gap-1.5" dir="ltr">
          <input
            type="number"
            value={Number.isFinite(value) ? cleanNum(value) : ''}
            min={min}
            max={max * 10}
            step={step}
            onChange={(e) => {
              const parsed = parseFloat(e.target.value);
              if (Number.isFinite(parsed) && parsed >= 0) {
                onChangeValue(parsed);
              }
            }}
            className="w-20 h-8 px-2 rounded-lg bg-slate-100 dark:bg-[#0D1015] border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold text-slate-900 dark:text-slate-100 text-center tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C2521D]/40"
          />
          {units && activeUnit && onChangeUnit ? (
            <select
              value={activeUnit.id}
              onChange={(e) => onChangeUnit(e.target.value)}
              aria-label={`وحدة ${label}`}
              className="h-8 px-1.5 rounded-lg bg-white dark:bg-[#0D1015] border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#C2521D]/40"
            >
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.label}
                </option>
              ))}
            </select>
          ) : unitSuffix ? (
            <span className="min-w-[34px] h-8 px-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300">
              {unitSuffix}
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <input
          type="range"
          min={min}
          max={sMax}
          step={step}
          value={clampedSlider}
          onChange={(e) => onChangeValue(parseFloat(e.target.value))}
          className="flex-1 h-2 rounded-lg appearance-none bg-slate-200 dark:bg-slate-700 accent-[#C2521D] cursor-pointer"
        />
        {quickValues && (
          <div className="flex items-center gap-1 shrink-0" dir="ltr">
            {quickValues.map((qv) => (
              <button
                key={qv}
                type="button"
                onClick={() => onChangeValue(qv)}
                className={`px-1.5 h-6 rounded-md text-[10px] font-mono font-bold border transition-colors ${
                  Math.abs(value - qv) < 0.01
                    ? 'bg-[#C2521D] text-white border-[#C2521D]'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#C2521D]'
                }`}
              >
                {qv}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** Interactive rotary knob control for Potentiometer (5% to 95%) */
function RotaryKnob({
  ratio,
  onChange,
}: {
  ratio: number;
  onChange: (next: number) => void;
}) {
  const knobRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const startYRef = useRef(0);
  const startRatioRef = useRef(ratio);

  const clamped = Math.max(0.05, Math.min(0.95, ratio));
  const angleDeg = -135 + clamped * 270;

  const handlePointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    draggingRef.current = true;
    startYRef.current = e.clientY;
    startRatioRef.current = clamped;
    try {
      knobRef.current?.setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic pointer capture failure
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!draggingRef.current) return;
    e.stopPropagation();
    const dy = startYRef.current - e.clientY;
    const next = Math.max(0.05, Math.min(0.95, startRatioRef.current + dy / 140));
    onChange(next);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    draggingRef.current = false;
    try {
      if (knobRef.current?.hasPointerCapture(e.pointerId)) {
        knobRef.current.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
  };

  return (
    <div
      ref={knobRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      title="اسحب لأعلى أو لأسفل لتدوير المقبض"
      className="relative w-14 h-14 rounded-full bg-gradient-to-b from-slate-200 to-slate-400 dark:from-slate-600 dark:to-slate-800 border-2 border-slate-500 dark:border-slate-500 shadow-inner flex items-center justify-center shrink-0 cursor-ns-resize touch-none select-none"
    >
      <div
        className="w-10 h-10 rounded-full bg-gradient-to-b from-slate-800 to-slate-950 border border-slate-600 shadow-md flex items-start justify-center pt-1"
        style={{ transform: `rotate(${angleDeg}deg)` }}
      >
        <div className="w-1 h-3 rounded-full bg-[#F97316]" />
      </div>
    </div>
  );
}

export function ComponentInspector({
  comp,
  telemetry,
  running,
  onUpdate,
  onRotate,
  onRepair,
  onDelete,
  onClose,
}: Props) {
  const [collapsed, setCollapsed] = useState(false);

  // Track user-chosen unit per component UID so editing "0.5 kΩ" doesn't snap back unexpectedly
  const [unitOverrides, setUnitOverrides] = useState<Record<string, string>>({});
  const [currUnitOverrides, setCurrUnitOverrides] = useState<Record<string, string>>({});

  const getResUnit = () => {
    const ov = unitOverrides[comp.uid];
    return RESISTOR_UNITS.find((u) => u.id === ov) ?? pickUnit(comp.value, RESISTOR_UNITS);
  };

  const getCapUnit = () => {
    const ov = unitOverrides[comp.uid];
    return CAP_UNITS.find((u) => u.id === ov) ?? pickUnit(comp.value, CAP_UNITS);
  };

  const getIndUnit = () => {
    const ov = unitOverrides[comp.uid];
    return IND_UNITS.find((u) => u.id === ov) ?? pickUnit(comp.value, IND_UNITS);
  };

  const getCurrUnit = () => {
    const ov = currUnitOverrides[comp.uid];
    return (
      CURR_UNITS.find((u) => u.id === ov) ?? pickUnit(comp.currentRating ?? 1, CURR_UNITS)
    );
  };

  const resistorBands = useMemo(
    () => (comp.category === 'resistor' ? getResistorColorBands(comp.value) : []),
    [comp.category, comp.value]
  );

  const isDamaged = Boolean(
    comp.damage?.burned || comp.damage?.exploded || comp.damage?.fuseBlown
  );

  const renderControls = () => {
    switch (comp.category) {
      case 'resistor': {
        const u = getResUnit();
        const displayVal = comp.value / u.factor;
        const pRating = comp.powerRating ?? 0.25;
        return (
          <div className="space-y-3">
            <TunerRow
              label="قيمة المقاومة"
              value={displayVal}
              min={u.min}
              max={u.max}
              step={u.step}
              units={RESISTOR_UNITS}
              activeUnit={u}
              onChangeValue={(v) => {
                const ohms = Math.max(0.1, v * u.factor);
                onUpdate(comp.uid, {
                  value: ohms,
                  valueLabel: formatSI(ohms, 'Ω'),
                });
              }}
              onChangeUnit={(nextId) => {
                const nextU = RESISTOR_UNITS.find((x) => x.id === nextId) ?? u;
                setUnitOverrides((prev) => ({ ...prev, [comp.uid]: nextU.id }));
                const clampedDisplay = Math.max(nextU.min, Math.min(nextU.max, displayVal));
                const ohms = clampedDisplay * nextU.factor;
                onUpdate(comp.uid, {
                  value: ohms,
                  valueLabel: formatWithUnit(clampedDisplay, nextU.label),
                });
              }}
            />

            {/* Power rating selector */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                القدرة (W)
              </span>
              <div className="flex flex-wrap items-center justify-end gap-1" dir="ltr">
                {WATTAGES.map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => onUpdate(comp.uid, { powerRating: w })}
                    className={`px-2 h-7 rounded-lg text-[10.5px] font-mono font-bold border transition-colors ${
                      Math.abs(pRating - w) < 0.01
                        ? 'bg-[#C2521D] text-white border-[#C2521D]'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#C2521D]'
                    }`}
                  >
                    {w}W
                  </button>
                ))}
              </div>
            </div>

            {/* Live color bands legend */}
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-[#0D1015] border border-slate-200/80 dark:border-slate-800">
              <span className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
                ألوان الحلقات اللحظية
              </span>
              <div className="flex items-center gap-1.5" dir="ltr">
                {resistorBands.map((hex, i) => (
                  <span
                    key={i}
                    className="w-5 h-3.5 rounded-sm border border-black/25 shadow-sm"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
          </div>
        );
      }

      case 'potentiometer': {
        const u = getResUnit();
        const displayVal = comp.value / u.factor;
        const ratio = Math.max(0.05, Math.min(0.95, comp.potRatio ?? 0.5));
        const r1 = comp.value * ratio;
        const r2 = comp.value * (1 - ratio);
        return (
          <div className="space-y-3">
            {/* Live Interactive Knob + Slider */}
            <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-[#0D1015] border border-slate-200/80 dark:border-slate-800">
              <RotaryKnob
                ratio={ratio}
                onChange={(next) => onUpdate(comp.uid, { potRatio: next })}
              />
              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-slate-800 dark:text-slate-100">
                    مقبض التدوير المباشر
                  </span>
                  <span className="font-mono font-bold text-[#C2521D] tabular-nums">
                    {Math.round(ratio * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={95}
                  value={Math.round(ratio * 100)}
                  onChange={(e) =>
                    onUpdate(comp.uid, { potRatio: Number(e.target.value) / 100 })
                  }
                  className="w-full h-2 rounded-lg appearance-none bg-slate-200 dark:bg-slate-700 accent-[#C2521D] cursor-pointer"
                />
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 dark:text-slate-400 tabular-nums" dir="ltr">
                  <span>R1: {formatSI(r1, 'Ω')}</span>
                  <span>R2: {formatSI(r2, 'Ω')}</span>
                </div>
              </div>
            </div>

            <TunerRow
              label="المقاومة الكلية"
              value={displayVal}
              min={u.min}
              max={u.max}
              step={u.step}
              units={RESISTOR_UNITS}
              activeUnit={u}
              onChangeValue={(v) => {
                const ohms = Math.max(10, v * u.factor);
                onUpdate(comp.uid, {
                  value: ohms,
                  valueLabel: formatSI(ohms, 'Ω'),
                });
              }}
              onChangeUnit={(nextId) => {
                const nextU = RESISTOR_UNITS.find((x) => x.id === nextId) ?? u;
                setUnitOverrides((prev) => ({ ...prev, [comp.uid]: nextU.id }));
                const clampedDisplay = Math.max(nextU.min, Math.min(nextU.max, displayVal));
                const ohms = clampedDisplay * nextU.factor;
                onUpdate(comp.uid, {
                  value: ohms,
                  valueLabel: formatWithUnit(clampedDisplay, nextU.label),
                });
              }}
            />
          </div>
        );
      }

      case 'capacitor': {
        const u = getCapUnit();
        const displayVal = comp.value / u.factor;
        const isElec = comp.isElectrolytic !== false;
        const vMax = comp.voltageRating ?? (isElec ? 25 : 50);
        return (
          <div className="space-y-3">
            {/* Electrolytic vs Ceramic toggle */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                نوع المكثف
              </span>
              <div className="inline-flex p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() =>
                    onUpdate(comp.uid, { isElectrolytic: true, polarized: true })
                  }
                  className={`px-2.5 h-7 rounded-lg text-[11px] font-bold transition-colors ${
                    isElec
                      ? 'bg-white dark:bg-[#161B22] text-[#C2521D] shadow-sm'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  إلكتروليتي (+/−)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdate(comp.uid, { isElectrolytic: false, polarized: false })
                  }
                  className={`px-2.5 h-7 rounded-lg text-[11px] font-bold transition-colors ${
                    !isElec
                      ? 'bg-white dark:bg-[#161B22] text-[#C2521D] shadow-sm'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  سيراميك
                </button>
              </div>
            </div>

            <TunerRow
              label="السعة الكهربائية"
              value={displayVal}
              min={u.min}
              max={u.max}
              step={u.step}
              sliderMax={u.id === 'µF' ? 4700 : 999}
              units={CAP_UNITS}
              activeUnit={u}
              onChangeValue={(v) => {
                const farads = Math.max(1e-12, v * u.factor);
                onUpdate(comp.uid, {
                  value: farads,
                  valueLabel: formatSI(farads, 'F'),
                });
              }}
              onChangeUnit={(nextId) => {
                const nextU = CAP_UNITS.find((x) => x.id === nextId) ?? u;
                setUnitOverrides((prev) => ({ ...prev, [comp.uid]: nextU.id }));
                const clampedDisplay = Math.max(nextU.min, Math.min(nextU.max, displayVal));
                const farads = clampedDisplay * nextU.factor;
                onUpdate(comp.uid, {
                  value: farads,
                  valueLabel: formatWithUnit(clampedDisplay, nextU.label),
                });
              }}
            />

            <TunerRow
              label="أقصى جهد (V)"
              value={vMax}
              min={6}
              max={450}
              step={1}
              sliderMax={100}
              unitSuffix="V"
              quickValues={[16, 25, 35, 50]}
              onChangeValue={(v) => onUpdate(comp.uid, { voltageRating: Math.max(1, v) })}
            />
          </div>
        );
      }

      case 'inductor': {
        const u = getIndUnit();
        const displayVal = comp.value / u.factor;
        return (
          <div className="space-y-3">
            <TunerRow
              label="الحث الذاتي"
              value={displayVal}
              min={u.min}
              max={u.max}
              step={u.step}
              units={IND_UNITS}
              activeUnit={u}
              onChangeValue={(v) => {
                const henries = Math.max(1e-6, v * u.factor);
                onUpdate(comp.uid, {
                  value: henries,
                  valueLabel: formatSI(henries, 'H'),
                });
              }}
              onChangeUnit={(nextId) => {
                const nextU = IND_UNITS.find((x) => x.id === nextId) ?? u;
                setUnitOverrides((prev) => ({ ...prev, [comp.uid]: nextU.id }));
                const clampedDisplay = Math.max(nextU.min, Math.min(nextU.max, displayVal));
                const henries = clampedDisplay * nextU.factor;
                onUpdate(comp.uid, {
                  value: henries,
                  valueLabel: formatWithUnit(clampedDisplay, nextU.label),
                });
              }}
            />
            <TunerRow
              label="أقصى تيار"
              value={comp.currentRating ?? 1}
              min={0.1}
              max={20}
              step={0.1}
              sliderMax={10}
              unitSuffix="A"
              onChangeValue={(v) => onUpdate(comp.uid, { currentRating: Math.max(0.05, v) })}
            />
          </div>
        );
      }

      case 'source': {
        const cu = getCurrUnit();
        const currRaw = comp.currentRating ?? 1;
        const currDisplay = currRaw / cu.factor;
        return (
          <div className="space-y-3">
            <TunerRow
              label="جهد البطارية"
              value={comp.value}
              min={1}
              max={60}
              step={0.5}
              sliderMax={48}
              unitSuffix="V"
              quickValues={[5, 9, 12, 24]}
              onChangeValue={(v) => {
                const volts = Math.max(0.5, v);
                onUpdate(comp.uid, {
                  value: volts,
                  voltageRating: volts,
                  valueLabel: `${cleanNum(volts)}V`,
                });
              }}
            />
            <TunerRow
              label="أقصى تيار"
              value={currDisplay}
              min={cu.min}
              max={cu.max}
              step={cu.step}
              sliderMax={cu.id === 'A' ? 10 : 999}
              units={CURR_UNITS}
              activeUnit={cu}
              onChangeValue={(v) => {
                const amps = Math.max(0.01, v * cu.factor);
                onUpdate(comp.uid, { currentRating: amps });
              }}
              onChangeUnit={(nextId) => {
                const nextU = CURR_UNITS.find((x) => x.id === nextId) ?? cu;
                setCurrUnitOverrides((prev) => ({ ...prev, [comp.uid]: nextU.id }));
              }}
            />
          </div>
        );
      }

      case 'ac_mains': {
        return (
          <div className="space-y-3">
            <TunerRow
              label="الجهد الفعّال (RMS)"
              value={comp.value}
              min={5}
              max={250}
              step={1}
              unitSuffix="V~"
              quickValues={[12, 110, 220]}
              onChangeValue={(v) => {
                const volts = Math.max(1, v);
                onUpdate(comp.uid, {
                  value: volts,
                  voltageRating: volts,
                  valueLabel: `${cleanNum(volts)}V~`,
                });
              }}
            />
            <TunerRow
              label="التردد"
              value={comp.frequencyHz ?? 50}
              min={1}
              max={400}
              step={1}
              sliderMax={120}
              unitSuffix="Hz"
              quickValues={[50, 60]}
              onChangeValue={(v) => onUpdate(comp.uid, { frequencyHz: Math.max(1, v) })}
            />
            <TunerRow
              label="أقصى تيار"
              value={comp.currentRating ?? 10}
              min={0.5}
              max={30}
              step={0.5}
              sliderMax={20}
              unitSuffix="A"
              onChangeValue={(v) => onUpdate(comp.uid, { currentRating: Math.max(0.1, v) })}
            />
          </div>
        );
      }

      case 'led': {
        const vf = comp.forwardVoltage ?? 2.0;
        const iMaxMa = (comp.currentRating ?? 0.02) * 1000;
        return (
          <div className="space-y-3">
            {/* LED Color picker */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                لون الإضاءة
              </span>
              <div className="flex items-center gap-1.5">
                {LED_COLORS.map((col) => {
                  const active = (comp.colorVariant ?? '#EF4444').toUpperCase() === col.hex;
                  return (
                    <button
                      key={col.hex}
                      type="button"
                      title={col.name}
                      onClick={() =>
                        onUpdate(comp.uid, {
                          colorVariant: col.hex,
                          forwardVoltage: col.vf,
                          value: col.vf,
                          valueLabel: `${col.vf.toFixed(1)}V`,
                        })
                      }
                      className={`w-7 h-7 rounded-full border-2 transition-transform ${
                        active
                          ? 'scale-110 border-[#C2521D] ring-2 ring-[#C2521D]/30'
                          : 'border-slate-300 dark:border-slate-600'
                      }`}
                      style={{ backgroundColor: col.hex }}
                    />
                  );
                })}
              </div>
            </div>

            <TunerRow
              label="جهد التشغيل (Vf)"
              value={vf}
              min={1.5}
              max={4.0}
              step={0.1}
              unitSuffix="V"
              onChangeValue={(v) => {
                const clamped = Math.max(1.0, Math.min(5.0, v));
                onUpdate(comp.uid, {
                  forwardVoltage: clamped,
                  value: clamped,
                  valueLabel: `${clamped.toFixed(1)}V`,
                });
              }}
            />

            <TunerRow
              label="أقصى تيار"
              value={iMaxMa}
              min={5}
              max={300}
              step={5}
              sliderMax={100}
              unitSuffix="mA"
              quickValues={[20, 30, 50]}
              onChangeValue={(v) =>
                onUpdate(comp.uid, { currentRating: Math.max(0.001, v / 1000) })
              }
            />
          </div>
        );
      }

      case 'zener': {
        const vz = comp.zenerVoltage ?? 5.1;
        const iMaxMa = (comp.currentRating ?? 0.1) * 1000;
        return (
          <div className="space-y-3">
            <TunerRow
              label="جهد الانهيار (Vz)"
              value={vz}
              min={1.8}
              max={68}
              step={0.1}
              sliderMax={24}
              unitSuffix="V"
              quickValues={[3.3, 5.1, 9.1, 12]}
              onChangeValue={(v) => {
                const nextVz = Math.max(1.5, v);
                onUpdate(comp.uid, {
                  zenerVoltage: nextVz,
                  voltageRating: nextVz,
                  value: nextVz,
                  valueLabel: `${cleanNum(nextVz)}V`,
                });
              }}
            />
            <TunerRow
              label="أقصى تيار"
              value={iMaxMa}
              min={5}
              max={500}
              step={5}
              sliderMax={250}
              unitSuffix="mA"
              onChangeValue={(v) =>
                onUpdate(comp.uid, { currentRating: Math.max(0.005, v / 1000) })
              }
            />
          </div>
        );
      }

      case 'diode': {
        return (
          <div className="space-y-3">
            <TunerRow
              label="جهد الهبوط (Vf)"
              value={comp.forwardVoltage ?? 0.7}
              min={0.2}
              max={1.5}
              step={0.05}
              unitSuffix="V"
              quickValues={[0.3, 0.7]}
              onChangeValue={(v) =>
                onUpdate(comp.uid, {
                  forwardVoltage: Math.max(0.1, v),
                  value: Math.max(0.1, v),
                  valueLabel: `${cleanNum(v)}V / ${cleanNum(comp.currentRating ?? 1)}A`,
                })
              }
            />
            <TunerRow
              label="أقصى تيار"
              value={comp.currentRating ?? 1}
              min={0.1}
              max={10}
              step={0.1}
              unitSuffix="A"
              onChangeValue={(v) =>
                onUpdate(comp.uid, {
                  currentRating: Math.max(0.05, v),
                  valueLabel: `${cleanNum(comp.forwardVoltage ?? 0.7)}V / ${cleanNum(v)}A`,
                })
              }
            />
          </div>
        );
      }

      case 'fuse': {
        const cu = getCurrUnit();
        const currRaw = comp.currentRating ?? comp.value ?? 1;
        const currDisplay = currRaw / cu.factor;
        return (
          <TunerRow
            label="تيار القطع"
            value={currDisplay}
            min={cu.min}
            max={cu.max}
            step={cu.step}
            sliderMax={cu.id === 'A' ? 15 : 999}
            units={CURR_UNITS}
            activeUnit={cu}
            onChangeValue={(v) => {
              const amps = Math.max(0.01, v * cu.factor);
              onUpdate(comp.uid, {
                value: amps,
                currentRating: amps,
                valueLabel: formatSI(amps, 'A').replace(/\s+/g, ''),
              });
            }}
            onChangeUnit={(nextId) => {
              const nextU = CURR_UNITS.find((x) => x.id === nextId) ?? cu;
              setCurrUnitOverrides((prev) => ({ ...prev, [comp.uid]: nextU.id }));
            }}
          />
        );
      }

      case 'regulator': {
        const vOut = comp.vOut ?? comp.value ?? 5;
        const regPresets = [
          { label: '7805 (5V)', code: 'L7805', v: 5 },
          { label: '7812 (12V)', code: 'L7812', v: 12 },
          { label: '7905 (-5V)', code: 'L7905', v: -5 },
          { label: 'LM317', code: 'LM317', v: 3.3 },
        ];
        return (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1">
              {regPresets.map((p) => {
                const active = comp.code === p.code;
                return (
                  <button
                    key={p.code}
                    type="button"
                    onClick={() =>
                      onUpdate(comp.uid, {
                        code: p.code,
                        variant: p.code,
                        vOut: p.v,
                        value: Math.abs(p.v),
                        valueLabel: `${cleanNum(p.v)}V`,
                      })
                    }
                    className={`px-2 py-1 rounded-md text-[10px] font-bold font-mono transition-colors ${
                      active
                        ? 'bg-[#C2521D] text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
            <TunerRow
              label="جهد الخرج (Vout)"
              value={vOut}
              min={-24}
              max={24}
              step={0.1}
              unitSuffix="V"
              quickValues={[3.3, 5, 9, 12]}
              onChangeValue={(v) => {
                const nextV = v === 0 ? 1.25 : v;
                const code =
                  Math.abs(nextV - 5) < 0.05
                    ? 'L7805'
                    : Math.abs(nextV + 5) < 0.05
                    ? 'L7905'
                    : Math.abs(nextV - 9) < 0.05
                    ? 'L7809'
                    : Math.abs(nextV - 12) < 0.05
                    ? 'L7812'
                    : comp.code === 'LM317'
                    ? 'LM317'
                    : `REG-${cleanNum(nextV)}V`;
                onUpdate(comp.uid, {
                  code,
                  vOut: nextV,
                  value: Math.abs(nextV),
                  valueLabel: `${cleanNum(nextV)}V`,
                });
              }}
            />
            <TunerRow
              label="أقصى تيار"
              value={comp.currentRating ?? 1.5}
              min={0.1}
              max={5}
              step={0.1}
              unitSuffix="A"
              onChangeValue={(v) => onUpdate(comp.uid, { currentRating: Math.max(0.1, v) })}
            />
          </div>
        );
      }

      case 'transformer': {
        return (
          <div className="space-y-3">
            <TunerRow
              label="جهد الثانوي (AC)"
              value={comp.value}
              min={3}
              max={48}
              step={1}
              unitSuffix="V~"
              quickValues={[9, 12, 15, 24]}
              onChangeValue={(v) => {
                const vSec = Math.max(1, v);
                onUpdate(comp.uid, {
                  value: vSec,
                  voltageRating: vSec,
                  turnsRatio: 220 / vSec,
                  code: `TR-220/${cleanNum(vSec)}`,
                  valueLabel: `220→${cleanNum(vSec)}V`,
                });
              }}
            />
            <TunerRow
              label="أقصى تيار"
              value={comp.currentRating ?? 2}
              min={0.2}
              max={10}
              step={0.2}
              unitSuffix="A"
              onChangeValue={(v) => onUpdate(comp.uid, { currentRating: Math.max(0.1, v) })}
            />
          </div>
        );
      }

      case 'switch': {
        const closed = comp.switchClosed !== false;
        return (
          <button
            type="button"
            onClick={() => onUpdate(comp.uid, { switchClosed: !closed })}
            className={`w-full h-10 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors ${
              closed
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100'
            }`}
          >
            <Power className="w-4 h-4" />
            {closed ? 'الحالة: مغلق (ON) — اضغط للفتح' : 'الحالة: مفتوح (OFF) — اضغط للإغلاق'}
          </button>
        );
      }

      case 'relay': {
        return (
          <div className="space-y-3">
            <TunerRow
              label="جهد الملف (Coil)"
              value={comp.voltageRating ?? comp.value ?? 5}
              min={3}
              max={24}
              step={1}
              unitSuffix="V"
              quickValues={[5, 12, 24]}
              onChangeValue={(v) =>
                onUpdate(comp.uid, {
                  value: v,
                  voltageRating: v,
                  valueLabel: `${cleanNum(v)}V ${cleanNum(comp.currentRating ?? 10)}A`,
                })
              }
            />
            <TunerRow
              label="تيار التلامس"
              value={comp.currentRating ?? 10}
              min={1}
              max={30}
              step={1}
              unitSuffix="A"
              onChangeValue={(v) =>
                onUpdate(comp.uid, {
                  currentRating: v,
                  valueLabel: `${cleanNum(comp.voltageRating ?? 5)}V ${cleanNum(v)}A`,
                })
              }
            />
          </div>
        );
      }

      case 'bjt': {
        const activeVar = comp.variant === 'PNP' ? 'PNP' : 'NPN';
        return (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">نوع الترانزستور</span>
              <div className="flex gap-1">
                {(['NPN', 'PNP'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() =>
                      onUpdate(comp.uid, {
                        variant: v,
                        code: v === 'PNP' ? '2N3906' : '2N2222',
                        valueLabel: v,
                      })
                    }
                    className={`px-3 py-1 rounded-md text-[10.5px] font-bold font-mono ${
                      activeVar === v
                        ? 'bg-[#C2521D] text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
            <TunerRow
              label="أقصى تيار مجمّع"
              value={(comp.currentRating ?? 0.6) * 1000}
              min={50}
              max={3000}
              step={50}
              sliderMax={1500}
              unitSuffix="mA"
              onChangeValue={(v) => onUpdate(comp.uid, { currentRating: Math.max(0.05, v / 1000) })}
            />
          </div>
        );
      }

      case 'mosfet': {
        const activeVar = comp.variant === 'P-CH' ? 'P-CH' : 'N-CH';
        return (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">قناة الـ MOSFET</span>
              <div className="flex gap-1">
                {(['N-CH', 'P-CH'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() =>
                      onUpdate(comp.uid, {
                        variant: v,
                        code: v === 'P-CH' ? 'IRF9540' : 'IRLZ44N',
                        valueLabel: v,
                      })
                    }
                    className={`px-3 py-1 rounded-md text-[10.5px] font-bold font-mono ${
                      activeVar === v
                        ? 'bg-[#C2521D] text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
            <TunerRow
              label="مقاومة التشغيل (Rds-on)"
              value={comp.resistanceOhm ?? 0.05}
              min={0.01}
              max={2}
              step={0.01}
              unitSuffix="Ω"
              onChangeValue={(v) => onUpdate(comp.uid, { resistanceOhm: Math.max(0.005, v) })}
            />
          </div>
        );
      }

      case 'logic': {
        const gates = ['AND', 'OR', 'NOT', 'NAND', 'NOR', 'XOR'] as const;
        const activeGate = comp.logicGate ?? 'AND';
        return (
          <div className="space-y-2">
            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 block">نوع البوابة المنطقية</span>
            <div className="grid grid-cols-6 gap-1">
              {gates.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => onUpdate(comp.uid, { logicGate: g, valueLabel: g })}
                  className={`py-1.5 rounded-md text-[10px] font-bold font-mono ${
                    activeGate === g
                      ? 'bg-[#C2521D] text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
        );
      }

      case 'mcu': {
        const mcus = [
          { id: 'Arduino', code: 'ATmega328P', v: 5, label: 'Arduino 5V' },
          { id: 'ESP8266', code: 'ESP-12F', v: 3.3, label: 'ESP8266 3.3V' },
          { id: 'ESP32', code: 'ESP32-WROOM', v: 3.3, label: 'ESP32 3.3V' },
        ];
        const activeMcu = comp.variant ?? 'Arduino';
        return (
          <div className="space-y-2">
            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 block">المتحكم الدقيق</span>
            <div className="grid grid-cols-3 gap-1">
              {mcus.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() =>
                    onUpdate(comp.uid, {
                      variant: m.id,
                      code: m.code,
                      voltageRating: m.v,
                      value: m.v,
                      valueLabel: m.label,
                    })
                  }
                  className={`py-1.5 px-1 rounded-md text-[10px] font-bold font-mono ${
                    activeMcu === m.id
                      ? 'bg-[#C2521D] text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {m.id}
                </button>
              ))}
            </div>
          </div>
        );
      }

      default: {
        const extUi = renderExtendedInspector({ comp, onUpdate });
        if (extUi) return extUi;
        const megaUi = renderMegaInspector({ comp, onUpdate });
        if (megaUi) return megaUi;
        const benchUi = renderBenchInspector({ comp, onUpdate });
        if (benchUi) return benchUi;
        return (
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            يمكنك تدوير هذا المكوّن، عكس قطبيته، أو حذفه من الأزرار بالأعلى.
          </p>
        );
      }
    }
  };

  return (
    <div
      data-interactive="true"
      className="absolute bottom-3 right-2.5 left-14 sm:left-1/2 sm:-translate-x-1/2 sm:w-[430px] z-30 rounded-2xl bg-white/95 dark:bg-[#161B22]/95 backdrop-blur-md border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
    >
      {/* Header row with live preview thumbnail, title, telemetry & actions */}
      <div className="px-3 py-2 flex items-center gap-2.5 border-b border-slate-200/70 dark:border-slate-800">
        <div className="w-11 h-9 rounded-lg bg-[#FAF8F4] dark:bg-[#0D1015] border border-slate-200/70 dark:border-slate-800 flex items-center justify-center shrink-0">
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
              sensorLevel: comp.sensorLevel,
              rgbColor: comp.rgbColor,
              digitValue: comp.digitValue,
              displayText: comp.displayText,
              meterMode: comp.meterMode,
              irradiancePct: comp.irradiancePct,
              deltaT: comp.deltaT,
              switchPos: comp.switchPos,
              pinCount: comp.pinCount,
              waveform: comp.waveform,
            }}
            sizeClass="w-10 h-8"
          />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
              {comp.nameAr}
            </span>
            <ToolHelpButton
              toolId={
                comp.category === 'multimeter'
                  ? 'multimeter'
                  : comp.category === 'oscilloscope'
                  ? 'oscilloscope'
                  : 'manual_tuner'
              }
              placement="top"
            />
          </div>
          <div className="flex items-center gap-1 text-[10.5px] font-mono text-slate-500 dark:text-slate-400 tabular-nums truncate" dir="ltr">
            <span className="truncate">
              {comp.valueLabel}
              {comp.category === 'ac_mains' ? ` · ${comp.frequencyHz ?? 50}Hz` : ''}
              {comp.category === 'resistor' ? ` · ${comp.powerRating ?? 0.25}W` : ''}
              {comp.category === 'capacitor' ? ` · ${comp.voltageRating ?? 25}V` : ''}
              {running && telemetry
                ? ` | ${formatSI(telemetry.voltageAcross, 'V')} · ${formatSI(telemetry.currentA, 'A')} · ${Math.round(telemetry.tempC)}°C`
                : ''}
            </span>
            {running && telemetry && <ToolHelpButton toolId="temp_indicator" placement="top" />}
          </div>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <ToolHelpButton toolId="rotate_handle" placement="top" />
          <button
            type="button"
            onClick={() => onRotate(comp.uid, 90)}
            title="تدوير 90°"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onRotate(comp.uid, 180)}
            title="عكس القطبية 180°"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <FlipHorizontal2 className="w-3.5 h-3.5" />
          </button>
          {isDamaged && (
            <button
              type="button"
              onClick={() => onRepair(comp.uid)}
              title="إصلاح"
              className="w-8 h-8 rounded-lg flex items-center justify-center bg-emerald-600 text-white hover:bg-emerald-700"
            >
              <Wrench className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onDelete(comp.uid)}
            title="حذف"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            title={collapsed ? 'توسيع' : 'طي'}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {collapsed ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            title="إغلاق المحرر"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Collapsible Manual Tuner Body */}
      {!collapsed && (
        <div className="px-3.5 py-3 max-h-[38vh] overflow-y-auto">
          {renderControls()}
        </div>
      )}
    </div>
  );
}
