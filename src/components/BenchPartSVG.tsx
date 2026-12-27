import type { ReactNode } from 'react';
import type { BoardComponent, ComponentTelemetry } from '../types';

interface BenchSvgProps {
  comp: BoardComponent;
  telemetry?: ComponentTelemetry;
  running: boolean;
  safeId: string;
  isCharred: boolean;
}

const renderHoleGrid = (cols: number, rows: number, startX: number, startY: number, dx: number, dy: number, color = '#475569') => {
  const dots: ReactNode[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      dots.push(<rect key={`${r}-${c}`} x={startX + c * dx} y={startY + r * dy} width="3" height="3" rx="0.5" fill={color} />);
    }
  }
  return dots;
};

export function renderBenchPartSVG({ comp, telemetry, running, safeId, isCharred }: BenchSvgProps): ReactNode {
  const brightness = running ? (telemetry?.ledBrightness ?? 0) : 0;

  switch (comp.category) {
    case 'breadboard_full':
    case 'breadboard_half':
    case 'breadboard_mini': {
      const isFull = comp.category === 'breadboard_full';
      const isHalf = comp.category === 'breadboard_half';
      const w = isFull ? 220 : isHalf ? 176 : 124;
      const h = isFull ? 112 : isHalf ? 104 : 84;
      const hw = w / 2;
      const hh = h / 2;
      const cols = isFull ? 24 : isHalf ? 18 : 11;
      const dx = (w - 28) / (cols - 1);
      return (
        <g>
          <rect x={-hw} y={-hh} width={w} height={h} rx="7" fill="rgba(15,23,42,0.22)" transform="translate(2,5)" />
          <rect x={-hw} y={-hh} width={w} height={h} rx="7" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.4" />
          {/* Power rails for full & half */}
          {(isFull || isHalf) && (
            <>
              <line x1={-hw + 12} y1={-hh + 9} x2={hw - 12} y2={-hh + 9} stroke="#EF4444" strokeWidth="1.8" />
              <line x1={-hw + 12} y1={-hh + 19} x2={hw - 12} y2={-hh + 19} stroke="#2563EB" strokeWidth="1.8" />
              <line x1={-hw + 12} y1={hh - 19} x2={hw - 12} y2={hh - 19} stroke="#EF4444" strokeWidth="1.8" />
              <line x1={-hw + 12} y1={hh - 9} x2={hw - 12} y2={hh - 9} stroke="#2563EB" strokeWidth="1.8" />
              {renderHoleGrid(cols, 1, -hw + 12, -hh + 12.5, dx, 0, '#64748B')}
              {renderHoleGrid(cols, 1, -hw + 12, hh - 15.5, dx, 0, '#64748B')}
            </>
          )}
          {/* Center DIP ravine */}
          <rect x={-hw + 8} y="-4" width={w - 16} height="8" rx="2" fill="#E2E8F0" stroke="#CBD5E1" strokeWidth="0.6" />
          {renderHoleGrid(cols, 3, -hw + 12, -26, dx, 7, '#334155')}
          {renderHoleGrid(cols, 3, -hw + 12, 9, dx, 7, '#334155')}
          <rect x="-26" y="-5" width="52" height="10" rx="3" fill="#0F172A" opacity="0.82" />
          <text x="0" y="2.5" textAnchor="middle" fill="#FDE68A" fontSize="6.5" fontWeight="800" fontFamily="IBM Plex Mono">
            {isFull ? 'BB-830' : isHalf ? 'BB-400' : 'MINI-170'}
          </text>
        </g>
      );
    }

    case 'perfboard': {
      const isStrip = comp.variant === 'Stripboard';
      return (
        <g>
          <rect x="-78" y="-52" width="156" height="104" rx="5" fill="rgba(15,23,42,0.24)" transform="translate(2,5)" />
          <rect x="-78" y="-52" width="156" height="104" rx="5" fill="#854D0E" stroke="#451A03" strokeWidth="1.4" />
          <rect x="-72" y="-46" width="144" height="92" rx="3" fill="#A16207" />
          {isStrip &&
            [-36, -24, -12, 0, 12, 24, 36].map((y) => (
              <rect key={y} x="-68" y={y - 2} width="136" height="5" rx="1" fill="#D97706" opacity="0.72" />
            ))}
          {renderHoleGrid(12, 7, -64, -38, 11.4, 12, '#1C1917')}
          <rect x="-34" y="-8" width="68" height="16" rx="4" fill="#1C1917" opacity="0.82" />
          <text x="0" y="3" textAnchor="middle" fill="#FEF3C7" fontSize="7.4" fontWeight="800" fontFamily="IBM Plex Mono">
            {isStrip ? 'STRIPBOARD' : 'PERFBOARD'}
          </text>
        </g>
      );
    }

    case 'pcb_board':
      return (
        <g>
          <rect x="-78" y="-52" width="156" height="104" rx="6" fill="rgba(15,23,42,0.26)" transform="translate(2,5)" />
          <rect x="-78" y="-52" width="156" height="104" rx="6" fill="#14532D" stroke="#052E16" strokeWidth="1.5" />
          {/* Mounting holes */}
          {[-68, 68].map((x) =>
            [-42, 42].map((y) => (
              <g key={`${x}-${y}`}>
                <circle cx={x} cy={y} r="5.5" fill="#FACC15" stroke="#713F12" strokeWidth="0.9" />
                <circle cx={x} cy={y} r="2.8" fill="#052E16" />
              </g>
            ))
          )}
          {/* Copper traces */}
          <path d="M -52 -28 L -18 -28 L -4 -14 L 40 -14 M -52 16 L -12 16 L 12 32 L 52 32 M -30 0 L 24 0 L 42 -22" stroke="#22C55E" strokeWidth="3" fill="none" opacity="0.65" />
          <rect x="-26" y="-14" width="52" height="28" rx="4" fill="#18181B" stroke="#EAB308" strokeWidth="1" />
          <text x="0" y="2" textAnchor="middle" fill="#F8FAFC" fontSize="7.5" fontWeight="800" fontFamily="IBM Plex Mono">
            PCB FR4
          </text>
          <text x="0" y="38" textAnchor="middle" fill="#DCFCE7" fontSize="6.5" fontWeight="700" fontFamily="IBM Plex Mono">
            2-LAYER 1oz
          </text>
        </g>
      );

    case 'ic_socket': {
      const pins = comp.pinCount ?? 8;
      const half = Math.min(7, Math.max(4, Math.floor(pins / 2)));
      const dx = 92 / half;
      return (
        <g>
          <rect x="-56" y="-32" width="112" height="64" rx="5" fill="rgba(15,23,42,0.24)" transform="translate(2,4)" />
          <rect x="-56" y="-30" width="112" height="60" rx="5" fill={`url(#absDark-${safeId})`} stroke="#09090B" strokeWidth="1.4" />
          <path d="M -56 -8 A 8 8 0 0 1 -56 8" fill="#475569" />
          <rect x="-46" y="-14" width="92" height="28" rx="3" fill="#09090B" opacity="0.65" />
          {Array.from({ length: half }).map((_, i) => {
            const x = -46 + dx / 2 + i * dx;
            return (
              <g key={i}>
                <circle cx={x} cy="-21" r="4" fill="#FACC15" stroke="#713F12" strokeWidth="0.9" />
                <circle cx={x} cy="-21" r="1.8" fill="#09090B" />
                <circle cx={x} cy="21" r="4" fill="#FACC15" stroke="#713F12" strokeWidth="0.9" />
                <circle cx={x} cy="21" r="1.8" fill="#09090B" />
              </g>
            );
          })}
          <text x="0" y="3" textAnchor="middle" fill="#E2E8F0" fontSize="9" fontWeight="800" fontFamily="IBM Plex Mono">
            DIP-{pins} SKT
          </text>
        </g>
      );
    }

    case 'relay_socket':
      return (
        <g>
          <line x1="-56" y1="0" x2="-42" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4" />
          <line x1="42" y1="0" x2="56" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4" />
          <rect x="-44" y="-36" width="88" height="72" rx="6" fill="rgba(15,23,42,0.24)" transform="translate(2,4)" />
          <rect x="-44" y="-36" width="88" height="72" rx="6" fill="#1E293B" stroke="#0F172A" strokeWidth="1.4" />
          <rect x="-32" y="-22" width="64" height="44" rx="4" fill="#0F172A" stroke="#475569" strokeWidth="1" />
          {[-18, 0, 18].map((x) => (
            <g key={x}>
              <rect x={x - 3} y="-14" width="6" height="10" rx="1" fill="#FACC15" />
              <rect x={x - 3} y="4" width="6" height="10" rx="1" fill="#FACC15" />
            </g>
          ))}
          <text x="0" y="31" textAnchor="middle" fill="#93C5FD" fontSize="6.8" fontWeight="800" fontFamily="IBM Plex Mono">
            RELAY BASE
          </text>
        </g>
      );

    case 'fuse_holder': {
      const closed = comp.switchClosed !== false;
      return (
        <g>
          <line x1="-56" y1="0" x2="-36" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4" />
          <line x1="36" y1="0" x2="56" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4" />
          <rect x="-38" y="-17" width="76" height="34" rx="5" fill="#1F2937" stroke="#0F172A" strokeWidth="1.3" />
          <rect x="-26" y="-10" width="52" height="20" rx="8" fill={closed ? '#E0F2FE' : '#FEE2E2'} opacity="0.82" stroke="#64748B" strokeWidth="1" />
          <rect x="-28" y="-11" width="12" height="22" rx="2" fill={`url(#metal-${safeId})`} />
          <rect x="16" y="-11" width="12" height="22" rx="2" fill={`url(#metal-${safeId})`} />
          {closed ? (
            <line x1="-16" y1="0" x2="16" y2="0" stroke="#F59E0B" strokeWidth="1.8" />
          ) : (
            <text x="0" y="3.5" textAnchor="middle" fill="#DC2626" fontSize="8" fontWeight="900">OPEN</text>
          )}
          <text x="0" y="29" textAnchor="middle" fill="#475569" className="dark:fill-slate-300" fontSize="7" fontWeight="800" fontFamily="IBM Plex Mono">
            FUSE HLD
          </text>
        </g>
      );
    }

    case 'battery_holder': {
      const v = comp.variant ?? '9V Clip';
      return (
        <g>
          <line x1="-56" y1="0" x2="-40" y2="0" stroke="#EF4444" strokeWidth="4" />
          <line x1="40" y1="0" x2="56" y2="0" stroke="#0F172A" strokeWidth="4" />
          <rect x="-42" y="-28" width="84" height="56" rx="7" fill="rgba(15,23,42,0.24)" transform="translate(2,4)" />
          <rect x="-42" y="-28" width="84" height="56" rx="7" fill="#1E293B" stroke="#0F172A" strokeWidth="1.4" />
          <rect x="-34" y="-18" width="68" height="36" rx="4" fill="#0F172A" stroke="#334155" strokeWidth="1" />
          <path d="M -30 0 L -24 -6 L -18 6 L -12 0" stroke="#CBD5E1" strokeWidth="2" fill="none" />
          <rect x="24" y="-10" width="6" height="20" rx="1" fill="#FACC15" />
          <text x="2" y="3" textAnchor="middle" fill="#F8FAFC" fontSize="8.5" fontWeight="800" fontFamily="IBM Plex Mono">
            {v}
          </text>
        </g>
      );
    }

    case 'jumper_bundle': {
      const label = comp.variant ?? 'M-M';
      return (
        <g>
          <line x1="-56" y1="0" x2="-38" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="3.2" />
          <line x1="38" y1="0" x2="56" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="3.2" />
          {['#EF4444', '#F59E0B', '#22C55E', '#3B82F6', '#A855F7'].map((col, idx) => (
            <path
              key={col}
              d={`M -34 ${-10 + idx * 5} C -12 ${-22 + idx * 5}, 12 ${22 - (4 - idx) * 5}, 34 ${-10 + idx * 5}`}
              stroke={col}
              strokeWidth="4"
              fill="none"
              strokeLinecap="round"
            />
          ))}
          <rect x="-42" y="-15" width="12" height="30" rx="2" fill="#09090B" />
          <rect x="30" y="-15" width="12" height="30" rx="2" fill="#09090B" />
          <text x="0" y="25" textAnchor="middle" fill="#334155" className="dark:fill-slate-200" fontSize="8" fontWeight="800" fontFamily="IBM Plex Mono">
            DUPONT {label}
          </text>
        </g>
      );
    }

    case 'alligator_clip':
      return (
        <g>
          <path d="M -56 0 C -22 -24, 22 24, 56 0" stroke="#DC2626" strokeWidth="4.5" fill="none" />
          <path d="M -42 -10 L -20 -4 L -24 6 L -42 10 Z" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1" />
          <path d="M 42 -10 L 20 -4 L 24 6 L 42 10 Z" fill="#18181B" stroke="#09090B" strokeWidth="1" />
          <text x="0" y="25" textAnchor="middle" fill="#334155" className="dark:fill-slate-200" fontSize="7.4" fontWeight="800" fontFamily="IBM Plex Mono">
            ALLIGATOR CLIPS
          </text>
        </g>
      );

    case 'usb_cable': {
      const vt = comp.variant ?? 'Type-C';
      return (
        <g>
          <line x1="-56" y1="0" x2="-38" y2="0" stroke="#1E293B" strokeWidth="6" />
          <line x1="38" y1="0" x2="56" y2="0" stroke="#1E293B" strokeWidth="6" />
          <rect x="-42" y="-14" width="24" height="28" rx="4" fill="#334155" stroke="#0F172A" strokeWidth="1.2" />
          <rect x="18" y="-14" width="24" height="28" rx="4" fill="#334155" stroke="#0F172A" strokeWidth="1.2" />
          <rect x="-18" y="-6" width="36" height="12" rx="4" fill="#0F172A" />
          <text x="0" y="3" textAnchor="middle" fill="#38BDF8" fontSize="6.5" fontWeight="800" fontFamily="IBM Plex Mono">
            USB
          </text>
          <text x="0" y="26" textAnchor="middle" fill="#334155" className="dark:fill-slate-200" fontSize="7.5" fontWeight="800" fontFamily="IBM Plex Mono">
            {vt}
          </text>
        </g>
      );
    }

    case 'pin_header': {
      const n = Math.min(10, Math.max(2, comp.pinCount ?? 8));
      const dx = 76 / n;
      return (
        <g>
          <line x1="-56" y1="0" x2="-40" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="3.2" />
          <line x1="40" y1="0" x2="56" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="3.2" />
          <rect x="-42" y="-9" width="84" height="18" rx="2" fill="#09090B" stroke="#334155" strokeWidth="1" />
          {Array.from({ length: n }).map((_, i) => {
            const x = -38 + dx / 2 + i * dx;
            return (
              <g key={i}>
                <line x1={x} y1="-22" x2={x} y2="22" stroke="#FACC15" strokeWidth="2.8" strokeLinecap="round" />
                <rect x={x - 2} y="-5" width="4" height="10" fill="#18181B" />
              </g>
            );
          })}
          <text x="0" y="30" textAnchor="middle" fill="#334155" className="dark:fill-slate-200" fontSize="7.2" fontWeight="800" fontFamily="IBM Plex Mono">
            HEADER {comp.pinCount ?? 8}P
          </text>
        </g>
      );
    }

    case 'pe_cable':
      return (
        <g>
          <line x1="0" y1="-24" x2="0" y2="-4" stroke="#16A34A" strokeWidth="6" />
          <line x1="0" y1="-24" x2="0" y2="-4" stroke="#FACC15" strokeWidth="6" strokeDasharray="5 5" />
          <circle cx="0" cy="10" r="18" fill="#16A34A" stroke="#FACC15" strokeWidth="3" />
          <line x1="-10" y1="8" x2="10" y2="8" stroke="#FFFFFF" strokeWidth="2.4" />
          <line x1="-6" y1="13" x2="6" y2="13" stroke="#FFFFFF" strokeWidth="2.2" />
          <line x1="-3" y1="18" x2="3" y2="18" stroke="#FFFFFF" strokeWidth="2" />
        </g>
      );

    case 'heatsink':
      return (
        <g>
          <rect x="-48" y="-34" width="96" height="68" rx="4" fill="rgba(15,23,42,0.24)" transform="translate(2,5)" />
          <rect x="-48" y="-34" width="96" height="68" rx="4" fill={`url(#metal-${safeId})`} stroke="#334155" strokeWidth="1.4" />
          {[-38, -26, -14, -2, 10, 22, 34].map((x) => (
            <rect key={x} x={x} y="-30" width="6" height="60" rx="1.5" fill="#1E293B" opacity="0.52" />
          ))}
          <rect x="-26" y="-10" width="52" height="20" rx="3" fill="#0F172A" opacity="0.88" />
          <text x="0" y="3" textAnchor="middle" fill="#E0F2FE" fontSize="8" fontWeight="800" fontFamily="IBM Plex Mono">
            {comp.variant ?? 'TO-220'}
          </text>
        </g>
      );

    case 'thermal_pad':
      return (
        <g>
          <rect x="-46" y="-28" width="92" height="56" rx="6" fill="rgba(15,23,42,0.18)" transform="translate(2,4)" />
          <rect x="-46" y="-28" width="92" height="56" rx="6" fill="#38BDF8" stroke="#0284C7" strokeWidth="1.4" opacity="0.88" />
          <line x1="-38" y1="-20" x2="38" y2="20" stroke="#E0F2FE" strokeWidth="1.2" opacity="0.6" />
          <line x1="-38" y1="20" x2="38" y2="-20" stroke="#E0F2FE" strokeWidth="1.2" opacity="0.6" />
          <text x="0" y="3" textAnchor="middle" fill="#0C4A6E" fontSize="8.2" fontWeight="900" fontFamily="IBM Plex Mono">
            {comp.variant ?? 'THERMAL PAD'}
          </text>
        </g>
      );

    case 'enclosure_box': {
      const vt = comp.variant ?? 'ABS IP65';
      const isTrans = vt === 'Transparent';
      const isAlu = vt === 'Aluminum';
      return (
        <g>
          <rect x="-52" y="-36" width="104" height="72" rx="10" fill="rgba(15,23,42,0.28)" transform="translate(2,5)" />
          <rect
            x="-52"
            y="-36"
            width="104"
            height="72"
            rx="10"
            fill={isTrans ? '#E0F2FE' : isAlu ? '#94A3B8' : '#475569'}
            fillOpacity={isTrans ? 0.55 : 1}
            stroke="#1E293B"
            strokeWidth="1.8"
          />
          <rect
            x="-44"
            y="-28"
            width="88"
            height="56"
            rx="6"
            fill={isTrans ? '#BAE6FD' : isAlu ? '#CBD5E1' : '#64748B'}
            fillOpacity={isTrans ? 0.4 : 1}
            stroke="#334155"
            strokeWidth="1"
          />
          {[-42, 42].map((x) =>
            [-26, 26].map((y) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="3.4" fill="#E2E8F0" stroke="#334155" strokeWidth="0.9" />
            ))
          )}
          <text x="0" y="3" textAnchor="middle" fill={isAlu || isTrans ? '#0F172A' : '#FFFFFF'} fontSize="8.5" fontWeight="800" fontFamily="IBM Plex Mono">
            {vt}
          </text>
        </g>
      );
    }

    case 'mb102_psu': {
      const is33 = comp.variant === '3.3V';
      return (
        <g>
          <line x1="-56" y1="0" x2="-46" y2="0" stroke="#EF4444" strokeWidth="4.2" />
          <line x1="46" y1="0" x2="56" y2="0" stroke="#1E293B" strokeWidth="4.2" />
          <rect x="-48" y="-34" width="96" height="68" rx="6" fill="rgba(15,23,42,0.26)" transform="translate(2,4)" />
          <rect x="-48" y="-34" width="96" height="68" rx="6" fill="#0F172A" stroke="#334155" strokeWidth="1.4" />
          <rect x="-40" y="-26" width="22" height="16" rx="2" fill="#334155" />
          <rect x="18" y="-26" width="22" height="16" rx="2" fill="#1E293B" stroke="#64748B" strokeWidth="0.8" />
          <circle cx="-12" cy="14" r="4.5" fill={running ? '#22C55E' : '#14532D'} />
          <text x="0" y="-2" textAnchor="middle" fill="#FDE047" fontSize="9.5" fontWeight="900" fontFamily="IBM Plex Mono">
            MB102
          </text>
          <text x="12" y="18" textAnchor="middle" fill={is33 ? '#38BDF8' : '#4ADE80'} fontSize="10" fontWeight="900" fontFamily="IBM Plex Mono">
            {is33 ? '3.3V' : '5.0V'}
          </text>
        </g>
      );
    }

    case 'func_gen': {
      const wf = comp.waveform ?? 'sine';
      const pathD =
        wf === 'square'
          ? 'M -34 4 L -34 -12 L -18 -12 L -18 4 L -2 4 L -2 -12 L 14 -12 L 14 4 L 30 4'
          : wf === 'triangle'
          ? 'M -34 4 L -22 -12 L -10 4 L 2 -12 L 14 4 L 26 -12 L 34 0'
          : 'M -34 -4 Q -26 -18, -18 -4 T -2 -4 T 14 -4 T 30 -4';
      return (
        <g>
          <line x1="-56" y1="0" x2="-48" y2="0" stroke="#EF4444" strokeWidth="4" />
          <line x1="48" y1="0" x2="56" y2="0" stroke="#1E293B" strokeWidth="4" />
          <rect x="-50" y="-36" width="100" height="72" rx="7" fill="rgba(15,23,42,0.28)" transform="translate(2,4)" />
          <rect x="-50" y="-36" width="100" height="72" rx="7" fill="#1E293B" stroke="#0F172A" strokeWidth="1.5" />
          <rect x="-42" y="-26" width="84" height="34" rx="4" fill="#020617" stroke="#334155" strokeWidth="1" />
          <path d={pathD} stroke="#22D3EE" strokeWidth="2.2" fill="none" />
          <text x="0" y="22" textAnchor="middle" fill="#F8FAFC" fontSize="8" fontWeight="800" fontFamily="IBM Plex Mono">
            {(comp.frequencyHz ?? 1000) >= 1000
              ? `${((comp.frequencyHz ?? 1000) / 1000).toFixed(1)}kHz`
              : `${comp.frequencyHz ?? 1000}Hz`}{' '}
            · {comp.value}Vpp
          </text>
        </g>
      );
    }

    case 'soldering_kit': {
      const hot = Boolean(comp.solderingActive);
      return (
        <g>
          <rect x="-50" y="-32" width="100" height="64" rx="7" fill="rgba(15,23,42,0.22)" transform="translate(2,4)" />
          <rect x="-50" y="-32" width="100" height="64" rx="7" fill="#1E293B" stroke="#0F172A" strokeWidth="1.4" />
          {/* Iron handle + glowing tip */}
          <rect x="-40" y="-12" width="44" height="14" rx="4" fill="#2563EB" />
          <rect x="4" y="-8" width="24" height="6" rx="1" fill={`url(#metal-${safeId})`} />
          <polygon points="28,-8 42,-5 28,-2" fill={hot ? '#FB923C' : '#94A3B8'} />
          {hot && <circle cx="40" cy="-5" r="8" fill="#F97316" opacity="0.45" className="animate-thermal" />}
          {/* Solder spool */}
          <circle cx="-22" cy="17" r="9" fill="#CBD5E1" stroke="#475569" strokeWidth="1.2" />
          <circle cx="-22" cy="17" r="3" fill="#0F172A" />
          <text x="16" y="20" textAnchor="middle" fill={hot ? '#FDBA74' : '#CBD5E1'} fontSize="8" fontWeight="800" fontFamily="IBM Plex Mono">
            {hot ? `${comp.solderTempC ?? 350}°C` : 'OFF'}
          </text>
        </g>
      );
    }

    case 'incandescent_bulb':
    case 'lamp_220v': {
      const is220 = comp.category === 'lamp_220v';
      const glow = isCharred ? 0 : brightness;
      return (
        <g>
          <line x1="-24" y1="30" x2="-24" y2="46" stroke={`url(#metal-${safeId})`} strokeWidth="4" />
          <line x1="24" y1="30" x2="24" y2="46" stroke={`url(#metal-${safeId})`} strokeWidth="4" />
          {glow > 0.08 && (
            <circle cx="0" cy="-10" r={30 + glow * 20} fill="#FEF08A" opacity={glow * 0.45} className="pointer-events-none" />
          )}
          <circle
            cx="0"
            cy="-10"
            r="26"
            fill={isCharred ? '#1F2937' : glow > 0.08 ? '#FEF08A' : '#F8FAFC'}
            stroke={is220 ? '#EA580C' : '#94A3B8'}
            strokeWidth={is220 ? 2 : 1.4}
          />
          <path d="M -9 10 L -5 -10 Q 0 -18, 5 -10 L 9 10" stroke={glow > 0.08 ? '#F97316' : '#475569'} strokeWidth="2.2" fill="none" />
          <rect x="-14" y="13" width="28" height="20" rx="4" fill={`url(#metal-${safeId})`} stroke="#334155" strokeWidth="1" />
          <text x="0" y="26" textAnchor="middle" fill="#0F172A" fontSize="6.8" fontWeight="900" fontFamily="IBM Plex Mono">
            {is220 ? '220V~' : comp.variant ?? '12V'}
          </text>
        </g>
      );
    }

    case 'led_strip': {
      const col = comp.colorVariant ?? '#FDE047';
      return (
        <g>
          <line x1="-76" y1="0" x2="-68" y2="0" stroke="#EF4444" strokeWidth="4" />
          <line x1="68" y1="0" x2="76" y2="0" stroke="#0F172A" strokeWidth="4" />
          <rect x="-70" y="-14" width="140" height="28" rx="5" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.3" />
          {[-50, -25, 0, 25, 50].map((x) => (
            <g key={x}>
              {brightness > 0.08 && !isCharred && (
                <circle cx={x} cy="0" r={10 + brightness * 10} fill={col} opacity={brightness * 0.45} />
              )}
              <rect x={x - 6} y="-6" width="12" height="12" rx="2" fill={isCharred ? '#1F2937' : brightness > 0.08 ? col : '#CBD5E1'} stroke="#475569" strokeWidth="0.9" />
            </g>
          ))}
        </g>
      );
    }

    case 'heater_load': {
      const hotGlow = Math.min(1, running ? (telemetry?.ledBrightness ?? 0) : 0);
      return (
        <g>
          <line x1="-56" y1="0" x2="-44" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4.2" />
          <line x1="44" y1="0" x2="56" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4.2" />
          <rect x="-46" y="-20" width="92" height="40" rx="6" fill="#E7E5E4" stroke="#78716C" strokeWidth="1.4" />
          <path
            d="M -36 0 L -28 -11 L -20 11 L -12 -11 L -4 11 L 4 -11 L 12 11 L 20 -11 L 28 11 L 36 0"
            stroke={hotGlow > 0.15 ? '#EA580C' : '#57534E'}
            strokeWidth="3.2"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {hotGlow > 0.25 && (
            <rect x="-42" y="-16" width="84" height="32" rx="4" fill="#F97316" opacity={hotGlow * 0.35} className="animate-thermal" />
          )}
          <text x="0" y="30" textAnchor="middle" fill="#334155" className="dark:fill-slate-200" fontSize="7.4" fontWeight="800" fontFamily="IBM Plex Mono">
            {comp.resistanceOhm ?? 10}Ω · {comp.powerRating ?? 25}W
          </text>
        </g>
      );
    }

    case 'electric_bell': {
      const ring = running && (telemetry?.ledBrightness ?? 0) > 0.5;
      return (
        <g>
          <line x1="-56" y1="0" x2="-38" y2="0" stroke="#EF4444" strokeWidth="4" />
          <line x1="38" y1="0" x2="56" y2="0" stroke="#0F172A" strokeWidth="4" />
          <rect x="-42" y="-34" width="84" height="68" rx="8" fill="#1E293B" stroke="#0F172A" strokeWidth="1.4" />
          <circle cx="-4" cy="-2" r="24" fill={`url(#brass-${safeId})`} stroke="#78350F" strokeWidth="1.6" />
          <circle cx="-4" cy="-2" r="6" fill="#451A03" />
          <line x1="28" y1="-16" x2="21" y2="4" stroke="#E2E8F0" strokeWidth="2.8" />
          <circle cx="21" cy="4" r="5" fill={ring ? '#FDE047' : '#CBD5E1'} stroke="#334155" strokeWidth="1" />
          {ring && (
            <path d="M 30 -24 Q 40 -14, 30 -4 M -36 -18 Q -46 -4, -36 10" stroke="#F59E0B" strokeWidth="2.2" fill="none" />
          )}
          <text x="0" y="30" textAnchor="middle" fill="#FDE68A" fontSize="7" fontWeight="800" fontFamily="IBM Plex Mono">
            {ring ? 'RING!' : 'BELL 12V'}
          </text>
        </g>
      );
    }

    default:
      return null;
  }
}
