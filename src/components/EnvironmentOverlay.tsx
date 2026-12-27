import type { BoardComponent, SimulationSnapshot } from '../types';
import type { EnvironmentState } from '../engine/environment';

interface Props {
  components: BoardComponent[];
  snapshot: SimulationSnapshot;
  env: EnvironmentState;
  running: boolean;
}

/**
 * Animated SVG overlay rendered inside CanvasWorkspace's world transform
 * so water tanks/pipes, solar rays, smoke clouds, airflow streaks, motion targets,
 * weights, magnets, and ECG heartbeat badges visibly interact with components.
 */
export function EnvironmentOverlay({ components, snapshot, env, running }: Props) {
  const waterParts = components.filter((c) =>
    ['water_pump', 'water_level', 'water_flow', 'soil_moisture'].includes(c.category)
  );
  const lightParts = components.filter((c) =>
    ['solar_cell', 'ldr', 'color_sensor', 'ir_receiver', 'laser_diode'].includes(c.category)
  );
  const gasParts = components.filter((c) =>
    ['gas_sensor', 'smoke_sensor', 'dust_sensor', 'flame_sensor'].includes(c.category)
  );
  const thermalParts = components.filter((c) =>
    ['dc_fan', 'peltier', 'teg_gen', 'heater_load', 'ntc', 'ptc', 'sensor', 'ds18b20'].includes(c.category)
  );
  const motionParts = components.filter((c) =>
    ['ultrasonic', 'pir_sensor', 'load_cell', 'mpu6050', 'tilt_sensor', 'hall_sensor', 'reed_switch'].includes(c.category)
  );
  const bioParts = components.filter((c) =>
    ['pulse_sensor', 'emg_ecg_sensor'].includes(c.category)
  );
  const soundParts = components.filter((c) =>
    ['electret_mic', 'speaker', 'buzzer_active', 'buzzer_passive', 'piezo_vib'].includes(c.category)
  );

  // Anchor tank cleanly to the left of the first water component
  const waterAnchor = waterParts[0];
  const tankX = waterAnchor ? waterAnchor.x - 175 : 40;
  const tankY = waterAnchor ? waterAnchor.y : 220;
  const waterLow = env.water.levelPct <= 2;
  const pumping = running && waterParts.some((c) => (snapshot.telemetry[c.uid]?.flowLpm ?? 0) > 0);

  return (
    <g className="pointer-events-none">
      {/* === 1. WATER TANKS & PIPES === */}
      {env.water.enabled && waterAnchor && (
        <g>
          {/* Lower supply tank */}
          <g transform={`translate(${tankX}, ${tankY})`}>
            <rect x="-36" y="-44" width="72" height="88" rx="8" fill="#0F172A" opacity="0.12" transform="translate(2,4)" />
            <rect
              x="-36"
              y="-44"
              width="72"
              height="88"
              rx="8"
              fill="#E0F2FE"
              fillOpacity="0.45"
              stroke={waterLow ? '#DC2626' : '#0284C7'}
              strokeWidth="2.2"
            />
            <rect
              x="-33"
              y={41 - Math.max(0, (env.water.levelPct / 100) * 80)}
              width="66"
              height={Math.max(0, (env.water.levelPct / 100) * 80)}
              rx="5"
              fill={waterLow ? '#EF4444' : '#0EA5E9'}
              opacity="0.72"
            />
            <text x="0" y="-51" textAnchor="middle" fill="#0369A1" fontSize="9.5" fontWeight="800">
              خزان {Math.round(env.water.levelPct)}%
            </text>
            {waterLow && (
              <text x="0" y="4" textAnchor="middle" fill="#B91C1C" fontSize="10" fontWeight="900">
                جاف!
              </text>
            )}
          </g>
          {/* Upper receiving tank */}
          <g transform={`translate(${tankX}, ${tankY - 122})`}>
            <rect
              x="-32"
              y="-34"
              width="64"
              height="68"
              rx="8"
              fill="#E0F2FE"
              fillOpacity="0.4"
              stroke="#0369A1"
              strokeWidth="2"
            />
            <rect
              x="-29"
              y={31 - Math.max(0, (env.water.upperLevelPct / 100) * 60)}
              width="58"
              height={Math.max(0, (env.water.upperLevelPct / 100) * 60)}
              rx="5"
              fill="#0284C7"
              opacity="0.72"
            />
            <text x="0" y="-40" textAnchor="middle" fill="#0369A1" fontSize="8.8" fontWeight="800">
              علوي {Math.round(env.water.upperLevelPct)}%
            </text>
          </g>
          {/* Animated supply pipes connecting tank to every water component */}
          {env.water.pipeConnected &&
            waterParts.map((wp) => {
              const d = `M ${tankX + 36} ${tankY + 12} C ${tankX + 86} ${tankY + 12}, ${wp.x - 90} ${wp.y}, ${wp.x - 52} ${wp.y}`;
              return (
                <g key={`pipe-${wp.uid}`}>
                  <path d={d} fill="none" stroke="#0C4A6E" strokeWidth="9" strokeLinecap="round" opacity="0.35" />
                  <path d={d} fill="none" stroke={waterLow ? '#F87171' : '#38BDF8'} strokeWidth="5.5" strokeLinecap="round" />
                  {pumping && (
                    <path
                      d={d}
                      fill="none"
                      stroke="#E0F2FE"
                      strokeWidth="3"
                      strokeDasharray="7 11"
                      className="animate-current-flow-fast"
                    />
                  )}
                </g>
              );
            })}
        </g>
      )}

      {/* === 2. SUN / LIGHT RAYS & LASER/IR === */}
      {env.light.enabled &&
        lightParts.map((lp) => {
          const rad = ((env.light.angleDeg - 90) * Math.PI) / 180;
          const sx = lp.x + Math.cos(rad) * 110;
          const sy = lp.y + Math.sin(rad) * 110;
          const alpha = Math.max(0.18, Math.min(0.85, env.light.lux / 100000));
          return (
            <g key={`light-${lp.uid}`}>
              <line
                x1={sx}
                y1={sy}
                x2={lp.x}
                y2={lp.y}
                stroke={env.light.laserActive && lp.category === 'laser_diode' ? '#EF4444' : '#FACC15'}
                strokeWidth={lp.category === 'laser_diode' ? 3 : 16}
                strokeOpacity={alpha * 0.42}
                strokeLinecap="round"
              />
              <circle cx={sx} cy={sy} r="18" fill="#FACC15" opacity={alpha} stroke="#EA580C" strokeWidth="1.5" />
              <text x={sx} y={sy + 3} textAnchor="middle" fill="#451A03" fontSize="7.5" fontWeight="900">
                {Math.round(env.light.lux / 1000)}kLx
              </text>
            </g>
          );
        })}

      {/* === 3. GAS / SMOKE PLUMES === */}
      {env.gas.enabled &&
        (env.gas.smokeActive || env.gas.ppm >= 150) &&
        gasParts.map((gp) => (
          <g key={`gas-${gp.uid}`} transform={`translate(${gp.x}, ${gp.y - 40})`}>
            <circle cx="-18" cy="4" r="18" fill="#64748B" opacity="0.34" className="animate-smoke-1" />
            <circle cx="14" cy="-2" r="22" fill="#475569" opacity="0.32" className="animate-smoke-2" />
            <circle cx="0" cy="-12" r="16" fill="#334155" opacity="0.28" className="animate-smoke-3" />
          </g>
        ))}

      {/* === 4. THERMAL AMBIENT & AIRFLOW === */}
      {env.thermal.enabled &&
        thermalParts.map((tp) => {
          const isHot = env.thermal.ambientC >= 35;
          const isCold = env.thermal.ambientC <= 18;
          return (
            <g key={`th-${tp.uid}`} transform={`translate(${tp.x}, ${tp.y})`}>
              {(isHot || isCold) && (
                <circle
                  cx="0"
                  cy="0"
                  r="64"
                  fill={isHot ? '#F97316' : '#38BDF8'}
                  opacity="0.12"
                  className="animate-thermal"
                />
              )}
              {env.thermal.airflowCfm > 10 && (
                <path
                  d="M -78 -10 Q -62 -18, -46 -10 M -78 10 Q -62 2, -46 10"
                  stroke="#0284C7"
                  strokeWidth="2.2"
                  strokeDasharray="6 6"
                  fill="none"
                  opacity="0.7"
                />
              )}
            </g>
          );
        })}

      {/* === 5. SOUND WAVES === */}
      {env.sound.enabled &&
        soundParts.map((sp) => (
          <g key={`snd-${sp.uid}`} transform={`translate(${sp.x}, ${sp.y})`}>
            <path
              d="M -62 -22 Q -78 0, -62 22 M 62 -22 Q 78 0, 62 22"
              stroke="#8B5CF6"
              strokeWidth="2.5"
              fill="none"
              opacity={Math.max(0.25, env.sound.dbLevel / 120)}
            />
          </g>
        ))}

      {/* === 6. MOTION / WEIGHT / MAGNET CALLOUTS === */}
      {env.motion.enabled &&
        motionParts.map((mp) => {
          if (mp.category === 'load_cell') {
            return (
              <g key={`mot-${mp.uid}`} transform={`translate(${mp.x}, ${mp.y - 68})`}>
                <rect x="-24" y="-12" width="48" height="22" rx="4" fill="#334155" stroke="#0F172A" strokeWidth="1.2" />
                <text x="0" y="3" textAnchor="middle" fill="#FDE047" fontSize="8.5" fontWeight="900" fontFamily="IBM Plex Mono">
                  {env.motion.weightG >= 1000 ? `${(env.motion.weightG / 1000).toFixed(1)}kg` : `${env.motion.weightG}g`}
                </text>
              </g>
            );
          }
          if (mp.category === 'hall_sensor' || mp.category === 'reed_switch') {
            return (
              <g key={`mot-${mp.uid}`} transform={`translate(${mp.x}, ${mp.y - 64})`}>
                <rect x="-26" y="-10" width="26" height="18" rx="3" fill={env.motion.magnetPole === 'N' ? '#DC2626' : '#2563EB'} />
                <rect x="0" y="-10" width="26" height="18" rx="3" fill={env.motion.magnetPole === 'N' ? '#2563EB' : '#DC2626'} />
                <text x="-13" y="2.5" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="900">
                  {env.motion.magnetPole === 'N' ? 'N' : 'S'}
                </text>
                <text x="13" y="2.5" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="900">
                  {env.motion.magnetPole === 'N' ? 'S' : 'N'}
                </text>
              </g>
            );
          }
          if (mp.category === 'ultrasonic' || mp.category === 'pir_sensor') {
            return (
              <g key={`mot-${mp.uid}`} transform={`translate(${mp.x + 86}, ${mp.y})`}>
                <rect x="-12" y="-22" width="24" height="44" rx="5" fill="#F59E0B" stroke="#78350F" strokeWidth="1.2" />
                <text x="0" y="34" textAnchor="middle" fill="#92400E" fontSize="8" fontWeight="800">
                  {env.motion.distanceCm}cm
                </text>
              </g>
            );
          }
          return null;
        })}

      {/* === 7. BIO PULSE / ECG RIBBON === */}
      {env.bio.enabled &&
        bioParts.map((bp) => (
          <g key={`bio-${bp.uid}`} transform={`translate(${bp.x}, ${bp.y - 64})`}>
            <rect x="-42" y="-14" width="84" height="24" rx="6" fill="#0F172A" stroke="#EF4444" strokeWidth="1.4" />
            <path d="M -36 -2 L -20 -2 L -15 -10 L -10 6 L -5 -2 L 4 -2" stroke="#F87171" strokeWidth="1.8" fill="none" />
            <text x="22" y="2" textAnchor="middle" fill="#FCA5A5" fontSize="8.5" fontWeight="900" fontFamily="IBM Plex Mono">
              {env.bio.bpm}BPM
            </text>
          </g>
        ))}
    </g>
  );
}
