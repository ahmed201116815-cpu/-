import type { BoardComponent, ComponentTelemetry } from '../types';
import { getSensorDisplayText } from '../engine/megaPhysics';

interface MegaSvgProps {
  comp: BoardComponent;
  telemetry?: ComponentTelemetry;
  running: boolean;
  safeId: string;
  isCharred: boolean;
}

const SEG_MAP: Record<number, string[]> = {
  0: ['a', 'b', 'c', 'd', 'e', 'f'],
  1: ['b', 'c'],
  2: ['a', 'b', 'g', 'e', 'd'],
  3: ['a', 'b', 'g', 'c', 'd'],
  4: ['f', 'g', 'b', 'c'],
  5: ['a', 'f', 'g', 'c', 'd'],
  6: ['a', 'f', 'e', 'd', 'c', 'g'],
  7: ['a', 'b', 'c'],
  8: ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
  9: ['a', 'b', 'c', 'd', 'f', 'g'],
};

function renderPCBModule(
  safeId: string,
  title: string,
  sub: string,
  pcbColor: string,
  strokeColor: string,
  accent: string,
  badge?: string,
  isActive?: boolean
) {
  return (
    <g>
      <rect x="-46" y="-32" width="94" height="66" rx="6" fill="rgba(15,23,42,0.24)" transform="translate(2,4)" />
      <rect x="-46" y="-32" width="92" height="64" rx="6" fill={pcbColor} stroke={strokeColor} strokeWidth="1.4" />
      <rect x="-42" y="-28" width="84" height="4" rx="2" fill="#FFFFFF" opacity="0.16" />
      {/* Corner mounting holes */}
      <circle cx="-39" cy="-25" r="2.6" fill="#CBD5E1" stroke="#475569" strokeWidth="0.7" />
      <circle cx="39" cy="-25" r="2.6" fill="#CBD5E1" stroke="#475569" strokeWidth="0.7" />
      <circle cx="-39" cy="25" r="2.6" fill="#CBD5E1" stroke="#475569" strokeWidth="0.7" />
      <circle cx="39" cy="25" r="2.6" fill="#CBD5E1" stroke="#475569" strokeWidth="0.7" />
      {/* Status LED */}
      <circle cx="30" cy="-16" r="3" fill={isActive ? '#22C55E' : '#475569'} />
      {/* Metallic side pins */}
      <line x1="-54" y1="4" x2="-46" y2="4" stroke={`url(#metal-${safeId})`} strokeWidth="3.5" />
      <line x1="46" y1="4" x2="54" y2="4" stroke={`url(#metal-${safeId})`} strokeWidth="3.5" />
      <line x1="-30" y1="-42" x2="-30" y2="-32" stroke={`url(#metal-${safeId})`} strokeWidth="3.5" />
      <line x1="30" y1="32" x2="30" y2="42" stroke={`url(#metal-${safeId})`} strokeWidth="3.5" />
      {/* Accent chip / sensor box */}
      <rect x="-26" y="-18" width="52" height="26" rx="4" fill={accent} stroke="#0F172A" strokeWidth="1" />
      <text x="0" y="-1" textAnchor="middle" fill="#F8FAFC" fontSize="9.2" fontWeight="800" fontFamily="IBM Plex Mono, monospace">
        {title}
      </text>
      <text x="0" y="21" textAnchor="middle" fill="#E2E8F0" fontSize="7.4" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
        {badge ?? sub}
      </text>
    </g>
  );
}

/**
 * Photorealistic industrial SVGs for all 102 mega-expansion electronic components.
 */
export function renderMegaPartSVG({ comp, telemetry, running, safeId, isCharred }: MegaSvgProps) {
  const powered = running && (telemetry?.voltageAcross ?? 0) > 1.2;
  const reading = telemetry?.statusLabelAr;

  switch (comp.category) {
    // === A. Sources & Power ===
    case 'li_ion_cell':
      return (
        <g>
          <line x1="-54" y1="0" x2="-42" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4.5" />
          <line x1="42" y1="0" x2="54" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4.5" />
          <rect x="-42" y="-20" width="84" height="44" rx="8" fill="rgba(15,23,42,0.22)" transform="translate(2,4)" />
          <rect x="-42" y="-22" width="84" height="44" rx="8" fill="#1D4ED8" stroke="#1E3A8A" strokeWidth="1.4" />
          <rect x="-46" y="-9" width="6" height="18" rx="1.5" fill={`url(#metal-${safeId})`} stroke="#334155" strokeWidth="1" />
          <rect x="-36" y="-18" width="72" height="5" rx="2.5" fill="#FFFFFF" opacity="0.28" />
          <rect x="26" y="-22" width="10" height="44" fill="#0F172A" opacity="0.5" />
          <text x="-31" y="4" fill="#FEE2E2" fontSize="12" fontWeight="900">+</text>
          <text x="31" y="4" textAnchor="middle" fill="#DBEAFE" fontSize="12" fontWeight="900">−</text>
          <text x="-2" y="-2" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="800" fontFamily="IBM Plex Mono">18650</text>
          <text x="-2" y="11" textAnchor="middle" fill="#BFDBFE" fontSize="8.8" fontWeight="700" fontFamily="IBM Plex Mono">
            {comp.value.toFixed(1)}V Li-Ion
          </text>
        </g>
      );

    case 'solar_cell':
      return (
        <g>
          <line x1="-54" y1="0" x2="-46" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4" />
          <line x1="46" y1="0" x2="54" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4" />
          <rect x="-46" y="-32" width="92" height="64" rx="5" fill="#1E293B" stroke="#94A3B8" strokeWidth="2.4" />
          {/* PV Silicon Cells Grid */}
          <rect x="-40" y="-26" width="80" height="52" rx="2" fill="#0C4A6E" />
          {[-20, 0, 20].map((x) => (
            <line key={x} x1={x} y1="-26" x2={x} y2="26" stroke="#CBD5E1" strokeWidth="1.2" opacity="0.7" />
          ))}
          {[-9, 9].map((y) => (
            <line key={y} x1="-40" y1={y} x2="40" y2={y} stroke="#CBD5E1" strokeWidth="1.2" opacity="0.6" />
          ))}
          <path d="M -38 -24 L -10 -24 L -38 8 Z" fill="#38BDF8" opacity="0.22" />
          <rect x="-24" y="-9" width="48" height="18" rx="4" fill="#0F172A" opacity="0.82" />
          <text x="0" y="3" textAnchor="middle" fill="#FDE047" fontSize="8.4" fontWeight="800" fontFamily="IBM Plex Mono">
            {comp.irradiancePct ?? 80}% PV
          </text>
          <text x="0" y="42" textAnchor="middle" fill="#334155" className="dark:fill-slate-200" fontSize="8.5" fontWeight="800" fontFamily="IBM Plex Mono">
            {comp.valueLabel}
          </text>
        </g>
      );

    case 'teg_gen':
      return (
        <g>
          <line x1="-54" y1="0" x2="-42" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4" />
          <line x1="42" y1="0" x2="54" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4" />
          <rect x="-42" y="-30" width="84" height="60" rx="5" fill="#F1F5F9" stroke="#475569" strokeWidth="1.5" />
          <rect x="-42" y="-30" width="84" height="16" rx="4" fill="#EF4444" />
          <rect x="-42" y="14" width="84" height="16" rx="4" fill="#2563EB" />
          <text x="0" y="-19" textAnchor="middle" fill="#FFFFFF" fontSize="7.4" fontWeight="800">HOT SIDE</text>
          <text x="0" y="4" textAnchor="middle" fill="#0F172A" fontSize="9.5" fontWeight="800" fontFamily="IBM Plex Mono">
            TEG ΔT {comp.deltaT ?? 60}°C
          </text>
          <text x="0" y="25" textAnchor="middle" fill="#FFFFFF" fontSize="7.4" fontWeight="800">COLD SIDE</text>
        </g>
      );

    case 'pulse_gen':
      return (
        <g>
          <line x1="-54" y1="0" x2="-46" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4" />
          <line x1="46" y1="0" x2="54" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4" />
          <rect x="-46" y="-28" width="92" height="56" rx="7" fill={`url(#absDark-${safeId})`} stroke="#09090B" strokeWidth="1.5" />
          <rect x="-38" y="-20" width="76" height="28" rx="4" fill="#022C22" stroke="#10B981" strokeWidth="1" />
          <path d="M -32 -2 L -24 -2 L -24 -14 L -12 -14 L -12 -2 L 0 -2 L 0 -14 L 12 -14 L 12 -2 L 24 -2 L 24 -14 L 32 -14" fill="none" stroke="#34D399" strokeWidth="2.2" />
          <text x="0" y="20" textAnchor="middle" fill="#A7F3D0" fontSize="7.8" fontWeight="800" fontFamily="IBM Plex Mono">
            {comp.frequencyHz ?? 1000}Hz {comp.pwmDuty ?? 50}%
          </text>
        </g>
      );

    case 'usb_c':
      return (
        <g>
          <line x1="-54" y1="0" x2="-42" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4" />
          <line x1="42" y1="0" x2="54" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4" />
          <rect x="-42" y="-24" width="84" height="48" rx="6" fill="#065F46" stroke="#064E3B" strokeWidth="1.4" />
          <rect x="-24" y="-13" width="48" height="22" rx="10" fill={`url(#metal-${safeId})`} stroke="#334155" strokeWidth="1.3" />
          <rect x="-15" y="-5" width="30" height="6" rx="3" fill="#0F172A" />
          <text x="0" y="19" textAnchor="middle" fill="#ECFDF5" fontSize="8" fontWeight="800" fontFamily="IBM Plex Mono">
            USB-C {comp.value}V
          </text>
        </g>
      );

    case 'pe_earth':
      return (
        <g>
          <circle cx="0" cy="-24" r="6" fill="#16A34A" stroke="#14532D" strokeWidth="1" />
          <circle cx="0" cy="4" r="24" fill="#FEF08A" stroke="#15803D" strokeWidth="2.6" />
          <line x1="0" y1="-16" x2="0" y2="4" stroke="#14532D" strokeWidth="3.5" />
          <line x1="-15" y1="4" x2="15" y2="4" stroke="#14532D" strokeWidth="3.5" />
          <line x1="-10" y1="11" x2="10" y2="11" stroke="#14532D" strokeWidth="3" />
          <line x1="-5" y1="18" x2="5" y2="18" stroke="#14532D" strokeWidth="2.5" />
          <text x="0" y="36" textAnchor="middle" fill="#15803D" className="dark:fill-emerald-300" fontSize="8.5" fontWeight="800">PE</text>
        </g>
      );

    case 'jumper_wire':
      return (
        <g>
          <path d="M -52 0 C -26 -24 26 -24 52 0" fill="none" stroke="#F97316" strokeWidth="5" strokeLinecap="round" />
          <path d="M -52 -1 C -26 -25 26 -25 52 -1" fill="none" stroke="#FED7AA" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
          <rect x="-54" y="-5" width="9" height="10" rx="2" fill="#1E293B" />
          <rect x="45" y="-5" width="9" height="10" rx="2" fill="#1E293B" />
          <text x="0" y="14" textAnchor="middle" fill="#334155" className="dark:fill-slate-200" fontSize="8.2" fontWeight="800" fontFamily="IBM Plex Mono">
            JUMPER 0Ω
          </text>
        </g>
      );

    // === B. Basic & Passive ===
    case 'trimmer':
      return (
        <g>
          <line x1="-28" y1="20" x2="-28" y2="38" stroke={`url(#metal-${safeId})`} strokeWidth="3.5" />
          <line x1="0" y1="20" x2="0" y2="38" stroke={`url(#metal-${safeId})`} strokeWidth="3.5" />
          <line x1="28" y1="20" x2="28" y2="38" stroke={`url(#metal-${safeId})`} strokeWidth="3.5" />
          <rect x="-32" y="-22" width="64" height="44" rx="4" fill="#2563EB" stroke="#1E3A8A" strokeWidth="1.4" />
          <circle cx="0" cy="0" r="14" fill={`url(#metal-${safeId})`} stroke="#334155" strokeWidth="1" />
          <g transform={`rotate(${-135 + (comp.potRatio ?? 0.5) * 270} 0 0)`}>
            <line x1="-9" y1="0" x2="9" y2="0" stroke="#0F172A" strokeWidth="3" />
            <line x1="0" y1="-9" x2="0" y2="9" stroke="#0F172A" strokeWidth="3" />
          </g>
          <text x="0" y="-27" textAnchor="middle" fill="#1E293B" className="dark:fill-slate-100" fontSize="8.5" fontWeight="800" fontFamily="IBM Plex Mono">
            TRIM {comp.valueLabel}
          </text>
        </g>
      );

    case 'rheostat':
      return (
        <g>
          <line x1="-52" y1="0" x2="-36" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4" />
          <line x1="36" y1="0" x2="52" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4" />
          <rect x="-36" y="-14" width="72" height="28" rx="4" fill="#CBD5E1" stroke="#475569" strokeWidth="1.4" />
          {[-26, -18, -10, -2, 6, 14, 22].map((x) => (
            <line key={x} x1={x} y1="-13" x2={x} y2="13" stroke="#9A3412" strokeWidth="2.5" />
          ))}
          <rect x={-26 + (comp.potRatio ?? 0.5) * 44} y="-22" width="12" height="14" rx="2" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1" />
          <text x="0" y="27" textAnchor="middle" fill="#1E293B" className="dark:fill-slate-100" fontSize="8.5" fontWeight="800" fontFamily="IBM Plex Mono">
            {comp.valueLabel}
          </text>
        </g>
      );

    case 'cap_film':
      return (
        <g>
          <line x1="-16" y1="20" x2="-16" y2="38" stroke={`url(#metal-${safeId})`} strokeWidth="3.5" />
          <line x1="16" y1="20" x2="16" y2="38" stroke={`url(#metal-${safeId})`} strokeWidth="3.5" />
          <rect x="-26" y="-22" width="52" height="44" rx="5" fill="#FACC15" stroke="#A16207" strokeWidth="1.5" />
          <rect x="-22" y="-18" width="44" height="5" rx="2.5" fill="#FFFFFF" opacity="0.45" />
          <text x="0" y="0" textAnchor="middle" fill="#422006" fontSize="9.2" fontWeight="800" fontFamily="IBM Plex Mono">
            {comp.valueLabel}
          </text>
          <text x="0" y="13" textAnchor="middle" fill="#713F12" fontSize="7.5" fontWeight="700" fontFamily="IBM Plex Mono">
            {comp.voltageRating ?? 250}V MKP
          </text>
        </g>
      );

    case 'cap_var':
      return (
        <g>
          <line x1="-16" y1="18" x2="-16" y2="38" stroke={`url(#metal-${safeId})`} strokeWidth="3.5" />
          <line x1="16" y1="18" x2="16" y2="38" stroke={`url(#metal-${safeId})`} strokeWidth="3.5" />
          <rect x="-24" y="-22" width="48" height="42" rx="6" fill="#0EA5E9" stroke="#0369A1" strokeWidth="1.4" />
          <circle cx="0" cy="-2" r="14" fill={`url(#metal-${safeId})`} stroke="#334155" strokeWidth="1" />
          <line x1="-10" y1="-2" x2="10" y2="-2" stroke="#0F172A" strokeWidth="2.5" />
          <text x="0" y="29" textAnchor="middle" fill="#1E293B" className="dark:fill-slate-100" fontSize="8" fontWeight="800" fontFamily="IBM Plex Mono">
            {comp.valueLabel}
          </text>
        </g>
      );

    case 'inductor_var':
      return (
        <g>
          <line x1="-52" y1="0" x2="-30" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4" />
          <line x1="30" y1="0" x2="52" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4" />
          <rect x="-30" y="-14" width="60" height="28" rx="4" fill="#334155" stroke="#0F172A" strokeWidth="1.3" />
          <path d="M -22 8 Q -15 -14 -8 8 Q -1 -14 6 8 Q 13 -14 20 8" fill="none" stroke={`url(#copperGrad-${safeId})`} strokeWidth="4.2" />
          <line x1="-14" y1="18" x2="14" y2="-20" stroke="#EF4444" strokeWidth="2.2" />
          <text x="0" y="29" textAnchor="middle" fill="#1E293B" className="dark:fill-slate-100" fontSize="8.5" fontWeight="800" fontFamily="IBM Plex Mono">
            {comp.valueLabel}
          </text>
        </g>
      );

    // === C. Semiconductors ===
    case 'schottky':
    case 'varactor':
    case 'tvs_diode': {
      const bandColor = comp.category === 'schottky' ? '#FACC15' : comp.category === 'varactor' ? '#38BDF8' : '#A855F7';
      return (
        <g>
          <line x1="-52" y1="0" x2="52" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4" />
          <rect x="-28" y="-12" width="56" height="24" rx="4" fill={isCharred ? '#18181B' : '#1E293B'} stroke="#09090B" strokeWidth="1.2" />
          <rect x="13" y="-12" width="8" height="24" fill={bandColor} />
          <text x="-5" y="3.5" textAnchor="middle" fill="#FFFFFF" fontSize="7.6" fontWeight="800" fontFamily="IBM Plex Mono">
            {comp.code}
          </text>
          <text x="0" y="23" textAnchor="middle" fill="#334155" className="dark:fill-slate-200" fontSize="7.8" fontWeight="700" fontFamily="IBM Plex Mono">
            {comp.valueLabel}
          </text>
        </g>
      );
    }

    case 'diac':
      return (
        <g>
          <line x1="-52" y1="0" x2="52" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4" />
          <rect x="-26" y="-11" width="52" height="22" rx="9" fill="#0EA5E9" stroke="#0369A1" strokeWidth="1.3" />
          <text x="0" y="3.5" textAnchor="middle" fill="#FFFFFF" fontSize="8.8" fontWeight="800" fontFamily="IBM Plex Mono">
            DB3 {comp.voltageRating ?? 32}V
          </text>
        </g>
      );

    case 'igbt':
    case 'scr':
    case 'triac':
      return (
        <g>
          <line x1="-24" y1="16" x2="-24" y2="40" stroke={`url(#metal-${safeId})`} strokeWidth="3.8" />
          <line x1="0" y1="16" x2="0" y2="40" stroke={`url(#metal-${safeId})`} strokeWidth="3.8" />
          <line x1="24" y1="16" x2="24" y2="40" stroke={`url(#metal-${safeId})`} strokeWidth="3.8" />
          <rect x="-32" y="-38" width="64" height="22" rx="2" fill={`url(#metal-${safeId})`} stroke="#334155" strokeWidth="1" />
          <circle cx="0" cy="-27" r="5.5" fill="#1E293B" />
          <rect x="-34" y="-16" width="68" height="36" rx="4" fill={isCharred ? '#18181B' : `url(#absDark-${safeId})`} stroke="#09090B" strokeWidth="1.4" />
          <text x="0" y="1" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="800" fontFamily="IBM Plex Mono">{comp.code}</text>
          <text x="0" y="14" textAnchor="middle" fill="#FDE047" fontSize="7.4" fontWeight="700" fontFamily="IBM Plex Mono">
            {comp.category.toUpperCase()}
          </text>
        </g>
      );

    case 'half_rectifier':
    case 'solar_charger':
    case 'wireless_charger':
    case 'dc_ac_inverter':
    case 'ac_dimmer':
    case 'ac_line_filter':
    case 'rc_lc_filter':
    case 'optocoupler':
    case 'digital_isolator':
    case 'level_shifter': {
      const palette: Record<string, [string, string, string]> = {
        half_rectifier: ['#1E293B', '#0F172A', '#334155'],
        solar_charger: ['#166534', '#14532D', '#064E3B'],
        wireless_charger: ['#1E40AF', '#1E3A8A', '#0F172A'],
        dc_ac_inverter: ['#7C2D12', '#451A03', '#1E293B'],
        ac_dimmer: ['#1D4ED8', '#1E3A8A', '#0F172A'],
        ac_line_filter: ['#334155', '#0F172A', '#475569'],
        rc_lc_filter: ['#0F766E', '#115E59', '#134E4A'],
        optocoupler: ['#18181B', '#09090B', '#27272A'],
        digital_isolator: ['#0369A1', '#0C4A6E', '#0F172A'],
        level_shifter: ['#1D4ED8', '#1E3A8A', '#0F172A'],
      };
      const [bg, bd, ac] = palette[comp.category] ?? ['#1E293B', '#0F172A', '#334155'];
      return (
        <g>
          <rect x="-46" y="-28" width="92" height="56" rx="6" fill={bg} stroke={bd} strokeWidth="1.5" />
          <line x1="-56" y1="-18" x2="-46" y2="-18" stroke={`url(#metal-${safeId})`} strokeWidth="3.5" />
          <line x1="-56" y1="18" x2="-46" y2="18" stroke={`url(#metal-${safeId})`} strokeWidth="3.5" />
          <line x1="46" y1="-18" x2="56" y2="-18" stroke={`url(#metal-${safeId})`} strokeWidth="3.5" />
          <line x1="46" y1="18" x2="56" y2="18" stroke={`url(#metal-${safeId})`} strokeWidth="3.5" />
          <rect x="-32" y="-14" width="64" height="22" rx="4" fill={ac} stroke="#FFFFFF" strokeOpacity="0.15" />
          <text x="0" y="1" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="800" fontFamily="IBM Plex Mono">
            {comp.code}
          </text>
          <text x="0" y="20" textAnchor="middle" fill="#E2E8F0" fontSize="7.4" fontWeight="700" fontFamily="IBM Plex Mono">
            {comp.valueLabel}
          </text>
        </g>
      );
    }

    // === D. LEDs, Displays & Audio ===
    case 'led_bicolor': {
      const col = comp.variant === 'green' ? '#22C55E' : comp.variant === 'amber' ? '#F59E0B' : '#EF4444';
      return (
        <g>
          {powered && <circle cx="0" cy="-10" r="32" fill={col} opacity="0.3" />}
          <line x1="-16" y1="10" x2="-16" y2="38" stroke={`url(#metal-${safeId})`} strokeWidth="3.5" />
          <line x1="16" y1="10" x2="16" y2="38" stroke={`url(#metal-${safeId})`} strokeWidth="3.5" />
          <path d="M -20 6 L -20 -12 A 20 20 0 0 1 20 -12 L 20 6 Z" fill={col} stroke="#0F172A" strokeWidth="1.2" opacity={powered ? 1 : 0.72} />
          <rect x="-24" y="4" width="48" height="9" rx="2" fill="#0F172A" />
          <text x="0" y="29" textAnchor="middle" fill="#334155" className="dark:fill-slate-200" fontSize="7.5" fontWeight="800">BI-LED</text>
        </g>
      );
    }

    case 'led_rgb': {
      const col = comp.rgbColor ?? '#3B82F6';
      return (
        <g>
          {powered && <circle cx="0" cy="-10" r="34" fill={col} opacity="0.34" />}
          {[-24, -8, 8, 24].map((x) => (
            <line key={x} x1={x} y1="10" x2={x} y2="38" stroke={`url(#metal-${safeId})`} strokeWidth="3" />
          ))}
          <path d="M -21 6 L -21 -12 A 21 21 0 0 1 21 -12 L 21 6 Z" fill={col} stroke="#0F172A" strokeWidth="1.2" opacity={powered ? 0.98 : 0.72} />
          <ellipse cx="-7" cy="-16" rx="5" ry="3" fill="#FFFFFF" opacity="0.65" />
          <rect x="-26" y="4" width="52" height="9" rx="2" fill="#0F172A" />
          <text x="0" y="28" textAnchor="middle" fill="#334155" className="dark:fill-slate-200" fontSize="7.5" fontWeight="800">RGB</text>
        </g>
      );
    }

    case 'seven_seg': {
      const active = new Set(SEG_MAP[comp.digitValue ?? 8] ?? SEG_MAP[8]);
      const col = comp.colorVariant ?? '#EF4444';
      const segColor = (id: string) => (active.has(id) ? col : '#27272A');
      return (
        <g>
          <rect x="-32" y="-44" width="64" height="88" rx="6" fill="#0F172A" stroke="#334155" strokeWidth="1.6" />
          <line x1="-14" y1="-26" x2="14" y2="-26" stroke={segColor('a')} strokeWidth="5.5" strokeLinecap="round" />
          <line x1="16" y1="-22" x2="16" y2="-2" stroke={segColor('b')} strokeWidth="5.5" strokeLinecap="round" />
          <line x1="16" y1="4" x2="16" y2="24" stroke={segColor('c')} strokeWidth="5.5" strokeLinecap="round" />
          <line x1="-14" y1="28" x2="14" y2="28" stroke={segColor('d')} strokeWidth="5.5" strokeLinecap="round" />
          <line x1="-16" y1="4" x2="-16" y2="24" stroke={segColor('e')} strokeWidth="5.5" strokeLinecap="round" />
          <line x1="-16" y1="-22" x2="-16" y2="-2" stroke={segColor('f')} strokeWidth="5.5" strokeLinecap="round" />
          <line x1="-14" y1="1" x2="14" y2="1" stroke={segColor('g')} strokeWidth="5.5" strokeLinecap="round" />
          <circle cx="23" cy="28" r="2.8" fill={powered ? col : '#27272A'} />
        </g>
      );
    }

    case 'lcd_16x2':
      return (
        <g>
          <rect x="-64" y="-36" width="128" height="72" rx="6" fill="#15803D" stroke="#052E16" strokeWidth="1.6" />
          <rect x="-54" y="-22" width="108" height="40" rx="3" fill={powered ? '#84CC16' : '#365314'} stroke="#0F172A" strokeWidth="1.4" />
          <text x="0" y="-4" textAnchor="middle" fill={powered ? '#052E16' : '#A3E635'} fontSize="8.8" fontWeight="800" fontFamily="IBM Plex Mono">
            {(comp.displayText || 'ELECTRO LAB').slice(0, 14)}
          </text>
          <text x="0" y="10" textAnchor="middle" fill={powered ? '#14532D' : '#65A30D'} fontSize="7.5" fontWeight="700" fontFamily="IBM Plex Mono">
            {powered ? `VCC ${(telemetry?.voltageAcross ?? 0).toFixed(1)}V OK` : 'LCD 16x2'}
          </text>
        </g>
      );

    case 'eink_display':
      return (
        <g>
          <rect x="-62" y="-36" width="124" height="72" rx="5" fill="#1E293B" stroke="#0F172A" strokeWidth="1.5" />
          <rect x="-54" y="-28" width="108" height="56" rx="2" fill="#F1F5F9" stroke="#94A3B8" strokeWidth="1" />
          <text x="0" y="-4" textAnchor="middle" fill="#0F172A" fontSize="9.2" fontWeight="800" fontFamily="IBM Plex Mono">
            {(comp.displayText || 'E-PAPER').slice(0, 13)}
          </text>
          <text x="0" y="12" textAnchor="middle" fill="#475569" fontSize="7.4" fontWeight="700" fontFamily="IBM Plex Mono">
            E-INK LOW PWR
          </text>
        </g>
      );

    case 'buzzer_active':
    case 'buzzer_passive':
    case 'electret_mic':
      return (
        <g>
          <line x1="-16" y1="20" x2="-16" y2="38" stroke={`url(#metal-${safeId})`} strokeWidth="3.5" />
          <line x1="16" y1="20" x2="16" y2="38" stroke={`url(#metal-${safeId})`} strokeWidth="3.5" />
          <circle cx="0" cy="-2" r="26" fill={comp.category === 'electret_mic' ? `url(#metal-${safeId})` : '#0F172A'} stroke="#334155" strokeWidth="1.8" />
          <circle cx="0" cy="-2" r={comp.category === 'electret_mic' ? 17 : 8} fill={comp.category === 'electret_mic' ? '#1E293B' : powered ? '#F59E0B' : '#334155'} />
          {powered && comp.category !== 'electret_mic' && (
            <circle cx="0" cy="-2" r="32" fill="none" stroke="#F59E0B" strokeWidth="1.8" opacity="0.55" className="animate-thermal" />
          )}
          <text x="0" y="34" textAnchor="middle" fill="#1E293B" className="dark:fill-slate-100" fontSize="7.5" fontWeight="800" fontFamily="IBM Plex Mono">
            {comp.category === 'electret_mic' ? 'MIC' : comp.category === 'buzzer_active' ? 'BUZ ACT' : 'BUZ PAS'}
          </text>
        </g>
      );

    case 'speaker':
      return (
        <g>
          <line x1="-52" y1="0" x2="-38" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4" />
          <line x1="38" y1="0" x2="52" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4" />
          <circle cx="0" cy="0" r="36" fill="#1E293B" stroke="#0F172A" strokeWidth="2" />
          <circle cx="0" cy="0" r="27" fill="#334155" stroke="#475569" strokeWidth="1.2" />
          <circle cx="0" cy="0" r={powered ? 13 : 11} fill="#0F172A" stroke="#64748B" strokeWidth="1.5" />
          <text x="0" y="45" textAnchor="middle" fill="#1E293B" className="dark:fill-slate-100" fontSize="8.2" fontWeight="800" fontFamily="IBM Plex Mono">
            {comp.valueLabel}
          </text>
        </g>
      );

    // === E. Classic Sensors & Switches ===
    case 'ldr':
      return (
        <g>
          <line x1="-16" y1="18" x2="-16" y2="38" stroke={`url(#metal-${safeId})`} strokeWidth="3.5" />
          <line x1="16" y1="18" x2="16" y2="38" stroke={`url(#metal-${safeId})`} strokeWidth="3.5" />
          <circle cx="0" cy="-2" r="23" fill="#FDE68A" stroke="#B45309" strokeWidth="1.5" />
          <path d="M -14 -8 L 14 -8 L -14 0 L 14 0 L -14 8 L 14 8" fill="none" stroke="#B91C1C" strokeWidth="2.4" />
          <text x="0" y="33" textAnchor="middle" fill="#1E293B" className="dark:fill-slate-100" fontSize="7.8" fontWeight="800" fontFamily="IBM Plex Mono">
            LDR {comp.sensorLevel ?? 60}%
          </text>
        </g>
      );

    case 'ntc':
    case 'ptc':
    case 'mov_varistor':
      return (
        <g>
          <line x1="-16" y1="18" x2="-16" y2="38" stroke={`url(#metal-${safeId})`} strokeWidth="3.5" />
          <line x1="16" y1="18" x2="16" y2="38" stroke={`url(#metal-${safeId})`} strokeWidth="3.5" />
          <circle cx="0" cy="-2" r="22" fill={comp.category === 'ntc' ? '#16A34A' : comp.category === 'ptc' ? '#F97316' : '#2563EB'} stroke="#0F172A" strokeWidth="1.5" />
          <text x="0" y="2" textAnchor="middle" fill="#FFFFFF" fontSize="9.2" fontWeight="800" fontFamily="IBM Plex Mono">
            {comp.code}
          </text>
        </g>
      );

    case 'piezo_vib':
      return (
        <g>
          <line x1="-16" y1="20" x2="-16" y2="38" stroke={`url(#metal-${safeId})`} strokeWidth="3.5" />
          <line x1="16" y1="20" x2="16" y2="38" stroke={`url(#metal-${safeId})`} strokeWidth="3.5" />
          <circle cx="0" cy="-2" r="25" fill={`url(#brass-${safeId})`} stroke="#78350F" strokeWidth="1.3" />
          <circle cx="0" cy="-2" r="14" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1" />
          <text x="0" y="34" textAnchor="middle" fill="#1E293B" className="dark:fill-slate-100" fontSize="7.4" fontWeight="800">PIEZO</text>
        </g>
      );

    case 'push_button':
    case 'limit_switch':
    case 'estop_switch':
    case 'reed_switch':
    case 'tilt_sensor': {
      const closed = comp.category === 'estop_switch' ? comp.switchClosed !== false : Boolean(comp.switchClosed);
      return (
        <g>
          <line x1="-52" y1="0" x2="-24" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4" />
          <line x1="24" y1="0" x2="52" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4" />
          {comp.category === 'estop_switch' ? (
            <>
              <rect x="-28" y="-28" width="56" height="56" rx="8" fill="#FACC15" stroke="#A16207" strokeWidth="2" />
              <circle cx="0" cy="0" r={closed ? 20 : 17} fill="#DC2626" stroke="#7F1D1D" strokeWidth="2" />
              <text x="0" y="3" textAnchor="middle" fill="#FFFFFF" fontSize="7.4" fontWeight="900">
                {closed ? 'STOP' : 'TRIP'}
              </text>
            </>
          ) : comp.category === 'reed_switch' ? (
            <>
              <rect x="-28" y="-10" width="56" height="20" rx="10" fill="#E0F2FE" fillOpacity="0.65" stroke="#475569" strokeWidth="1.2" />
              <line x1="-22" y1="0" x2={closed ? 4 : -2} y2={closed ? 0 : -4} stroke="#94A3B8" strokeWidth="2.5" />
              <line x1="22" y1="0" x2={closed ? -4 : 2} y2={closed ? 0 : 4} stroke="#94A3B8" strokeWidth="2.5" />
              <text x="0" y="22" textAnchor="middle" fill="#1E293B" className="dark:fill-slate-100" fontSize="7.8" fontWeight="800">REED</text>
            </>
          ) : (
            <>
              <rect x="-26" y="-20" width="52" height="40" rx="6" fill="#334155" stroke="#0F172A" strokeWidth="1.4" />
              <circle cx="0" cy="0" r="13" fill={closed ? '#22C55E' : '#EF4444'} stroke="#0F172A" strokeWidth="1.2" />
              <text x="0" y="31" textAnchor="middle" fill="#1E293B" className="dark:fill-slate-100" fontSize="7.8" fontWeight="800">
                {comp.code}
              </text>
            </>
          )}
        </g>
      );
    }

    case 'slide_switch':
    case 'rotary_switch':
      return (
        <g>
          {[-28, 0, 28].map((x) => (
            <line key={x} x1={x} y1="18" x2={x} y2="38" stroke={`url(#metal-${safeId})`} strokeWidth="3.5" />
          ))}
          <rect x="-34" y="-22" width="68" height="42" rx="7" fill="#1E293B" stroke="#0F172A" strokeWidth="1.5" />
          {comp.category === 'rotary_switch' ? (
            <g transform={`rotate(${((comp.switchPos ?? 1) - 1) * 45 - 65} 0 -1)`}>
              <circle cx="0" cy="-1" r="15" fill={`url(#metal-${safeId})`} stroke="#334155" strokeWidth="1" />
              <line x1="0" y1="-1" x2="0" y2="-13" stroke="#C2521D" strokeWidth="3.5" strokeLinecap="round" />
            </g>
          ) : (
            <rect x={(comp.switchPos ?? 1) % 2 === 1 ? -20 : 2} y="-11" width="18" height="20" rx="3" fill="#F97316" />
          )}
          <text x="0" y="29" textAnchor="middle" fill="#1E293B" className="dark:fill-slate-100" fontSize="7.5" fontWeight="800">
            POS {comp.switchPos ?? 1}
          </text>
        </g>
      );

    case 'thermal_breaker':
      return (
        <g>
          <line x1="-52" y1="0" x2="-34" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4" />
          <line x1="34" y1="0" x2="52" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4" />
          <rect x="-34" y="-22" width="68" height="44" rx="6" fill="#0F172A" stroke="#334155" strokeWidth="1.5" />
          <rect x="-12" y="-12" width="24" height="20" rx="3" fill={comp.switchClosed !== false ? '#22C55E' : '#EF4444'} />
          <text x="0" y="18" textAnchor="middle" fill="#F8FAFC" fontSize="7.5" fontWeight="800" fontFamily="IBM Plex Mono">
            {comp.currentRating ?? 5}A BRK
          </text>
        </g>
      );

    case 'contactor':
      return (
        <g>
          <rect x="-46" y="-32" width="92" height="64" rx="6" fill="#E2E8F0" stroke="#334155" strokeWidth="1.6" />
          <rect x="-38" y="-24" width="76" height="48" rx="4" fill="#1E293B" />
          <rect x="-14" y="-10" width="28" height="20" rx="3" fill={powered ? '#22C55E' : '#2563EB'} />
          <text x="0" y="3" textAnchor="middle" fill="#FFFFFF" fontSize="8.5" fontWeight="900">KM1</text>
          <text x="0" y="20" textAnchor="middle" fill="#94A3B8" fontSize="7.2" fontWeight="700">{comp.valueLabel}</text>
        </g>
      );

    // === H. BLDC & ESC ===
    case 'bldc_motor':
      return (
        <g>
          {[-26, 0, 26].map((x) => (
            <line key={x} x1={x} y1="26" x2={x} y2="44" stroke={`url(#metal-${safeId})`} strokeWidth="3.5" />
          ))}
          <circle cx="0" cy="-4" r="32" fill={`url(#copperGrad-${safeId})`} stroke="#78350F" strokeWidth="2" />
          <g className={powered ? 'animate-spin-cw' : ''} style={{ transformOrigin: '0px -4px' }}>
            <circle cx="0" cy="-4" r="22" fill="#1E293B" stroke="#475569" strokeWidth="1.5" />
            <line x1="-18" y1="-4" x2="18" y2="-4" stroke="#F59E0B" strokeWidth="3.5" />
            <line x1="0" y1="-22" x2="0" y2="14" stroke="#F59E0B" strokeWidth="3.5" />
          </g>
          <circle cx="0" cy="-4" r="7" fill={`url(#metal-${safeId})`} />
          <text x="0" y="39" textAnchor="middle" fill="#1E293B" className="dark:fill-slate-100" fontSize="7.5" fontWeight="800">BLDC</text>
        </g>
      );

    // === J. Lab Instruments ===
    case 'voltmeter':
    case 'ammeter':
    case 'ohmmeter':
    case 'multimeter': {
      const accent =
        comp.category === 'voltmeter'
          ? '#EF4444'
          : comp.category === 'ammeter'
          ? '#3B82F6'
          : comp.category === 'ohmmeter'
          ? '#10B981'
          : '#F59E0B';
      return (
        <g>
          <line x1="-52" y1="0" x2="-42" y2="0" stroke={accent} strokeWidth="4" />
          <line x1="42" y1="0" x2="52" y2="0" stroke="#1E293B" strokeWidth="4" />
          <rect x="-42" y="-36" width="84" height="72" rx="10" fill={comp.category === 'multimeter' ? '#F59E0B' : '#1E293B'} stroke="#0F172A" strokeWidth="1.8" />
          <rect x="-34" y="-26" width="68" height="28" rx="4" fill="#D9F99D" stroke="#365314" strokeWidth="1.2" />
          <text x="0" y="-8" textAnchor="middle" fill="#1A2E05" fontSize="11" fontWeight="900" fontFamily="IBM Plex Mono">
            {running && reading ? reading : comp.category === 'multimeter' ? `${comp.meterMode ?? 'V'} MODE` : comp.code}
          </text>
          <circle cx="0" cy="18" r="11" fill="#0F172A" stroke="#475569" strokeWidth="1.2" />
          <line x1="0" y1="18" x2="0" y2="10" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );
    }

    case 'oscilloscope':
    case 'logic_analyzer':
      return (
        <g>
          <line x1="-52" y1="0" x2="-46" y2="0" stroke="#EAB308" strokeWidth="4" />
          <line x1="46" y1="0" x2="52" y2="0" stroke="#1E293B" strokeWidth="4" />
          <rect x="-62" y="-38" width="124" height="76" rx="8" fill="#1E293B" stroke="#0F172A" strokeWidth="1.8" />
          <rect x="-54" y="-30" width="84" height="52" rx="4" fill="#020617" stroke="#334155" strokeWidth="1.2" />
          {/* Grid */}
          <line x1="-54" y1="-4" x2="30" y2="-4" stroke="#1E3A8A" strokeWidth="0.6" strokeDasharray="3 2" />
          <line x1="-12" y1="-30" x2="-12" y2="22" stroke="#1E3A8A" strokeWidth="0.6" strokeDasharray="3 2" />
          {comp.category === 'oscilloscope' ? (
            <path d="M -52 -4 Q -42 -24 -32 -4 T -12 -4 T 8 -4 T 28 -4" fill="none" stroke="#FACC15" strokeWidth="2.2" />
          ) : (
            <path d="M -52 10 L -42 10 L -42 -16 L -22 -16 L -22 10 L -2 10 L -2 -16 L 18 -16 L 18 10 L 28 10" fill="none" stroke="#22D3EE" strokeWidth="2.2" />
          )}
          <circle cx="44" cy="-16" r="6" fill="#475569" />
          <circle cx="44" cy="4" r="6" fill="#475569" />
          <text x="-12" y="32" textAnchor="middle" fill="#E2E8F0" fontSize="7.4" fontWeight="800" fontFamily="IBM Plex Mono">
            {running && reading ? reading : comp.code}
          </text>
        </g>
      );

    // === All Remaining PCB Modules (Sensors, Logic/Analog ICs, Wireless & Memory) ===
    case 'gas_sensor':
    case 'smoke_sensor':
    case 'flame_sensor':
    case 'dust_sensor':
    case 'pir_sensor':
    case 'ultrasonic':
    case 'us_transducer':
    case 'soil_moisture':
    case 'water_level':
    case 'water_flow':
    case 'pressure_sensor':
    case 'load_cell':
    case 'mpu6050':
    case 'angle_sensor':
    case 'color_sensor':
    case 'hall_sensor':
    case 'current_sensor':
    case 'pulse_sensor':
    case 'emg_ecg_sensor':
    case 'touch_sensor':
    case 'touch_keypad':
    case 'ds18b20':
    case 'dht_sensor':
    case 'mlx90614':
      return renderPCBModule(safeId, comp.code, comp.valueLabel, '#0369A1', '#0C4A6E', '#0F172A', getSensorDisplayText(comp), powered);

    case 'bt_hc05':
    case 'rf_module':
    case 'rtc_ds3231':
    case 'eeprom_ic':
    case 'microsd_module':
      return renderPCBModule(
        safeId,
        comp.code,
        comp.valueLabel,
        comp.category === 'bt_hc05' ? '#1E3A8A' : comp.category === 'rf_module' ? '#1E293B' : '#065F46',
        '#0F172A',
        '#0F172A',
        reading,
        powered || Boolean(comp.wirelessConnected)
      );

    case 'audio_amp':
    case 'esc_driver':
    case 'darlington_array':
    case 'digital_delay':
    case 'opamp':
    case 'comparator':
    case 'flip_flop':
    case 'counter_ic':
    case 'shift_reg':
    case 'analog_mux':
    case 'volt_supervisor':
    case 'dac_ic':
    case 'adc_ic':
      return renderPCBModule(safeId, comp.code, comp.valueLabel, '#1E293B', '#09090B', '#334155', reading, powered);

    default:
      return null;
  }
}
