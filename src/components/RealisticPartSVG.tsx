import { useId } from 'react';
import type { BoardComponent, CatalogEntry, ComponentCategory, ComponentTelemetry, MountPackage } from '../types';
import { getResistorColorBands } from '../engine/pinMap';
import { renderExtendedPartSVG } from './ExtendedPartSVG';
import { renderMegaPartSVG } from './MegaPartSVG';
import { renderBenchPartSVG } from './BenchPartSVG';

interface Props {
  comp: BoardComponent;
  telemetry?: ComponentTelemetry;
  running: boolean;
}

/**
 * Photorealistic Industrial SVG Component Renderer.
 * Layered metallic reflections, brushed aluminum, matte ABS epoxy, ceramic bodies,
 * transparent glass domes, laser-etched markings, plus physically animated failure VFX
 * (capacitor bulge/V-vent crack/leak/explosion, resistor & LED charring/ember/smoke,
 * fuse filament melt & soot, sparks, and thermal radial auras with live °C heat).
 */
export function RealisticPartSVG({ comp, telemetry, running }: Props) {
  const reactId = useId();
  const safeId = `${comp.uid}-${reactId}`.replace(/[^a-zA-Z0-9]/g, '');
  const damaged = comp.damage;
  const tempC = telemetry?.tempC ?? 25;
  const isFault = telemetry?.status === 'fault' && running;
  const isWarning = telemetry?.status === 'warning' && running;
  const isHot = (running && tempC > 48) || isFault;
  const heatIntensity = Math.max(0, Math.min(1, (tempC - 35) / 95));
  const brightness = running ? (telemetry?.ledBrightness ?? 0) : 0;

  const isCharred = Boolean(damaged?.burned || damaged?.exploded);
  const isGlowingHot = isFault && (comp.category === 'resistor' || comp.category === 'led' || comp.category === 'fuse');

  const renderThermalAura = (radius = 44) => {
    if (!isHot && !isWarning && !damaged?.burned && !damaged?.exploded) return null;
    if (comp.category === 'ground' || comp.category === 'switch') return null;
    const op = isFault ? 0.85 : Math.max(0.22, heatIntensity * 0.78);
    return (
      <circle
        cx="0"
        cy="0"
        r={radius + (isFault ? 12 : heatIntensity * 10)}
        fill={`url(#thermalGlow-${safeId})`}
        opacity={op}
        className="animate-thermal pointer-events-none"
      />
    );
  };

  const renderSmokeParticles = (yOffset = -14, heavy = false) => (
    <g className="pointer-events-none" transform={`translate(0, ${yOffset})`}>
      <circle cx="-8" cy="-4" r={heavy ? 11 : 8} fill="#3F3F46" className="animate-smoke-1" />
      <circle cx="9" cy="-8" r={heavy ? 13 : 9.5} fill="#52525B" className="animate-smoke-2" />
      <circle cx="0" cy="-2" r={heavy ? 12 : 8.5} fill="#27272A" className="animate-smoke-3" />
      {heavy && (
        <>
          <circle cx="-12" cy="-10" r="10" fill="#71717A" className="animate-smoke-4" />
          <circle cx="12" cy="-12" r="11" fill="#3F3F46" className="animate-smoke-5" />
        </>
      )}
    </g>
  );

  const renderSparkBurst = (cx = 0, cy = -8, scale = 1) => (
    <g transform={`translate(${cx}, ${cy}) scale(${scale})`} className="pointer-events-none">
      <g className="animate-spark">
        <path
          d="M 0 -24 L 4 -7 L 20 -11 L 7 1 L 13 18 L 0 6 L -14 17 L -7 1 L -20 -9 L -5 -7 Z"
          fill="#FEF08A"
          stroke="#EA580C"
          strokeWidth="1.2"
        />
        <circle cx="0" cy="0" r="5" fill="#FFFFFF" />
      </g>
      <g className="animate-spark-fast">
        <line x1="-22" y1="-16" x2="-10" y2="-6" stroke="#FDE047" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="22" y1="-14" x2="11" y2="-5" stroke="#FB923C" strokeWidth="2" strokeLinecap="round" />
        <line x1="-18" y1="14" x2="-8" y2="5" stroke="#FDE047" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="18" y1="15" x2="9" y2="6" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
      </g>
    </g>
  );

  const renderBody = () => {
    switch (comp.category) {
      case 'source':
        return (
          <g>
            {/* Grounded board drop shadow */}
            <rect x="-32" y="-36" width="66" height="92" rx="7" fill="rgba(15,23,42,0.22)" transform="translate(2,5)" />
            {/* Machined metallic bottom crimp */}
            <rect x="-31" y="42" width="62" height="10" rx="3" fill={`url(#metal-${safeId})`} stroke="#334155" strokeWidth="1" />
            <line x1="-28" y1="45" x2="28" y2="45" stroke="#FFFFFF" opacity="0.45" strokeWidth="1" />
            {/* Main matte ABS / metallic foil battery casing */}
            <rect x="-31" y="-36" width="62" height="80" rx="6" fill={`url(#batBody-${safeId})`} stroke="#0F172A" strokeWidth="1.3" />
            {/* Anodized copper top jacket */}
            <rect x="-31" y="-36" width="62" height="27" rx="6" fill={`url(#copperGrad-${safeId})`} />
            <rect x="-31" y="-13" width="62" height="5" fill="#451A03" opacity="0.55" />
            {/* Brass & steel top terminals (+ and -) */}
            <rect x="-26" y="-51" width="12" height="15" rx="2" fill={`url(#metal-${safeId})`} stroke="#334155" strokeWidth="1" />
            <rect x="-23" y="-49" width="3" height="11" fill="#FFFFFF" opacity="0.5" />
            <circle cx="-20" cy="-50" r="3.6" fill="#DC2626" opacity="0.92" />
            <rect x="14" y="-51" width="12" height="15" rx="2" fill={`url(#metal-${safeId})`} stroke="#334155" strokeWidth="1" />
            <rect x="17" y="-49" width="3" height="11" fill="#FFFFFF" opacity="0.45" />
            {/* Beveled glossy cylindrical highlight */}
            <rect x="-26" y="-32" width="7" height="72" rx="3.5" fill="#FFFFFF" opacity="0.18" />
            <rect x="20" y="-32" width="4" height="72" rx="2" fill="#000000" opacity="0.22" />
            {/* Etched markings */}
            <text x="-20" y="-20" textAnchor="middle" fill="#FFFBEB" fontSize="13.5" fontWeight="900">+</text>
            <text x="20" y="-20" textAnchor="middle" fill="#FFFBEB" fontSize="14.5" fontWeight="900">−</text>
            <text x="0" y="9" textAnchor="middle" fill="#F8FAFC" fontSize="14.5" fontWeight="800" fontFamily="IBM Plex Mono, monospace">
              {comp.valueLabel}
            </text>
            <text x="0" y="25" textAnchor="middle" fill="#CBD5E1" fontSize="7.4" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
              DC {comp.currentRating ? `${comp.currentRating}A` : 'BAT'}
            </text>
          </g>
        );

      case 'ac_mains':
        return (
          <g>
            {/* Grounded shadow */}
            <rect x="-42" y="-38" width="84" height="86" rx="10" fill="rgba(15,23,42,0.28)" transform="translate(2,5)" />
            {/* Matte ABS industrial terminal block */}
            <rect x="-41" y="-39" width="82" height="84" rx="10" fill={`url(#absDark-${safeId})`} stroke="#090D16" strokeWidth="1.5" />
            <rect x="-35" y="-33" width="70" height="72" rx="7" fill="#1E293B" stroke="#475569" strokeWidth="1" />
            <rect x="-33" y="-31" width="66" height="68" rx="6" fill="none" stroke="#FFFFFF" strokeOpacity="0.09" strokeWidth="1" />
            {/* High-voltage AC faceplate emblem */}
            <circle cx="-10" cy="-6" r="19" fill="#0B1120" stroke="#F59E0B" strokeWidth="2.4" />
            <circle cx="-10" cy="-6" r="15.5" fill="none" stroke="#FDE68A" strokeOpacity="0.22" strokeWidth="1" />
            <path d="M -21 -6 Q -15.5 -16 -10 -6 T 1 -6" fill="none" stroke="#FDBA74" strokeWidth="2.6" strokeLinecap="round" />
            {/* Machined slotted brass screw terminals */}
            <circle cx="31" cy="-22" r="6.2" fill={`url(#brass-${safeId})`} stroke="#78350F" strokeWidth="1" />
            <line x1="27" y1="-26" x2="35" y2="-18" stroke="#451A03" strokeWidth="1.6" />
            <circle cx="31" cy="12" r="6.2" fill={`url(#brass-${safeId})`} stroke="#78350F" strokeWidth="1" />
            <line x1="27" y1="8" x2="35" y2="16" stroke="#451A03" strokeWidth="1.6" />
            <circle cx="31" cy="34" r="6.2" fill="#16A34A" stroke="#14532D" strokeWidth="1" />
            <line x1="27" y1="30" x2="35" y2="38" stroke="#052E16" strokeWidth="1.6" />
            <text x="21" y="-19" textAnchor="end" fill="#FCA5A5" fontSize="8" fontWeight="800" fontFamily="IBM Plex Mono">L</text>
            <text x="21" y="15" textAnchor="end" fill="#93C5FD" fontSize="8" fontWeight="800" fontFamily="IBM Plex Mono">N</text>
            <text x="21" y="37" textAnchor="end" fill="#86EFAC" fontSize="7.5" fontWeight="800" fontFamily="IBM Plex Mono">PE</text>
            <text x="-10" y="27" textAnchor="middle" fill="#F8FAFC" fontSize="9.2" fontWeight="800" fontFamily="IBM Plex Mono">
              {comp.valueLabel}
            </text>
            <text x="-10" y="36" textAnchor="middle" fill="#FDE68A" fontSize="6.5" fontWeight="700" fontFamily="IBM Plex Mono">
              {comp.frequencyHz ?? 50}Hz
            </text>
          </g>
        );

      case 'resistor': {
        const bands = getResistorColorBands(comp.value);
        return (
          <g>
            {/* Solder fillet pads + metallic tinned leads */}
            <line x1="-56" y1="0" x2="56" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4.6" strokeLinecap="round" />
            <line x1="-56" y1="-1.1" x2="56" y2="-1.1" stroke="#FFFFFF" opacity="0.55" strokeWidth="1" />
            {/* Metallic end collars */}
            <ellipse cx="-33" cy="0" rx="3" ry="6" fill="#94A3B8" stroke="#475569" strokeWidth="0.6" />
            <ellipse cx="33" cy="0" rx="3" ry="6" fill="#94A3B8" stroke="#475569" strokeWidth="0.6" />
            {/* Grounded shadow */}
            <ellipse cx="0" cy="11" rx="35" ry="6.5" fill="rgba(15,23,42,0.2)" />
            {/* Glazed ceramic dumbbell body */}
            <path
              d="M -33,-12 Q -36,-13.5 -29,-14.5 L -21,-12 L 21,-12 L 29,-14.5 Q 36,-13.5 33,-12 L 35.5,0 L 33,12 Q 36,13.5 29,14.5 L 21,12 L -21,12 L -29,14.5 Q -36,13.5 -33,12 L -35.5,0 Z"
              fill={
                isCharred
                  ? `url(#charredBody-${safeId})`
                  : isGlowingHot
                  ? `url(#hotBody-${safeId})`
                  : `url(#resBody-${safeId})`
              }
              stroke={isCharred ? '#09090B' : isGlowingHot ? '#DC2626' : '#855E34'}
              strokeWidth={isGlowingHot ? 1.8 : 1.15}
            />
            {/* Authentic color code bands with subtle curved sheen */}
            {!isCharred && (
              <>
                <rect x="-22" y="-12" width="5.6" height="24" rx="1" fill={bands[0]} opacity={isGlowingHot ? 0.5 : 1} />
                <rect x="-11" y="-11.7" width="5.6" height="23.4" rx="1" fill={bands[1]} opacity={isGlowingHot ? 0.5 : 1} />
                <rect x="0" y="-11.7" width="5.6" height="23.4" rx="1" fill={bands[2]} opacity={isGlowingHot ? 0.5 : 1} />
                <rect x="16" y="-12" width="5" height="24" rx="1" fill={bands[3]} opacity={isGlowingHot ? 0.6 : 1} />
              </>
            )}
            {/* Charring crack & ash markings when burned */}
            {isCharred && (
              <g>
                <ellipse cx="0" cy="-1" rx="18" ry="11" fill="#09090B" opacity="0.72" />
                <path d="M -10 -10 L -2 -1 L 6 -5 L 12 8 M -2 -1 L -8 9" stroke="#3F3F46" strokeWidth="1.6" fill="none" />
                <circle cx="2" cy="0" r="2.5" fill="#F97316" opacity="0.55" className="animate-ember" />
              </g>
            )}
            {/* Glowing orange ember crack when actively overheating */}
            {isGlowingHot && !isCharred && (
              <ellipse cx="0" cy="0" rx="16" ry="8" fill="#EF4444" opacity="0.45" className="animate-ember" />
            )}
            {/* Glossy ceramic top specular streak */}
            <rect x="-28" y="-10" width="56" height="4.2" rx="2.1" fill="#FFFFFF" opacity={isCharred ? 0.08 : 0.42} />
            <rect x="-28" y="7" width="56" height="3.5" rx="1.7" fill="#000000" opacity="0.16" />
            {/* Crisp etched value label underneath */}
            <text x="0" y="27" textAnchor="middle" fill={isCharred ? '#DC2626' : '#1E293B'} className={isCharred ? '' : 'dark:fill-slate-100'} fontSize="10.2" fontWeight="800" fontFamily="IBM Plex Mono, monospace">
              {isCharred ? 'BURNED' : comp.valueLabel}
            </text>
            {comp.powerRating && comp.powerRating !== 0.25 && !isCharred && (
              <text x="0" y="36" textAnchor="middle" fill="#64748B" className="dark:fill-slate-400" fontSize="7" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
                {comp.powerRating}W
              </text>
            )}
          </g>
        );
      }

      case 'capacitor': {
        const isElec = comp.isElectrolytic !== false;
        const isBulging = isElec && (damaged?.bulged || damaged?.exploded || (isFault && running));
        return (
          <g>
            {/* Electrolyte chemical leak puddle on explosion */}
            {isElec && damaged?.exploded && (
              <ellipse
                cx="4"
                cy="30"
                rx="38"
                ry="11"
                fill={`url(#leakGrad-${safeId})`}
                className="animate-leak pointer-events-none"
              />
            )}

            {/* Tinned metal radial leads */}
            <line x1="-16" y1="22" x2="-16" y2="39" stroke={`url(#metal-${safeId})`} strokeWidth="3.8" strokeLinecap="round" />
            <line x1="16" y1="22" x2="16" y2="39" stroke={`url(#metal-${safeId})`} strokeWidth="3.8" strokeLinecap="round" />

            {isElec ? (
              <g className={isBulging && !damaged?.exploded ? 'animate-bulge' : ''}>
                {/* Grounded shadow */}
                <ellipse cx="0" cy="25" rx="27" ry="7.5" fill="rgba(15,23,42,0.28)" />
                {/* Bottom chamfered black plastic seat ring */}
                <rect x="-26" y="18" width="52" height="7" rx="3" fill="#0F172A" />
                {/* Glossy cylindrical sleeve */}
                <rect
                  x="-25.5"
                  y="-26"
                  width="51"
                  height="46"
                  rx="4.5"
                  fill={damaged?.exploded ? `url(#charredBody-${safeId})` : `url(#capBody-${safeId})`}
                  stroke="#0B1120"
                  strokeWidth="1.25"
                />
                {/* Vertical glossy reflection */}
                <rect x="-21" y="-23" width="6" height="40" rx="3" fill="#FFFFFF" opacity={damaged?.exploded ? 0.08 : 0.24} />
                {/* Crisp negative white polarity stripe */}
                <rect x="8.5" y="-26" width="12.5" height="46" fill={damaged?.exploded ? '#94A3B8' : '#E2E8F0'} opacity="0.95" />
                <text x="14.8" y="-8" textAnchor="middle" fill="#0F172A" fontSize="11.5" fontWeight="900">−</text>
                <text x="14.8" y="10" textAnchor="middle" fill="#0F172A" fontSize="11.5" fontWeight="900">−</text>

                {/* Brushed aluminum top lid (domed up when bulging/exploded) */}
                <ellipse
                  cx="0"
                  cy={isBulging ? -29 : -26}
                  rx={isBulging ? 25.5 : 25}
                  ry={isBulging ? 11.5 : 8}
                  fill={damaged?.exploded ? '#3F3F46' : `url(#metal-${safeId})`}
                  stroke="#334155"
                  strokeWidth="1.1"
                />
                {/* Precision K-vent / V-vent score lines */}
                {!damaged?.exploded ? (
                  <path
                    d="M -12 -26 L 12 -26 M 0 -31 L 0 -21 M -8 -29 L 8 -23 M 8 -29 L -8 -23"
                    stroke={isBulging ? '#991B1B' : '#475569'}
                    strokeWidth={isBulging ? 1.4 : 0.9}
                    opacity={isBulging ? 0.85 : 0.65}
                  />
                ) : (
                  /* Blown-open jagged V-vent crack with internal foil burst */
                  <g>
                    <path
                      d="M -15 -29 L -4 -37 L 2 -27 L 13 -35 L 16 -24 L 0 -21 L -14 -23 Z"
                      fill="#09090B"
                      stroke="#78350F"
                      strokeWidth="1.4"
                    />
                    <path
                      d="M -8 -29 L -3 -35 M 5 -28 L 10 -34 M -2 -27 L 2 -21"
                      stroke="#D4D4D8"
                      strokeWidth="1.4"
                    />
                    {/* Amber residue specks */}
                    <circle cx="-11" cy="-16" r="2.2" fill="#92400E" opacity="0.85" />
                    <circle cx="9" cy="-13" r="1.8" fill="#78350F" opacity="0.8" />
                  </g>
                )}

                <text x="-8.5" y="-3" textAnchor="middle" fill="#FFFFFF" fontSize="8.8" fontWeight="800" fontFamily="IBM Plex Mono">
                  {comp.valueLabel.replace(/\s+/g, '')}
                </text>
                <text x="-8.5" y="10" textAnchor="middle" fill="#BAE6FD" fontSize="8.1" fontWeight="700" fontFamily="IBM Plex Mono">
                  {comp.voltageRating ?? 16}V
                </text>
                <text x="-16" y="34" textAnchor="end" dx="-5" fill="#DC2626" fontSize="10" fontWeight="900">+</text>
              </g>
            ) : (
              <g>
                {/* Grounded shadow */}
                <ellipse cx="0" cy="22" rx="20" ry="5.5" fill="rgba(15,23,42,0.18)" />
                {/* Dip-coated epoxy shoulders */}
                <rect x="-18" y="15" width="7" height="9" rx="3" fill={isCharred ? '#18181B' : '#EA580C'} />
                <rect x="11" y="15" width="7" height="9" rx="3" fill={isCharred ? '#18181B' : '#EA580C'} />
                {/* Glossy ceramic disc body */}
                <circle
                  cx="0"
                  cy="-2"
                  r="23.5"
                  fill={isCharred ? `url(#charredBody-${safeId})` : `url(#ceramic-${safeId})`}
                  stroke={isCharred ? '#09090B' : '#92400E'}
                  strokeWidth="1.3"
                />
                <ellipse cx="-7" cy="-11" rx="8" ry="4" fill="#FFFFFF" opacity={isCharred ? 0.1 : 0.45} transform="rotate(-18 -7 -11)" />
                {isCharred && (
                  <path d="M -9 -14 L 0 -2 L 10 8 M 0 -2 L -7 9" stroke="#3F3F46" strokeWidth="1.8" fill="none" />
                )}
                <text x="0" y="0" textAnchor="middle" fill={isCharred ? '#FCA5A5' : '#451A03'} fontSize="9.5" fontWeight="800" fontFamily="IBM Plex Mono">
                  {comp.valueLabel.replace(/\s+/g, '')}
                </text>
                <text x="0" y="12" textAnchor="middle" fill={isCharred ? '#D4D4D8' : '#78350F'} fontSize="7.4" fontWeight="700" fontFamily="IBM Plex Mono">
                  {comp.voltageRating ?? 50}V
                </text>
              </g>
            )}
          </g>
        );
      }

      case 'led': {
        const col = comp.colorVariant ?? '#EF4444';
        return (
          <g>
            {/* Dynamic luminous halo when illuminated */}
            {brightness > 0.02 && !isCharred && (
              <>
                <circle cx="0" cy="-12" r={34 + brightness * 28} fill={col} opacity={0.22 * brightness} />
                <circle cx="0" cy="-12" r={20 + brightness * 12} fill={col} opacity={0.48 * brightness} />
              </>
            )}
            {/* Tinned metallic leads (longer anode +, shorter cathode -) */}
            <line x1="-14" y1="12" x2="-14" y2="41" stroke={`url(#metal-${safeId})`} strokeWidth="3.8" strokeLinecap="round" />
            <line x1="14" y1="12" x2="14" y2="38" stroke={`url(#metal-${safeId})`} strokeWidth="3.8" strokeLinecap="round" />
            {/* Grounded shadow */}
            <ellipse cx="0" cy="18" rx="25" ry="5.5" fill="rgba(15,23,42,0.22)" />
            {/* Epoxy flange base with flat cathode bevel */}
            <rect x="-25.5" y="5" width="51" height="10.5" rx="3" fill={isCharred ? '#18181B' : col} opacity={isCharred ? 0.98 : 0.9} stroke="#0F172A" strokeWidth="1.15" />
            {/* Translucent glass dome */}
            <path
              d="M -20.5 7 L -20.5 -13 A 20.5 21.5 0 0 1 20.5 -13 L 20.5 7 Z"
              fill={isCharred ? `url(#charredBody-${safeId})` : isGlowingHot ? '#DC2626' : col}
              fillOpacity={isCharred ? 0.96 : brightness > 0.05 ? 0.96 : 0.72}
              stroke="#0F172A"
              strokeWidth="1.2"
            />
            {/* Inner metallic reflector cup / anvil & post */}
            {!isCharred && (
              <g opacity="0.52">
                <path d="M -9 5 L -9 -10 L -1 -10 L -1 -7 L 3 -10" stroke="#0F172A" strokeWidth="2.1" fill="none" />
                <path d="M 9 5 L 9 -11 L 2 -6" stroke="#0F172A" strokeWidth="2.1" fill="none" />
              </g>
            )}
            {/* Bright die emission hotspot */}
            {(brightness > 0.05 || isGlowingHot) && !isCharred && (
              <circle
                cx="0"
                cy="-10"
                r={isGlowingHot ? 8 : 4.5 + brightness * 4.5}
                fill={isGlowingHot ? '#FEF08A' : '#FFFFFF'}
                opacity={isGlowingHot ? 0.95 : Math.min(1, brightness + 0.25)}
                className={isGlowingHot ? 'animate-ember' : undefined}
              />
            )}
            {/* Burn crack & soot inside dome when burned */}
            {isCharred && (
              <g>
                <ellipse cx="0" cy="-9" rx="13" ry="12" fill="#09090B" opacity="0.72" />
                <path d="M -7 -24 L -1 -12 L 8 -18 L 2 -4" stroke="#52525B" strokeWidth="1.6" fill="none" />
              </g>
            )}
            {/* Dual curved glass specular reflections */}
            <path d="M -11 -21 Q -5 -28 3 -25" fill="none" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" opacity={isCharred ? 0.22 : 0.75} />
            <path d="M -14 -12 Q -14 -18 -11 -20" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" opacity={isCharred ? 0.14 : 0.45} />
            {/* Markings */}
            <text x="0" y="13" textAnchor="middle" fill="#FFFFFF" fontSize="7" fontWeight="800" fontFamily="IBM Plex Mono">
              {isCharred ? 'DEAD' : 'LED'}
            </text>
            <text x="-14" y="30" textAnchor="end" dx="-5" fill="#DC2626" fontSize="10" fontWeight="900">+</text>
            <text x="14" y="30" textAnchor="start" dx="5" fill="#475569" fontSize="11" fontWeight="900">−</text>
            <text x="0" y="31" textAnchor="middle" fill="#334155" className="dark:fill-slate-200" fontSize="7.4" fontWeight="700" fontFamily="IBM Plex Mono">
              {comp.forwardVoltage ?? 2}V
            </text>
          </g>
        );
      }

      case 'diode':
      case 'zener': {
        const isZener = comp.category === 'zener';
        return (
          <g>
            <line x1="-56" y1="0" x2="56" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4.4" strokeLinecap="round" />
            <line x1="-56" y1="-1" x2="56" y2="-1" stroke="#FFFFFF" opacity="0.5" strokeWidth="1" />
            <ellipse cx="0" cy="13" rx="31" ry="5" fill="rgba(15,23,42,0.22)" />
            <rect
              x="-30"
              y="-13.5"
              width="60"
              height="27"
              rx="4.5"
              fill={isCharred ? `url(#charredBody-${safeId})` : isZener ? `url(#zenerGlass-${safeId})` : `url(#absDark-${safeId})`}
              stroke="#09090B"
              strokeWidth="1.25"
            />
            {/* Cathode silver/black polarity band */}
            <rect x="13.5" y="-13.5" width="9.5" height="27" fill={isZener ? '#09090B' : '#E2E8F0'} />
            <rect x="-26" y="-10.5" width="35" height="3.8" rx="1.9" fill="#FFFFFF" opacity={isZener ? 0.42 : 0.22} />
            <text x="-7" y="3.5" textAnchor="middle" fill={isZener ? '#FFFBEB' : '#F8FAFC'} fontSize="8.8" fontWeight="800" fontFamily="IBM Plex Mono">
              {comp.code}
            </text>
            <text x="-40" y="-9" textAnchor="middle" fill="#475569" className="dark:fill-slate-300" fontSize="8.5" fontWeight="800">A+</text>
            <text x="40" y="-9" textAnchor="middle" fill="#475569" className="dark:fill-slate-300" fontSize="8.5" fontWeight="800">K−</text>
            {isZener && (
              <text x="0" y="25" textAnchor="middle" fill="#9A3412" className="dark:fill-orange-300" fontSize="8.5" fontWeight="800" fontFamily="IBM Plex Mono">
                {comp.zenerVoltage ? `${comp.zenerVoltage}V` : comp.valueLabel}
              </text>
            )}
          </g>
        );
      }

      case 'fuse': {
        const blown = Boolean(damaged?.fuseBlown);
        const melting = isFault && !blown;
        return (
          <g>
            <line x1="-56" y1="0" x2="56" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4.4" />
            <ellipse cx="0" cy="14" rx="38" ry="5" fill="rgba(15,23,42,0.2)" />
            {/* Borosilicate glass cylinder */}
            <rect x="-32" y="-12.5" width="64" height="25" rx="4.5" fill={blown ? '#CBD5E1' : '#E0F2FE'} fillOpacity={blown ? 0.48 : 0.56} stroke="#475569" strokeWidth="1.25" />
            {/* Machined nickel end caps with crimping groove */}
            <rect x="-40" y="-14.5" width="15" height="29" rx="2.5" fill={`url(#metal-${safeId})`} stroke="#334155" strokeWidth="1.1" />
            <line x1="-29" y1="-14" x2="-29" y2="14" stroke="#334155" strokeWidth="0.9" opacity="0.6" />
            <rect x="25" y="-14.5" width="15" height="29" rx="2.5" fill={`url(#metal-${safeId})`} stroke="#334155" strokeWidth="1.1" />
            <line x1="29" y1="-14" x2="29" y2="14" stroke="#334155" strokeWidth="0.9" opacity="0.6" />
            {/* Internal copper/nichrome filament */}
            {blown ? (
              <g>
                {/* Vaporized metallic soot fog inside glass */}
                <ellipse cx="0" cy="0" rx="18" ry="11" fill="#18181B" opacity="0.62" />
                <ellipse cx="-2" cy="1" rx="9" ry="6" fill="#52525B" opacity="0.45" />
                {/* Broken melted filament stubs */}
                <path d="M -25 0 L -9 -4" stroke="#52525B" strokeWidth="2.4" strokeLinecap="round" />
                <circle cx="-8.5" cy="-4" r="1.8" fill="#18181B" />
                <path d="M 25 0 L 10 4" stroke="#52525B" strokeWidth="2.4" strokeLinecap="round" />
                <circle cx="9.5" cy="4" r="1.8" fill="#18181B" />
              </g>
            ) : melting ? (
              <g>
                <line x1="-25" y1="0" x2="25" y2="0" stroke="#FEF08A" strokeWidth="3.5" className="animate-ember" />
                <line x1="-25" y1="0" x2="25" y2="0" stroke="#EA580C" strokeWidth="6" opacity="0.55" className="animate-ember" />
              </g>
            ) : (
              <line x1="-25" y1="0" x2="25" y2="0" stroke="#D97706" strokeWidth="2.3" />
            )}
            {/* Dual glass specular highlights */}
            <rect x="-23" y="-9.5" width="46" height="3.2" rx="1.6" fill="#FFFFFF" opacity="0.78" />
            <rect x="-20" y="7" width="40" height="2" rx="1" fill="#FFFFFF" opacity="0.35" />
            <text x="0" y="28" textAnchor="middle" fill={blown ? '#DC2626' : '#1E293B'} className={blown ? '' : 'dark:fill-slate-100'} fontSize="9.8" fontWeight="800" fontFamily="IBM Plex Mono">
              {blown ? 'BLOWN!' : `FUSE ${comp.valueLabel}`}
            </text>
          </g>
        );
      }

      case 'regulator':
        return (
          <g>
            {/* Grounded shadow */}
            <rect x="-35" y="-43" width="72" height="72" rx="5" fill="rgba(15,23,42,0.22)" transform="translate(2,5)" />
            {/* Brushed finned aluminum heatsink */}
            <rect x="-35" y="-45" width="70" height="33" rx="3.5" fill={`url(#metal-${safeId})`} stroke="#334155" strokeWidth="1.15" />
            {[-27, -17, -7, 3, 13, 23].map((x) => (
              <line key={x} x1={x} y1="-45" x2={x} y2="-13" stroke="#1E293B" strokeWidth="1.35" opacity="0.52" />
            ))}
            {/* Machined mounting hole */}
            <circle cx="0" cy="-32" r="6.2" fill="#475569" stroke="#0F172A" strokeWidth="1.1" />
            <circle cx="0" cy="-32" r="4.2" fill="#1E293B" />
            {/* Tinned TO-220 legs */}
            <line x1="-26" y1="22" x2="-26" y2="46" stroke={`url(#metal-${safeId})`} strokeWidth="4.2" strokeLinecap="round" />
            <line x1="0" y1="22" x2="0" y2="46" stroke={`url(#metal-${safeId})`} strokeWidth="4.2" strokeLinecap="round" />
            <line x1="26" y1="22" x2="26" y2="46" stroke={`url(#metal-${safeId})`} strokeWidth="4.2" strokeLinecap="round" />
            {/* Matte ABS epoxy package */}
            <rect
              x="-35.5"
              y="-14"
              width="71"
              height="38"
              rx="4"
              fill={isCharred ? `url(#charredBody-${safeId})` : `url(#absDark-${safeId})`}
              stroke="#09090B"
              strokeWidth="1.4"
            />
            <rect x="-32" y="-11.5" width="64" height="4" rx="2" fill="#FFFFFF" opacity="0.1" />
            {/* Crisp laser-etched typography */}
            <text x="0" y="3" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="800" fontFamily="IBM Plex Mono">
              {comp.code.replace(/^L/, '').replace(/CV$/, '')}
            </text>
            <text x="0" y="17" textAnchor="middle" fill="#CBD5E1" fontSize="8.5" fontWeight="700" fontFamily="IBM Plex Mono">
              {comp.vOut ? `${Number(comp.vOut).toFixed(1)}V` : comp.valueLabel}
            </text>
            {/* Pin labels */}
            <text x="-26" y="37" textAnchor="end" dx="-5" fill="#DC2626" fontSize="7.5" fontWeight="800" fontFamily="IBM Plex Mono">IN</text>
            <text x="0" y="37" textAnchor="start" dx="4" fill="#64748B" fontSize="7.5" fontWeight="800" fontFamily="IBM Plex Mono">G</text>
            <text x="26" y="37" textAnchor="start" dx="5" fill="#0284C7" fontSize="7.5" fontWeight="800" fontFamily="IBM Plex Mono">OUT</text>
          </g>
        );

      case 'bridge':
        return (
          <g>
            <rect x="-42" y="-42" width="84" height="84" rx="8" fill="rgba(15,23,42,0.28)" transform="translate(2,5)" />
            <rect x="-42" y="-42" width="84" height="84" rx="8" fill={`url(#absDark-${safeId})`} stroke="#09090B" strokeWidth="1.5" />
            <rect x="-36" y="-36" width="72" height="72" rx="5" fill="#243041" stroke="#475569" strokeWidth="1" />
            <circle cx="0" cy="2" r="9.5" fill={`url(#metal-${safeId})`} stroke="#0F172A" strokeWidth="1.1" />
            <circle cx="0" cy="2" r="4.8" fill="#0F172A" />
            <rect x="-52" y="-23" width="12" height="6" rx="1.5" fill={`url(#metal-${safeId})`} />
            <rect x="-52" y="17" width="12" height="6" rx="1.5" fill={`url(#metal-${safeId})`} />
            <rect x="40" y="-23" width="12" height="6" rx="1.5" fill={`url(#metal-${safeId})`} />
            <rect x="40" y="17" width="12" height="6" rx="1.5" fill={`url(#metal-${safeId})`} />
            <text x="-30" y="-17" fill="#FBBF24" fontSize="11" fontWeight="900">~</text>
            <text x="-30" y="23" fill="#FBBF24" fontSize="11" fontWeight="900">~</text>
            <text x="30" y="-16" textAnchor="end" fill="#F87171" fontSize="12" fontWeight="900">+</text>
            <text x="30" y="23" textAnchor="end" fill="#93C5FD" fontSize="13" fontWeight="900">−</text>
            <text x="0" y="-21" textAnchor="middle" fill="#FFFFFF" fontSize="8.5" fontWeight="800" fontFamily="IBM Plex Mono">
              {comp.code}
            </text>
            <text x="0" y="27" textAnchor="middle" fill="#CBD5E1" fontSize="7.4" fontWeight="700" fontFamily="IBM Plex Mono">
              BRIDGE
            </text>
          </g>
        );

      case 'transformer':
        return (
          <g>
            <rect x="-46" y="-42" width="92" height="86" rx="5" fill="rgba(15,23,42,0.28)" transform="translate(2,5)" />
            {/* Laminated silicon-steel E-I core */}
            <rect x="-46" y="-42" width="92" height="84" rx="5" fill={`url(#metal-${safeId})`} stroke="#334155" strokeWidth="1.5" />
            {/* Primary & secondary enameled copper coils */}
            <rect x="-38" y="-32" width="28" height="64" rx="4" fill={`url(#copperGrad-${safeId})`} stroke="#78350F" strokeWidth="1" />
            <rect x="10" y="-32" width="28" height="64" rx="4" fill={`url(#copperGrad-${safeId})`} stroke="#78350F" strokeWidth="1" />
            {[-22, -12, -2, 8, 18, 28].map((y) => (
              <g key={y}>
                <line x1="-38" y1={y} x2="-10" y2={y} stroke="#451A03" strokeWidth="1.1" opacity="0.45" />
                <line x1="10" y1={y} x2="38" y2={y} stroke="#451A03" strokeWidth="1.1" opacity="0.45" />
              </g>
            ))}
            <rect x="-6" y="-36" width="12" height="72" fill="#475569" stroke="#1E293B" strokeWidth="0.8" />
            <line x1="-60" y1="-22" x2="-46" y2="-22" stroke={`url(#metal-${safeId})`} strokeWidth="4.2" />
            <line x1="-60" y1="22" x2="-46" y2="22" stroke={`url(#metal-${safeId})`} strokeWidth="4.2" />
            <line x1="46" y1="-22" x2="60" y2="-22" stroke={`url(#metal-${safeId})`} strokeWidth="4.2" />
            <line x1="46" y1="22" x2="60" y2="22" stroke={`url(#metal-${safeId})`} strokeWidth="4.2" />
            <rect x="-30" y="-11" width="60" height="22" rx="4" fill="#0F172A" opacity="0.9" />
            <text x="0" y="3" textAnchor="middle" fill="#FEF3C7" fontSize="8.8" fontWeight="800" fontFamily="IBM Plex Mono">
              {comp.valueLabel}
            </text>
            <text x="0" y="53" textAnchor="middle" fill="#334155" className="dark:fill-slate-200" fontSize="9" fontWeight="800" fontFamily="IBM Plex Mono">
              {comp.code}
            </text>
          </g>
        );

      case 'switch': {
        const closed = comp.switchClosed !== false;
        return (
          <g>
            <line x1="-50" y1="4" x2="-24" y2="4" stroke={`url(#metal-${safeId})`} strokeWidth="4.4" strokeLinecap="round" />
            <line x1="24" y1="4" x2="50" y2="4" stroke={`url(#metal-${safeId})`} strokeWidth="4.4" strokeLinecap="round" />
            <rect x="-33" y="-13" width="66" height="36" rx="7" fill="rgba(15,23,42,0.24)" transform="translate(1,4)" />
            <rect x="-33" y="-15" width="66" height="36" rx="7" fill={`url(#absDark-${safeId})`} stroke="#0F172A" strokeWidth="1.3" />
            <rect x="-28" y="-10" width="56" height="26" rx="5" fill="#273244" stroke="#475569" strokeWidth="0.9" />
            <circle cx="-18" cy="4" r="6" fill={`url(#brass-${safeId})`} stroke="#78350F" strokeWidth="1" />
            <circle cx="18" cy="4" r="6" fill={`url(#brass-${safeId})`} stroke="#78350F" strokeWidth="1" />
            <line
              x1="-18"
              y1="4"
              x2={closed ? 18 : 13}
              y2={closed ? 4 : -17}
              stroke={closed ? '#22C55E' : '#F87171'}
              strokeWidth="5"
              strokeLinecap="round"
            />
            <circle cx={closed ? 18 : 13} cy={closed ? 4 : -17} r="3.5" fill="#FFFFFF" opacity="0.88" />
            <text x="0" y="-21" textAnchor="middle" fill="#1E293B" className="dark:fill-slate-200" fontSize="8.5" fontWeight="800" fontFamily="IBM Plex Mono">
              SW SPST
            </text>
            <text x="0" y="34" textAnchor="middle" fill={closed ? '#15803D' : '#B91C1C'} fontSize="9" fontWeight="800">
              {closed ? 'مغلق ON' : 'مفتوح OFF'}
            </text>
          </g>
        );
      }

      case 'potentiometer': {
        const ratio = comp.potRatio ?? 0.5;
        const angleDeg = -135 + ratio * 270;
        return (
          <g>
            <line x1="-26" y1="16" x2="-26" y2="36" stroke={`url(#metal-${safeId})`} strokeWidth="4" strokeLinecap="round" />
            <line x1="0" y1="16" x2="0" y2="36" stroke={`url(#metal-${safeId})`} strokeWidth="4" strokeLinecap="round" />
            <line x1="26" y1="16" x2="26" y2="36" stroke={`url(#metal-${safeId})`} strokeWidth="4" strokeLinecap="round" />
            <rect x="-35" y="-25" width="70" height="44" rx="8" fill="rgba(15,23,42,0.24)" transform="translate(1,4)" />
            <rect x="-35" y="-26" width="70" height="44" rx="8" fill="#1D4ED8" stroke="#1E3A8A" strokeWidth="1.4" />
            <rect x="-30" y="-22" width="60" height="5" rx="2.5" fill="#FFFFFF" opacity="0.22" />
            <circle cx="0" cy="-4" r="17.5" fill={`url(#metal-${safeId})`} stroke="#334155" strokeWidth="1.3" />
            <circle cx="0" cy="-4" r="12.5" fill="none" stroke="#475569" strokeWidth="0.9" strokeDasharray="3 2" />
            <g transform={`rotate(${angleDeg} 0 -4)`}>
              <line x1="0" y1="-4" x2="0" y2="-17" stroke="#0F172A" strokeWidth="3.6" strokeLinecap="round" />
              <circle cx="0" cy="-14" r="1.8" fill="#F97316" />
            </g>
            <text x="0" y="-31" textAnchor="middle" fill="#1E293B" className="dark:fill-slate-100" fontSize="9.5" fontWeight="800" fontFamily="IBM Plex Mono">
              POT {comp.valueLabel}
            </text>
          </g>
        );
      }

      case 'bjt':
      case 'mosfet':
        return (
          <g>
            <line x1="-24" y1="16" x2="-24" y2="40" stroke={`url(#metal-${safeId})`} strokeWidth="3.8" strokeLinecap="round" />
            <line x1="0" y1="16" x2="0" y2="40" stroke={`url(#metal-${safeId})`} strokeWidth="3.8" strokeLinecap="round" />
            <line x1="24" y1="16" x2="24" y2="40" stroke={`url(#metal-${safeId})`} strokeWidth="3.8" strokeLinecap="round" />
            {comp.category === 'mosfet' ? (
              <>
                <rect x="-31" y="-40" width="62" height="24" rx="2.5" fill={`url(#metal-${safeId})`} stroke="#334155" strokeWidth="1.2" />
                <circle cx="0" cy="-28" r="6" fill="#334155" stroke="#0F172A" strokeWidth="1" />
              </>
            ) : (
              <path d="M -29 -14 Q 0 -30 29 -14" fill="#27272A" stroke="#09090B" strokeWidth="1.2" />
            )}
            <rect
              x="-33"
              y="-17"
              width="66"
              height="36"
              rx={comp.category === 'bjt' ? 12 : 4}
              fill={isCharred ? `url(#charredBody-${safeId})` : `url(#absDark-${safeId})`}
              stroke="#09090B"
              strokeWidth="1.4"
            />
            <rect x="-27" y="-14" width="54" height="4" rx="2" fill="#FFFFFF" opacity="0.12" />
            <text x="0" y="0" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="800" fontFamily="IBM Plex Mono">
              {comp.code}
            </text>
            <text x="0" y="12" textAnchor="middle" fill="#94A3B8" fontSize="7.2" fontWeight="700" fontFamily="IBM Plex Mono">
              {comp.category === 'bjt' ? 'BJT NPN' : 'MOSFET'}
            </text>
            <text x="-24" y="34" textAnchor="end" dx="-5" fill="#64748B" fontSize="8" fontWeight="800">
              {comp.category === 'bjt' ? 'B' : 'G'}
            </text>
            <text x="0" y="34" textAnchor="start" dx="4" fill="#64748B" fontSize="8" fontWeight="800">
              {comp.category === 'bjt' ? 'C' : 'D'}
            </text>
            <text x="24" y="34" textAnchor="start" dx="5" fill="#64748B" fontSize="8" fontWeight="800">
              {comp.category === 'bjt' ? 'E' : 'S'}
            </text>
          </g>
        );

      case 'inductor':
        return (
          <g>
            <line x1="-56" y1="0" x2="-30" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4.4" strokeLinecap="round" />
            <line x1="30" y1="0" x2="56" y2="0" stroke={`url(#metal-${safeId})`} strokeWidth="4.4" strokeLinecap="round" />
            <rect x="-34" y="-12" width="68" height="28" rx="5" fill="rgba(15,23,42,0.24)" transform="translate(0,4)" />
            <rect x="-34" y="-14" width="8" height="28" rx="2" fill="#1E293B" stroke="#0F172A" strokeWidth="1" />
            <rect x="26" y="-14" width="8" height="28" rx="2" fill="#1E293B" stroke="#0F172A" strokeWidth="1" />
            <rect x="-26" y="-11" width="52" height="22" fill="#334155" />
            <path d="M -25 8 Q -18 -19 -11 8 Q -4 -19 3 8 Q 10 -19 17 8 Q 22 -14 26 6" fill="none" stroke={`url(#copperGrad-${safeId})`} strokeWidth="5.4" strokeLinecap="round" />
            <path d="M -24 2 Q -18 -13 -12 2 Q -5 -13 2 2 Q 9 -13 16 2" fill="none" stroke="#FDE68A" strokeOpacity="0.52" strokeWidth="1.5" strokeLinecap="round" />
            <text x="0" y="29" textAnchor="middle" fill="#1E293B" className="dark:fill-slate-100" fontSize="10" fontWeight="800" fontFamily="IBM Plex Mono">
              L {comp.valueLabel}
            </text>
          </g>
        );

      case 'ground':
        return (
          <g>
            <circle cx="0" cy="-24" r="6.2" fill={`url(#brass-${safeId})`} stroke="#78350F" strokeWidth="1" />
            <circle cx="0" cy="-24" r="2.3" fill="#0F172A" />
            <line x1="0" y1="-18" x2="0" y2="3" stroke="#16A34A" strokeWidth="4.2" strokeLinecap="round" />
            <line x1="-24" y1="3" x2="24" y2="3" stroke="#15803D" strokeWidth="4.6" strokeLinecap="round" />
            <line x1="-15" y1="11" x2="15" y2="11" stroke="#16A34A" strokeWidth="4" strokeLinecap="round" />
            <line x1="-7" y1="19" x2="7" y2="19" stroke="#22C55E" strokeWidth="3.4" strokeLinecap="round" />
            <text x="0" y="34" textAnchor="middle" fill="#15803D" className="dark:fill-emerald-300" fontSize="9.5" fontWeight="800" fontFamily="IBM Plex Mono">
              {comp.code}
            </text>
          </g>
        );

      default: {
        const ext = renderExtendedPartSVG({ comp, telemetry, running, safeId, isCharred });
        if (ext) return ext;
        const mega = renderMegaPartSVG({ comp, telemetry, running, safeId, isCharred });
        if (mega) return mega;
        const bench = renderBenchPartSVG({ comp, telemetry, running, safeId, isCharred });
        if (bench) return bench;
        return comp.category === 'relay' ? (
          <g>
            <rect x="-46" y="-31" width="94" height="64" rx="6" fill="rgba(15,23,42,0.24)" transform="translate(2,5)" />
            <rect x="-46" y="-32" width="92" height="64" rx="6" fill="#0369A1" stroke="#0C4A6E" strokeWidth="1.5" />
            <rect x="-40" y="-27" width="80" height="5" rx="2.5" fill="#FFFFFF" opacity="0.24" />
            <circle cx="-54" cy="-20" r="3.6" fill={`url(#metal-${safeId})`} />
            <circle cx="-54" cy="20" r="3.6" fill={`url(#metal-${safeId})`} />
            <circle cx="54" cy="-20" r="3.6" fill={`url(#metal-${safeId})`} />
            <circle cx="54" cy="20" r="3.6" fill={`url(#metal-${safeId})`} />
            <text x="0" y="-3" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800" fontFamily="IBM Plex Mono">
              {comp.code}
            </text>
            <text x="0" y="13" textAnchor="middle" fill="#BAE6FD" fontSize="8.5" fontWeight="700" fontFamily="IBM Plex Mono">
              COIL {comp.valueLabel}
            </text>
          </g>
        ) : (
          <g>
            {[-28, -14, 0, 14, 28].map((x) => (
              <g key={x}>
                <rect x={x - 3.2} y="-40" width="6.4" height="10" rx="1.2" fill={`url(#metal-${safeId})`} stroke="#475569" strokeWidth="0.6" />
                <rect x={x - 3.2} y="30" width="6.4" height="10" rx="1.2" fill={`url(#metal-${safeId})`} stroke="#475569" strokeWidth="0.6" />
              </g>
            ))}
            <rect x="-46" y="-31" width="94" height="64" rx="5" fill="rgba(15,23,42,0.28)" transform="translate(2,5)" />
            <rect
              x="-46"
              y="-32"
              width="92"
              height="64"
              rx="5"
              fill={isCharred ? `url(#charredBody-${safeId})` : `url(#absDark-${safeId})`}
              stroke="#09090B"
              strokeWidth="1.5"
            />
            <rect x="-42" y="-28" width="84" height="4" rx="2" fill="#FFFFFF" opacity="0.12" />
            <path d="M -46 -8 A 8 8 0 0 1 -46 8" fill="#334155" />
            <circle cx="-34" cy="-20" r="3" fill="#64748B" stroke="#0F172A" strokeWidth="0.8" />
            <text x="0" y="-2" textAnchor="middle" fill="#F8FAFC" fontSize="11.5" fontWeight="800" fontFamily="IBM Plex Mono">
              {comp.code}
            </text>
            <text x="0" y="13" textAnchor="middle" fill="#CBD5E1" fontSize="8.5" fontWeight="700" fontFamily="IBM Plex Mono">
              {comp.valueLabel}
            </text>
          </g>
        );
      }
    }
  };

  return (
    <g>
      <defs>
        <linearGradient id={`metal-${safeId}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#E2E8F0" />
          <stop offset="28%" stopColor="#F8FAFC" />
          <stop offset="55%" stopColor="#94A3B8" />
          <stop offset="85%" stopColor="#64748B" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
        <linearGradient id={`brass-${safeId}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="45%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
        <linearGradient id={`copperGrad-${safeId}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#7C2D12" />
          <stop offset="30%" stopColor="#F97316" />
          <stop offset="52%" stopColor="#EA580C" />
          <stop offset="100%" stopColor="#7C2D12" />
        </linearGradient>
        <linearGradient id={`batBody-${safeId}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#09090B" />
          <stop offset="32%" stopColor="#3F3F46" />
          <stop offset="68%" stopColor="#18181B" />
          <stop offset="100%" stopColor="#09090B" />
        </linearGradient>
        <linearGradient id={`absDark-${safeId}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="18%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        <linearGradient id={`resBody-${safeId}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FBE6C2" />
          <stop offset="48%" stopColor="#E1BC88" />
          <stop offset="100%" stopColor="#A97D49" />
        </linearGradient>
        <linearGradient id={`hotBody-${safeId}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FED7AA" />
          <stop offset="50%" stopColor="#F97316" />
          <stop offset="100%" stopColor="#991B1B" />
        </linearGradient>
        <linearGradient id={`charredBody-${safeId}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#3F3F46" />
          <stop offset="45%" stopColor="#18181B" />
          <stop offset="100%" stopColor="#09090B" />
        </linearGradient>
        <linearGradient id={`capBody-${safeId}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#082F49" />
          <stop offset="30%" stopColor="#0284C7" />
          <stop offset="60%" stopColor="#0369A1" />
          <stop offset="100%" stopColor="#082F49" />
        </linearGradient>
        <linearGradient id={`ceramic-${safeId}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FED7AA" />
          <stop offset="45%" stopColor="#F97316" />
          <stop offset="100%" stopColor="#9A3412" />
        </linearGradient>
        <linearGradient id={`zenerGlass-${safeId}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FB923C" />
          <stop offset="50%" stopColor="#C2410C" />
          <stop offset="100%" stopColor="#7C2D12" />
        </linearGradient>
        <radialGradient id={`thermalGlow-${safeId}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={isFault ? '#EF4444' : '#F97316'} stopOpacity="0.82" />
          <stop offset="48%" stopColor={isFault ? '#EA580C' : '#F59E0B'} stopOpacity="0.38" />
          <stop offset="100%" stopColor="#F97316" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`leakGrad-${safeId}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#451A03" stopOpacity="0.9" />
          <stop offset="58%" stopColor="#92400E" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#B45309" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Thermal radial aura behind overheating components */}
      {renderThermalAura(comp.category === 'regulator' ? 50 : 42)}

      {renderBody()}

      {/* Layered realistic smoke particles on overheating/burn/explosion */}
      {(isFault || damaged?.burned || damaged?.exploded) &&
        renderSmokeParticles(
          comp.category === 'capacitor' ? -28 : comp.category === 'regulator' ? -26 : -14,
          Boolean(damaged?.exploded || isFault)
        )}

      {/* High-energy electrical sparks on critical fault / short / explosion */}
      {(isFault || damaged?.exploded) &&
        renderSparkBurst(
          0,
          comp.category === 'capacitor' ? -28 : -8,
          damaged?.exploded ? 1.15 : 0.92
        )}
    </g>
  );
}

/**
 * Reusable scaled SVG preview thumbnail of any component or catalog entry.
 */
export function PartThumbnail({
  entry,
  sizeClass = 'w-16 h-14',
}: {
  entry: Pick<
    CatalogEntry,
    | 'id'
    | 'code'
    | 'nameAr'
    | 'category'
    | 'value'
    | 'valueLabel'
    | 'unit'
    | 'voltageRating'
    | 'forwardVoltage'
    | 'zenerVoltage'
    | 'vOut'
    | 'isElectrolytic'
    | 'colorVariant'
    | 'packageType'
    | 'variant'
    | 'sensorLevel'
    | 'rgbColor'
    | 'digitValue'
    | 'displayText'
    | 'meterMode'
    | 'irradiancePct'
    | 'deltaT'
    | 'switchPos'
    | 'pinCount'
    | 'waveform'
    | 'switchClosed'
    | 'potRatio'
  >;
  sizeClass?: string;
}) {
  const mockComp: BoardComponent = {
    uid: `thumb-${entry.id}`,
    catalogId: entry.id,
    code: entry.code,
    nameAr: entry.nameAr,
    category: entry.category,
    x: 0,
    y: 0,
    rotation: 0,
    value: entry.value,
    valueLabel: entry.valueLabel,
    unit: entry.unit,
    voltageRating: entry.voltageRating,
    forwardVoltage: entry.forwardVoltage,
    zenerVoltage: entry.zenerVoltage,
    vOut: entry.vOut,
    isElectrolytic: entry.isElectrolytic,
    colorVariant: entry.colorVariant,
    packageType: entry.packageType as MountPackage,
    variant: entry.variant,
    sensorLevel: entry.sensorLevel,
    rgbColor: entry.rgbColor,
    digitValue: entry.digitValue,
    displayText: entry.displayText,
    meterMode: entry.meterMode,
    irradiancePct: entry.irradiancePct,
    deltaT: entry.deltaT,
    switchPos: entry.switchPos,
    pinCount: entry.pinCount,
    waveform: entry.waveform,
    switchClosed: entry.switchClosed ?? true,
    potRatio: entry.potRatio ?? 0.5,
  };

  const viewBoxByCat: Partial<Record<ComponentCategory, string>> = {
    resistor: '-64 -26 128 62',
    diode: '-64 -26 128 54',
    zener: '-64 -26 128 60',
    fuse: '-64 -26 128 62',
    inductor: '-64 -26 128 62',
    switch: '-58 -32 116 74',
    ground: '-38 -32 76 72',
    source: '-48 -56 96 114',
    ac_mains: '-48 -46 96 96',
    capacitor: '-40 -40 80 86',
    led: '-40 -40 80 84',
    regulator: '-48 -50 96 102',
    bridge: '-58 -48 116 96',
    transformer: '-66 -48 132 108',
    bjt: '-46 -26 92 74',
    mosfet: '-46 -44 92 92',
    potentiometer: '-48 -44 96 86',
    dc_motor: '-60 -42 120 96',
    water_pump: '-60 -48 120 100',
    dc_fan: '-60 -42 120 98',
    servo: '-58 -42 116 94',
    stepper: '-60 -44 120 100',
    solenoid: '-60 -44 120 76',
    peltier: '-60 -40 120 94',
    tp4056: '-66 -38 132 76',
    bms: '-60 -36 120 72',
    buck_boost: '-60 -38 120 76',
    supercap: '-44 -40 88 90',
    toroid: '-60 -36 120 84',
    ssr: '-54 -38 108 76',
    thermal_timer: '-56 -36 112 72',
    led_matrix: '-50 -48 100 104',
    led_bar: '-62 -28 124 84',
    oled_display: '-56 -44 112 100',
    tft_display: '-56 -44 112 100',
    keypad_4x4: '-48 -46 96 100',
    joystick: '-46 -42 92 96',
    rotary_encoder: '-44 -38 88 90',
    ir_receiver: '-40 -30 80 84',
    laser_diode: '-58 -36 116 68',
    h_bridge: '-60 -44 120 88',
    stepper_driver: '-54 -38 108 76',
    cc_source: '-54 -36 108 72',
    optotriac: '-48 -32 96 64',
    emi_filter: '-60 -24 120 48',
    crystal: '-60 -24 120 48',
    resonator: '-60 -24 120 48',
    lcd_16x2: '-70 -44 140 88',
    eink_display: '-68 -42 136 84',
    oscilloscope: '-68 -44 136 88',
    logic_analyzer: '-68 -44 136 88',
    seven_seg: '-42 -50 84 100',
    speaker: '-58 -42 116 96',
    bldc_motor: '-48 -42 96 96',
    voltmeter: '-58 -44 116 88',
    ammeter: '-58 -44 116 88',
    ohmmeter: '-58 -44 116 88',
    multimeter: '-58 -44 116 88',
    li_ion_cell: '-60 -28 120 56',
    solar_cell: '-60 -38 120 88',
    teg_gen: '-60 -36 120 72',
    pulse_gen: '-60 -36 120 72',
    usb_c: '-60 -30 120 60',
    pe_earth: '-36 -34 72 78',
    jumper_wire: '-60 -26 120 48',
    breadboard_full: '-118 -64 236 128',
    breadboard_half: '-96 -60 192 120',
    breadboard_mini: '-70 -50 140 100',
    perfboard: '-86 -60 172 120',
    pcb_board: '-86 -60 172 120',
    ic_socket: '-64 -40 128 80',
    relay_socket: '-64 -44 128 88',
    fuse_holder: '-64 -28 128 66',
    battery_holder: '-64 -38 128 76',
    jumper_bundle: '-64 -28 128 62',
    alligator_clip: '-64 -28 128 64',
    usb_cable: '-64 -26 128 62',
    pin_header: '-64 -28 128 68',
    pe_cable: '-32 -32 64 72',
    heatsink: '-58 -42 116 84',
    thermal_pad: '-56 -36 112 72',
    enclosure_box: '-62 -44 124 88',
    mb102_psu: '-64 -42 128 84',
    func_gen: '-64 -44 128 88',
    soldering_kit: '-60 -40 120 80',
    incandescent_bulb: '-46 -46 92 102',
    lamp_220v: '-46 -46 92 102',
    led_strip: '-84 -24 168 48',
    heater_load: '-64 -28 128 68',
    electric_bell: '-64 -42 128 84',
  };

  const vb = viewBoxByCat[entry.category] ?? '-54 -46 108 92';

  return (
    <svg viewBox={vb} className={`${sizeClass} overflow-visible shrink-0`} aria-hidden="true">
      <RealisticPartSVG comp={mockComp} running={false} />
    </svg>
  );
}
