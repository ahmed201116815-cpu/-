import type { BoardComponent, ComponentTelemetry } from '../types';

interface Props {
  comp: BoardComponent;
  telemetry?: ComponentTelemetry;
  running: boolean;
  safeId: string;
  isCharred: boolean;
}

const MATRIX_PATTERNS: Record<string, number[][]> = {
  heart: [
    [0,1,1,0,0,1,1,0],
    [1,1,1,1,1,1,1,1],
    [1,1,1,1,1,1,1,1],
    [1,1,1,1,1,1,1,1],
    [0,1,1,1,1,1,1,0],
    [0,0,1,1,1,1,0,0],
    [0,0,0,1,1,0,0,0],
    [0,0,0,0,0,0,0,0],
  ],
  smile: [
    [0,0,1,1,1,1,0,0],
    [0,1,0,0,0,0,1,0],
    [1,0,1,0,0,1,0,1],
    [1,0,0,0,0,0,0,1],
    [1,0,1,0,0,1,0,1],
    [1,0,0,1,1,0,0,1],
    [0,1,0,0,0,0,1,0],
    [0,0,1,1,1,1,0,0],
  ],
  arrow: [
    [0,0,0,1,1,0,0,0],
    [0,0,1,1,1,1,0,0],
    [0,1,1,1,1,1,1,0],
    [1,1,0,1,1,0,1,1],
    [0,0,0,1,1,0,0,0],
    [0,0,0,1,1,0,0,0],
    [0,0,0,1,1,0,0,0],
    [0,0,0,1,1,0,0,0],
  ],
  full: Array.from({ length: 8 }, () => Array(8).fill(1)),
  checker: Array.from({ length: 8 }, (_, r) =>
    Array.from({ length: 8 }, (_, c) => ((r + c) % 2 === 0 ? 1 : 0))
  ),
};

/**
 * Photorealistic industrial SVG renderer for the 30 extended modules:
 * Motors & Actuators, Advanced Power & Battery, Displays & IO, and Driver/Control ICs.
 */
export function renderExtendedPartSVG({
  comp,
  telemetry,
  running,
  safeId,
  isCharred,
}: Props) {
  const v = telemetry?.voltageAcross ?? 0;
  const powered = running && v >= 0.6 && !isCharred;
  const bright = running ? (telemetry?.ledBrightness ?? (powered ? 0.85 : 0)) : 0;
  const spinClass =
    powered && (telemetry?.rpm ?? 0) > 10
      ? telemetry?.direction === 'CCW'
        ? 'animate-spin-ccw'
        : 'animate-spin-cw'
      : '';

  switch (comp.category) {
    /* === 1. MOTORS & ACTUATORS === */
    case 'dc_motor':
      return (
        <g>
          <line x1="-54" y1="0" x2="-34" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4.2" />
          <line x1="34" y1="0" x2="54" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4.2" />
          <circle cx="0" cy="2" r="35" fill="rgba(15,23,42,0.25)" />
          <circle cx="0" cy="0" r="34" fill={isCharred ? `url(#charredBody-${safeId})` : `url(#metal-${safeId})`} stroke="#334155" strokeWidth="1.5" />
          <circle cx="0" cy="0" r="26" fill="#1E293B" stroke="#475569" strokeWidth="1" />
          <g className={spinClass}>
            <line x1="-18" y1="0" x2="18" y2="0" stroke="#CBD5E1" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="0" y1="-18" x2="0" y2="18" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="0" cy="0" r="7" fill={`url(#brass-${safeId})`} stroke="#78350F" strokeWidth="1" />
          </g>
          <text x="-43" y="-7" textAnchor="middle" fill="#DC2626" fontSize="9" fontWeight="900">+</text>
          <text x="43" y="-7" textAnchor="middle" fill="#475569" fontSize="10" fontWeight="900">−</text>
          <text x="0" y="45" textAnchor="middle" fill="#1E293B" className="dark:fill-slate-100" fontSize="8.8" fontWeight="800" fontFamily="IBM Plex Mono">
            DC {comp.voltageRating ?? 12}V
          </text>
        </g>
      );

    case 'servo': {
      const ang = (comp.servoAngle ?? 90) - 90;
      return (
        <g>
          <line x1="-24" y1="26" x2="-24" y2="44" stroke="#DC2626" strokeWidth="3.6" />
          <line x1="0" y1="26" x2="0" y2="44" stroke="#334155" strokeWidth="3.6" />
          <line x1="24" y1="26" x2="24" y2="44" stroke="#F59E0B" strokeWidth="3.6" />
          <rect x="-44" y="-22" width="88" height="48" rx="6" fill="rgba(15,23,42,0.24)" transform="translate(2,4)" />
          <rect x="-44" y="-23" width="88" height="48" rx="6" fill={isCharred ? '#18181B' : '#1D4ED8'} stroke="#1E3A8A" strokeWidth="1.4" />
          <rect x="-52" y="-11" width="8" height="24" rx="2" fill="#1E40AF" />
          <rect x="44" y="-11" width="8" height="24" rx="2" fill="#1E40AF" />
          <circle cx="-18" cy="1" r="17" fill="#0F172A" fillOpacity="0.35" />
          <g transform={`rotate(${ang} -18 1)`}>
            <rect x="-24" y="-34" width="12" height="40" rx="6" fill="#F8FAFC" stroke="#475569" strokeWidth="1" />
            <circle cx="-18" cy="-24" r="2.2" fill="#64748B" />
            <circle cx="-18" cy="-16" r="2.2" fill="#64748B" />
            <circle cx="-18" cy="1" r="6" fill={`url(#metal-${safeId})`} stroke="#334155" strokeWidth="1" />
          </g>
          <text x="20" y="-4" textAnchor="middle" fill="#FFFFFF" fontSize="8.5" fontWeight="800" fontFamily="IBM Plex Mono">SG90</text>
          <text x="20" y="9" textAnchor="middle" fill="#BFDBFE" fontSize="8" fontWeight="700" fontFamily="IBM Plex Mono">{comp.servoAngle ?? 90}°</text>
        </g>
      );
    }

    case 'stepper': {
      const ang = ((comp.stepCount ?? 0) * 1.8) % 360;
      return (
        <g>
          <line x1="-54" y1="-18" x2="-35" y2="-18" stroke="#EF4444" strokeWidth="3" />
          <line x1="-54" y1="18" x2="-35" y2="18" stroke="#3B82F6" strokeWidth="3" />
          <line x1="35" y1="-18" x2="54" y2="-18" stroke="#22C55E" strokeWidth="3" />
          <line x1="35" y1="18" x2="54" y2="18" stroke="#F59E0B" strokeWidth="3" />
          <rect x="-36" y="-36" width="72" height="72" rx="7" fill={`url(#absDark-${safeId})`} stroke="#09090B" strokeWidth="1.5" />
          <circle cx="0" cy="0" r="24" fill={`url(#metal-${safeId})`} stroke="#334155" strokeWidth="1" />
          <g transform={`rotate(${ang} 0 0)`}>
            <line x1="0" y1="0" x2="0" y2="-19" stroke="#C2521D" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="0" cy="0" r="6" fill="#1E293B" />
          </g>
          <text x="0" y="47" textAnchor="middle" fill="#1E293B" className="dark:fill-slate-100" fontSize="8.5" fontWeight="800" fontFamily="IBM Plex Mono">
            STEP {comp.stepCount ?? 0}
          </text>
        </g>
      );
    }

    case 'solenoid': {
      const pull = powered ? -10 : 0;
      return (
        <g>
          <line x1="-54" y1="0" x2="-34" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4" />
          <line x1="34" y1="0" x2="54" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4" />
          {/* Steel plunger moving inward when energized */}
          <rect x={-10} y={-40 + Math.abs(pull)} width="20" height="24" rx="3" fill={`url(#metal-${safeId})`} stroke="#334155" strokeWidth="1" />
          <rect x="-34" y="-18" width="68" height="36" rx="5" fill={`url(#copperGrad-${safeId})`} stroke="#78350F" strokeWidth="1.2" />
          <rect x="-36" y="-20" width="8" height="40" rx="2" fill="#334155" />
          <rect x="28" y="-20" width="8" height="40" rx="2" fill="#334155" />
          <text x="0" y="4" textAnchor="middle" fill="#FFFBEB" fontSize="8" fontWeight="800" fontFamily="IBM Plex Mono">
            {powered ? 'PULL!' : 'COIL'}
          </text>
        </g>
      );
    }

    case 'water_pump':
      return (
        <g>
          <line x1="-54" y1="0" x2="-34" y2="0" stroke="#DC2626" strokeWidth="3.8" />
          <line x1="34" y1="0" x2="54" y2="0" stroke="#334155" strokeWidth="3.8" />
          <rect x="-10" y="-42" width="20" height="16" rx="3" fill="#0EA5E9" stroke="#0369A1" strokeWidth="1" />
          <circle cx="0" cy="0" r="32" fill="#0284C7" stroke="#0C4A6E" strokeWidth="1.6" />
          <circle cx="0" cy="0" r="22" fill="#E0F2FE" fillOpacity="0.88" stroke="#0369A1" strokeWidth="1" />
          <g className={spinClass}>
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <rect key={deg} x="-2.5" y="-18" width="5" height="18" rx="2" fill="#0369A1" transform={`rotate(${deg})`} />
            ))}
            <circle cx="0" cy="0" r="5" fill="#0C4A6E" />
          </g>
          <text x="0" y="43" textAnchor="middle" fill="#0369A1" className="dark:fill-sky-300" fontSize="8.5" fontWeight="800" fontFamily="IBM Plex Mono">
            PUMP {comp.voltageRating ?? 12}V
          </text>
        </g>
      );

    case 'peltier': {
      const dt = telemetry?.deltaTempC ?? 0;
      const coldColor = powered ? (dt >= 0 ? '#0284C7' : '#DC2626') : '#E2E8F0';
      const hotColor = powered ? (dt >= 0 ? '#DC2626' : '#0284C7') : '#CBD5E1';
      return (
        <g>
          <line x1="-54" y1="0" x2="-36" y2="0" stroke="#DC2626" strokeWidth="3.8" />
          <line x1="36" y1="0" x2="54" y2="0" stroke="#0F172A" strokeWidth="3.8" />
          <rect x="-36" y="-32" width="72" height="64" rx="4" fill="#F8FAFC" stroke="#475569" strokeWidth="1.5" />
          <rect x="-32" y="-28" width="32" height="56" rx="2" fill={coldColor} opacity="0.82" />
          <rect x="0" y="-28" width="32" height="56" rx="2" fill={hotColor} opacity="0.82" />
          <text x="-16" y="4" textAnchor="middle" fill={powered ? '#FFF' : '#0F172A'} fontSize="8.5" fontWeight="900">
            {powered ? (dt >= 0 ? '❄' : '🔥') : '−'}
          </text>
          <text x="16" y="4" textAnchor="middle" fill={powered ? '#FFF' : '#0F172A'} fontSize="8.5" fontWeight="900">
            {powered ? (dt >= 0 ? '🔥' : '❄') : '+'}
          </text>
          <text x="0" y="44" textAnchor="middle" fill="#1E293B" className="dark:fill-slate-100" fontSize="8.2" fontWeight="800" fontFamily="IBM Plex Mono">
            TEC1-12706
          </text>
        </g>
      );
    }

    case 'dc_fan':
      return (
        <g>
          <line x1="-54" y1="0" x2="-34" y2="0" stroke="#DC2626" strokeWidth="3.6" />
          <line x1="34" y1="0" x2="54" y2="0" stroke="#334155" strokeWidth="3.6" />
          <rect x="-35" y="-35" width="70" height="70" rx="8" fill="#18181B" stroke="#09090B" strokeWidth="1.5" />
          <circle cx="0" cy="0" r="29" fill="#0F172A" stroke="#334155" strokeWidth="1" />
          <g className={spinClass}>
            {[0, 51, 102, 153, 204, 255, 306].map((deg) => (
              <ellipse key={deg} cx="0" cy="-15" rx="5.5" ry="12" fill="#475569" stroke="#64748B" strokeWidth="0.7" transform={`rotate(${deg})`} />
            ))}
            <circle cx="0" cy="0" r="9" fill="#27272A" stroke="#94A3B8" strokeWidth="1" />
          </g>
          <text x="0" y="47" textAnchor="middle" fill="#1E293B" className="dark:fill-slate-100" fontSize="8.2" fontWeight="800" fontFamily="IBM Plex Mono">
            FAN {comp.voltageRating ?? 12}V
          </text>
        </g>
      );

    /* === 2. ADVANCED POWER & BATTERY MODULES === */
    case 'tp4056': {
      const charging = powered && (telemetry?.currentA ?? 0) > 0.05;
      const done = powered && !charging;
      return (
        <g>
          <rect x="-48" y="-30" width="96" height="60" rx="5" fill="#1D4ED8" stroke="#1E3A8A" strokeWidth="1.5" />
          <rect x="-60" y="-11" width="12" height="22" rx="2" fill={`url(#metal-${safeId})`} stroke="#475569" strokeWidth="0.8" />
          <rect x="-12" y="-14" width="24" height="28" rx="2" fill="#18181B" />
          <circle cx="28" cy="-10" r="4.5" fill={charging ? '#EF4444' : '#7F1D1D'} />
          <circle cx="28" cy="10" r="4.5" fill={done ? '#22C55E' : '#14532D'} />
          <text x="0" y="23" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontWeight="800" fontFamily="IBM Plex Mono">TP4056</text>
          <text x="-43" y="-16" fill="#FEF08A" fontSize="6.5" fontWeight="800">IN+</text>
          <text x="44" y="-16" textAnchor="end" fill="#BFDBFE" fontSize="6.5" fontWeight="800">B+</text>
        </g>
      );
    }

    case 'bms': {
      const cells = comp.bmsSeries ?? 1;
      const tripped = telemetry?.status === 'blocked';
      return (
        <g>
          <rect x="-48" y="-28" width="96" height="56" rx="5" fill="#065F46" stroke="#064E3B" strokeWidth="1.5" />
          <rect x="-32" y="-16" width="22" height="20" rx="2" fill="#18181B" />
          <rect x="-4" y="-16" width="22" height="20" rx="2" fill="#18181B" />
          <circle cx="32" cy="-6" r="5" fill={tripped ? '#EF4444' : powered ? '#4ADE80' : '#064E3B'} />
          <text x="0" y="19" textAnchor="middle" fill="#ECFDF5" fontSize="9" fontWeight="800" fontFamily="IBM Plex Mono">
            BMS {cells}S {tripped ? 'TRIP!' : 'OK'}
          </text>
        </g>
      );
    }

    case 'buck_boost': {
      const isBoost = comp.buckMode === 'boost';
      return (
        <g>
          <rect x="-50" y="-30" width="100" height="60" rx="5" fill={isBoost ? '#7C2D12' : '#0C4A6E'} stroke="#0F172A" strokeWidth="1.5" />
          {/* Toroid inductor */}
          <circle cx="-22" cy="-2" r="14" fill="#1E293B" stroke="#F97316" strokeWidth="4" />
          {/* Blue multi-turn trimmer pot */}
          <rect x="8" y="-18" width="22" height="20" rx="2" fill="#2563EB" stroke="#1E3A8A" strokeWidth="1" />
          <circle cx="24" cy="-8" r="4" fill={`url(#brass-${safeId})`} />
          <line x1="21.5" y1="-8" x2="26.5" y2="-8" stroke="#451A03" strokeWidth="1.2" />
          <text x="0" y="21" textAnchor="middle" fill="#FFFFFF" fontSize="7.6" fontWeight="800" fontFamily="IBM Plex Mono">
            {isBoost ? 'MT3608' : 'LM2596'} {(comp.vOut ?? comp.value).toFixed(1)}V
          </text>
        </g>
      );
    }

    case 'supercap':
      return (
        <g>
          <line x1="-18" y1="22" x2="-18" y2="40" stroke={`url(#metal-${safeId})`} strokeWidth="4" />
          <line x1="18" y1="22" x2="18" y2="40" stroke={`url(#metal-${safeId})`} strokeWidth="4" />
          <rect x="-30" y="-26" width="60" height="50" rx="10" fill={isCharred ? '#18181B' : '#0F766E'} stroke="#042F2E" strokeWidth="1.5" />
          <rect x="10" y="-26" width="12" height="50" fill="#E2E8F0" opacity="0.92" />
          <ellipse cx="0" cy="-26" rx="30" ry="8" fill={`url(#metal-${safeId})`} stroke="#334155" strokeWidth="1" />
          <text x="-8" y="0" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="900" fontFamily="IBM Plex Mono">
            {comp.valueLabel}
          </text>
          <text x="-8" y="13" textAnchor="middle" fill="#99F6E4" fontSize="7.5" fontWeight="700" fontFamily="IBM Plex Mono">
            {comp.voltageRating ?? 5.5}V MAX
          </text>
        </g>
      );

    case 'toroid':
      return (
        <g>
          <line x1="-54" y1="0" x2="-24" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4.2" />
          <line x1="24" y1="0" x2="54" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4.2" />
          <circle cx="0" cy="0" r="24" fill="none" stroke="#334155" strokeWidth="13" />
          <circle cx="0" cy="0" r="24" fill="none" stroke={`url(#copperGrad-${safeId})`} strokeWidth="11" strokeDasharray="5 4" />
          <text x="0" y="40" textAnchor="middle" fill="#1E293B" className="dark:fill-slate-100" fontSize="8.8" fontWeight="800" fontFamily="IBM Plex Mono">
            {comp.valueLabel}
          </text>
        </g>
      );

    case 'ssr':
      return (
        <g>
          <rect x="-44" y="-30" width="88" height="60" rx="5" fill="#F1F5F9" stroke="#475569" strokeWidth="1.5" />
          <rect x="-38" y="-24" width="76" height="48" rx="3" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="0.9" />
          <circle cx="-18" cy="-10" r="4" fill={telemetry?.statusLabelAr?.includes('ON') ? '#EF4444' : '#94A3B8'} />
          <text x="6" y="-6" textAnchor="middle" fill="#0F172A" fontSize="10" fontWeight="900" fontFamily="IBM Plex Mono">SSR</text>
          <text x="0" y="10" textAnchor="middle" fill="#334155" fontSize="7.5" fontWeight="700" fontFamily="IBM Plex Mono">
            {comp.currentRating ?? 25}A ISOLATED
          </text>
        </g>
      );

    case 'thermal_timer':
      return (
        <g>
          <rect x="-46" y="-28" width="92" height="56" rx="6" fill="#334155" stroke="#0F172A" strokeWidth="1.5" />
          <circle cx="-18" cy="0" r="15" fill="#F8FAFC" stroke="#475569" strokeWidth="1.2" />
          <line x1="-18" y1="0" x2="-10" y2="-9" stroke="#DC2626" strokeWidth="2.5" strokeLinecap="round" />
          <text x="18" y="-4" textAnchor="middle" fill="#FDE68A" fontSize="9" fontWeight="800" fontFamily="IBM Plex Mono">
            {comp.tripTempC ?? 65}°C
          </text>
          <text x="18" y="10" textAnchor="middle" fill="#CBD5E1" fontSize="7.5" fontWeight="700" fontFamily="IBM Plex Mono">
            {comp.delaySec ?? 5}s
          </text>
        </g>
      );

    /* === 3. DISPLAYS, IO & WIRELESS === */
    case 'led_matrix': {
      const pat = MATRIX_PATTERNS[comp.matrixPattern ?? 'heart'] ?? MATRIX_PATTERNS.heart;
      return (
        <g>
          <line x1="-24" y1="36" x2="-24" y2="48" stroke="#94A3B8" strokeWidth="3.2" />
          <line x1="0" y1="36" x2="0" y2="48" stroke="#94A3B8" strokeWidth="3.2" />
          <line x1="24" y1="36" x2="24" y2="48" stroke="#94A3B8" strokeWidth="3.2" />
          <rect x="-40" y="-40" width="80" height="80" rx="5" fill="#18181B" stroke="#09090B" strokeWidth="1.5" />
          {pat.map((row, r) =>
            row.map((on, c) => (
              <circle
                key={`${r}-${c}`}
                cx={-28 + c * 8}
                cy={-28 + r * 8}
                r="2.7"
                fill={on && powered ? '#EF4444' : '#3F3F46'}
                opacity={on && powered ? Math.max(0.45, bright) : 0.85}
              />
            ))
          )}
        </g>
      );
    }

    case 'led_bar': {
      const litCount = powered ? Math.max(1, Math.min(10, Math.round(bright * 10))) : 0;
      return (
        <g>
          <line x1="-24" y1="20" x2="-24" y2="48" stroke="#94A3B8" strokeWidth="3" />
          <line x1="0" y1="20" x2="0" y2="48" stroke="#94A3B8" strokeWidth="3" />
          <line x1="24" y1="20" x2="24" y2="48" stroke="#94A3B8" strokeWidth="3" />
          <rect x="-54" y="-20" width="108" height="40" rx="4" fill="#18181B" stroke="#09090B" strokeWidth="1.4" />
          {Array.from({ length: 10 }, (_, i) => {
            const on = i < litCount;
            const col = i < 6 ? '#22C55E' : i < 8 ? '#F59E0B' : '#EF4444';
            return (
              <rect
                key={i}
                x={-48 + i * 9.8}
                y="-12"
                width="7.2"
                height="24"
                rx="1.2"
                fill={on ? col : '#27272A'}
              />
            );
          })}
        </g>
      );
    }

    case 'oled_display':
      return (
        <g>
          <line x1="-24" y1="36" x2="-24" y2="48" stroke="#94A3B8" strokeWidth="3.2" />
          <line x1="0" y1="36" x2="0" y2="48" stroke="#94A3B8" strokeWidth="3.2" />
          <line x1="24" y1="36" x2="24" y2="48" stroke="#94A3B8" strokeWidth="3.2" />
          <rect x="-48" y="-36" width="96" height="72" rx="5" fill="#1E3A8A" stroke="#172554" strokeWidth="1.4" />
          <rect x="-42" y="-28" width="84" height="50" rx="3" fill="#09090B" stroke="#334155" strokeWidth="1" />
          <rect x="-42" y="-28" width="84" height="12" rx="2" fill={powered ? '#FACC15' : '#18181B'} opacity="0.22" />
          <text x="0" y="-19" textAnchor="middle" fill={powered ? '#FEF08A' : '#3F3F46'} fontSize="7" fontWeight="800" fontFamily="IBM Plex Mono">
            SSD1306 OLED
          </text>
          <text x="0" y="0" textAnchor="middle" fill={powered ? '#38BDF8' : '#27272A'} fontSize="11" fontWeight="800" fontFamily="IBM Plex Mono">
            {powered ? `${v.toFixed(1)}V` : 'OFF'}
          </text>
          <text x="0" y="14" textAnchor="middle" fill={powered ? '#7DD3FC' : '#27272A'} fontSize="7" fontFamily="IBM Plex Mono">
            {powered ? `${Math.round((telemetry?.currentA ?? 0) * 1000)} mA` : '--'}
          </text>
        </g>
      );

    case 'tft_display':
      return (
        <g>
          <line x1="-24" y1="36" x2="-24" y2="48" stroke="#94A3B8" strokeWidth="3.2" />
          <line x1="0" y1="36" x2="0" y2="48" stroke="#94A3B8" strokeWidth="3.2" />
          <line x1="24" y1="36" x2="24" y2="48" stroke="#94A3B8" strokeWidth="3.2" />
          <rect x="-48" y="-36" width="96" height="72" rx="5" fill="#991B1B" stroke="#450A0A" strokeWidth="1.4" />
          <rect x="-42" y="-30" width="84" height="58" rx="3" fill={powered ? '#0F172A' : '#18181B'} />
          {powered && (
            <>
              <rect x="-36" y="-22" width="22" height="40" rx="2" fill="#22C55E" opacity="0.85" />
              <rect x="-10" y="-12" width="22" height="30" rx="2" fill="#3B82F6" opacity="0.85" />
              <rect x="16" y="-24" width="20" height="42" rx="2" fill="#F59E0B" opacity="0.85" />
            </>
          )}
          <text x="0" y="23" textAnchor="middle" fill={powered ? '#FFFFFF' : '#52525B'} fontSize="6.5" fontWeight="700" fontFamily="IBM Plex Mono">
            TFT COLOR {powered ? `${v.toFixed(1)}V` : 'OFF'}
          </text>
        </g>
      );

    case 'keypad_4x4': {
      const keys = ['1','2','3','A','4','5','6','B','7','8','9','C','*','0','#','D'];
      return (
        <g>
          <line x1="-24" y1="36" x2="-24" y2="46" stroke="#94A3B8" strokeWidth="3" />
          <line x1="0" y1="36" x2="0" y2="46" stroke="#94A3B8" strokeWidth="3" />
          <line x1="24" y1="36" x2="24" y2="46" stroke="#94A3B8" strokeWidth="3" />
          <rect x="-38" y="-38" width="76" height="76" rx="5" fill="#18181B" stroke="#09090B" strokeWidth="1.5" />
          {keys.map((k, idx) => {
            const r = Math.floor(idx / 4);
            const c = idx % 4;
            const active = comp.keyPressed === k;
            const isLetter = ['A','B','C','D'].includes(k);
            return (
              <g key={k} transform={`translate(${-30 + c * 16}, ${-30 + r * 16})`}>
                <rect
                  width="13"
                  height="13"
                  rx="2.5"
                  fill={active ? '#F97316' : isLetter ? '#DC2626' : '#1D4ED8'}
                />
                <text x="6.5" y="9.5" textAnchor="middle" fill="#FFFFFF" fontSize="7" fontWeight="800" fontFamily="IBM Plex Mono">
                  {k}
                </text>
              </g>
            );
          })}
        </g>
      );
    }

    case 'joystick': {
      const dx = ((comp.joystickX ?? 0) / 100) * 14;
      const dy = ((comp.joystickY ?? 0) / 100) * -14;
      return (
        <g>
          <line x1="-30" y1="32" x2="-30" y2="44" stroke="#94A3B8" strokeWidth="3" />
          <line x1="-10" y1="32" x2="-10" y2="44" stroke="#94A3B8" strokeWidth="3" />
          <line x1="10" y1="32" x2="10" y2="44" stroke="#94A3B8" strokeWidth="3" />
          <line x1="30" y1="32" x2="30" y2="44" stroke="#94A3B8" strokeWidth="3" />
          <rect x="-36" y="-34" width="72" height="66" rx="6" fill="#0F172A" stroke="#334155" strokeWidth="1.4" />
          <circle cx="0" cy="-2" r="24" fill="#1E293B" stroke="#475569" strokeWidth="1" />
          <circle cx={dx} cy={-2 + dy} r="13" fill="#334155" stroke="#94A3B8" strokeWidth="1.2" />
          <circle cx={dx - 3} cy={-5 + dy} r="4" fill="#FFFFFF" opacity="0.2" />
        </g>
      );
    }

    case 'rotary_encoder': {
      const ang = ((comp.encoderCount ?? 0) * 18) % 360;
      return (
        <g>
          <line x1="-30" y1="30" x2="-30" y2="44" stroke="#94A3B8" strokeWidth="3" />
          <line x1="-10" y1="30" x2="-10" y2="44" stroke="#94A3B8" strokeWidth="3" />
          <line x1="10" y1="30" x2="10" y2="44" stroke="#94A3B8" strokeWidth="3" />
          <line x1="30" y1="30" x2="30" y2="44" stroke="#94A3B8" strokeWidth="3" />
          <rect x="-34" y="-30" width="68" height="60" rx="6" fill="#065F46" stroke="#064E3B" strokeWidth="1.4" />
          <circle cx="0" cy="0" r="20" fill={`url(#metal-${safeId})`} stroke="#334155" strokeWidth="1.2" />
          <g transform={`rotate(${ang} 0 0)`}>
            <line x1="0" y1="0" x2="0" y2="-16" stroke="#0F172A" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="0" cy="-12" r="2" fill="#F97316" />
          </g>
        </g>
      );
    }

    case 'ir_receiver':
      return (
        <g>
          <line x1="-24" y1="20" x2="-24" y2="46" stroke="#94A3B8" strokeWidth="3" />
          <line x1="0" y1="20" x2="0" y2="46" stroke="#94A3B8" strokeWidth="3" />
          <line x1="24" y1="20" x2="24" y2="46" stroke="#94A3B8" strokeWidth="3" />
          <rect x="-28" y="-22" width="56" height="44" rx="6" fill="#18181B" stroke="#09090B" strokeWidth="1.4" />
          <circle cx="0" cy="0" r="14" fill="#09090B" stroke="#3F3F46" strokeWidth="1.4" />
          <circle cx="-4" cy="-5" r="4" fill="#FFFFFF" opacity="0.22" />
          {comp.irCode && <circle cx="18" cy="-14" r="3.5" fill="#22C55E" />}
          <text x="0" y="34" textAnchor="middle" fill="#475569" className="dark:fill-slate-300" fontSize="7.2" fontWeight="800" fontFamily="IBM Plex Mono">
            IR 38kHz
          </text>
        </g>
      );

    case 'laser_diode': {
      const beamCol = comp.colorVariant ?? '#EF4444';
      return (
        <g>
          <line x1="-50" y1="0" x2="-28" y2="0" stroke="#DC2626" strokeWidth="3.6" />
          <line x1="28" y1="0" x2="50" y2="0" stroke="#334155" strokeWidth="3.6" />
          {/* Coherent laser beam shooting upward when active */}
          {powered && (
            <g className="pointer-events-none">
              <line x1="0" y1="-26" x2="0" y2="-130" stroke={beamCol} strokeWidth="6" opacity="0.32" />
              <line x1="0" y1="-26" x2="0" y2="-130" stroke={beamCol} strokeWidth="2.4" />
              <line x1="0" y1="-26" x2="0" y2="-130" stroke="#FFFFFF" strokeWidth="0.9" opacity="0.85" />
            </g>
          )}
          <rect x="-26" y="-22" width="52" height="44" rx="5" fill={`url(#brass-${safeId})`} stroke="#78350F" strokeWidth="1.4" />
          <circle cx="0" cy="-22" r="7" fill="#0F172A" stroke="#78350F" strokeWidth="1" />
          <circle cx="0" cy="-22" r="3" fill={powered ? beamCol : '#3F3F46'} />
          <text x="0" y="6" textAnchor="middle" fill="#451A03" fontSize="7.8" fontWeight="900" fontFamily="IBM Plex Mono">
            LASER
          </text>
        </g>
      );
    }

    /* === 4. CONTROL, DRIVER & PROTECTION ICs === */
    case 'h_bridge':
      return (
        <g>
          <rect x="-50" y="-36" width="100" height="72" rx="6" fill="#991B1B" stroke="#450A0A" strokeWidth="1.5" />
          {/* Finned aluminum heatsink */}
          <rect x="-24" y="-30" width="48" height="28" rx="2" fill={`url(#metal-${safeId})`} stroke="#334155" strokeWidth="1" />
          {[-16, -8, 0, 8, 16].map((x) => (
            <line key={x} x1={x} y1="-30" x2={x} y2="-2" stroke="#1E293B" strokeWidth="1.2" opacity="0.6" />
          ))}
          <text x="0" y="14" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="800" fontFamily="IBM Plex Mono">
            {comp.code}
          </text>
          <text x="0" y="27" textAnchor="middle" fill="#FECACA" fontSize="7.5" fontWeight="700" fontFamily="IBM Plex Mono">
            {comp.hBridgeDir ?? 'FWD'} · {comp.pwmDuty ?? 75}%
          </text>
        </g>
      );

    case 'stepper_driver':
      return (
        <g>
          <rect x="-46" y="-30" width="92" height="60" rx="5" fill="#BE123C" stroke="#881337" strokeWidth="1.5" />
          <rect x="-14" y="-14" width="28" height="28" rx="2" fill="#18181B" />
          <circle cx="28" cy="-12" r="5" fill={`url(#metal-${safeId})`} stroke="#334155" strokeWidth="0.9" />
          <text x="0" y="23" textAnchor="middle" fill="#FFF1F2" fontSize="8" fontWeight="800" fontFamily="IBM Plex Mono">
            A4988 1/{comp.microStep ?? 16}
          </text>
        </g>
      );

    case 'cc_source':
      return (
        <g>
          <rect x="-46" y="-28" width="92" height="56" rx="5" fill="#0F766E" stroke="#134E4A" strokeWidth="1.5" />
          <rect x="-26" y="-18" width="52" height="22" rx="3" fill="#18181B" />
          <text x="0" y="-4" textAnchor="middle" fill="#5EEAD4" fontSize="8.5" fontWeight="800" fontFamily="IBM Plex Mono">
            LM317 CC
          </text>
          <text x="0" y="18" textAnchor="middle" fill="#FFFFFF" fontSize="8.2" fontWeight="800" fontFamily="IBM Plex Mono">
            {Math.round((comp.targetCurrentA ?? comp.currentRating ?? 0.35) * 1000)}mA
          </text>
        </g>
      );

    case 'optotriac':
      return (
        <g>
          <rect x="-38" y="-24" width="76" height="48" rx="4" fill="#F8FAFC" stroke="#475569" strokeWidth="1.4" />
          <text x="0" y="-2" textAnchor="middle" fill="#0F172A" fontSize="9.2" fontWeight="800" fontFamily="IBM Plex Mono">
            MOC3021
          </text>
          <text x="0" y="12" textAnchor="middle" fill="#64748B" fontSize="6.8" fontWeight="700" fontFamily="IBM Plex Mono">
            OPTOTRIAC
          </text>
        </g>
      );

    case 'emi_filter':
      return (
        <g>
          <line x1="-54" y1="0" x2="-30" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4.4" />
          <line x1="30" y1="0" x2="54" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4.4" />
          <rect x="-30" y="-16" width="60" height="32" rx="6" fill="#27272A" stroke="#09090B" strokeWidth="1.5" />
          <text x="0" y="3" textAnchor="middle" fill="#E4E4E7" fontSize="7.8" fontWeight="800" fontFamily="IBM Plex Mono">
            EMI FERRITE
          </text>
        </g>
      );

    case 'crystal':
      return (
        <g>
          <line x1="-54" y1="0" x2="-30" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4" />
          <line x1="30" y1="0" x2="54" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4" />
          <rect x="-30" y="-16" width="60" height="32" rx="14" fill={`url(#metal-${safeId})`} stroke="#334155" strokeWidth="1.4" />
          <text x="0" y="4" textAnchor="middle" fill="#0F172A" fontSize="8.8" fontWeight="800" fontFamily="IBM Plex Mono">
            {comp.valueLabel}
          </text>
        </g>
      );

    case 'resonator':
      return (
        <g>
          <line x1="-54" y1="0" x2="-28" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4" />
          <line x1="28" y1="0" x2="54" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4" />
          <rect x="-28" y="-15" width="56" height="30" rx="5" fill="#1D4ED8" stroke="#1E3A8A" strokeWidth="1.3" />
          <text x="0" y="4" textAnchor="middle" fill="#FFFFFF" fontSize="8.5" fontWeight="800" fontFamily="IBM Plex Mono">
            {comp.valueLabel}
          </text>
        </g>
      );

    default:
      return null;
  }
}
