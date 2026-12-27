import type { BoardComponent, ComponentCategory, FaultReport, SimulationSnapshot } from '../types';

export type MediaDomain =
  | 'water'
  | 'light'
  | 'sound'
  | 'thermal'
  | 'gas'
  | 'motion'
  | 'bio';

export interface EnvironmentState {
  water: {
    enabled: boolean;
    levelPct: number;      // Lower tank 0..100
    upperLevelPct: number; // Upper tank 0..100
    flowRateLpm: number;   // Manual flow rate / pipe capacity
    pipeConnected: boolean;
  };
  light: {
    enabled: boolean;
    lux: number;           // 0..100000
    angleDeg: number;      // -75..+75
    laserActive: boolean;
    irActive: boolean;
  };
  sound: {
    enabled: boolean;
    freqHz: number;        // 50..10000
    dbLevel: number;       // 20..120
    vibrationPct: number;  // 0..100
  };
  thermal: {
    enabled: boolean;
    ambientC: number;      // -10..120
    airflowCfm: number;    // 0..120
  };
  gas: {
    enabled: boolean;
    ppm: number;           // 0..2000
    dustUgM3: number;      // 0..500
    smokeActive: boolean;
  };
  motion: {
    enabled: boolean;
    distanceCm: number;    // 2..400
    weightG: number;       // 0..5000
    tiltX: number;         // -90..90
    tiltY: number;         // -90..90
    tiltZ: number;         // -90..90
    magnetGauss: number;   // 0..1000
    magnetPole: 'N' | 'S';
  };
  bio: {
    enabled: boolean;
    bpm: number;           // 40..190
    mode: 'rest' | 'exercise' | 'arrhythmia';
  };
}

export const DEFAULT_ENV_STATE: EnvironmentState = {
  water: {
    enabled: false,
    levelPct: 72,
    upperLevelPct: 24,
    flowRateLpm: 2.5,
    pipeConnected: false,
  },
  light: {
    enabled: false,
    lux: 75000,
    angleDeg: 0,
    laserActive: false,
    irActive: false,
  },
  sound: {
    enabled: false,
    freqHz: 1000,
    dbLevel: 65,
    vibrationPct: 20,
  },
  thermal: {
    enabled: false,
    ambientC: 25,
    airflowCfm: 15,
  },
  gas: {
    enabled: false,
    ppm: 40,
    dustUgM3: 25,
    smokeActive: false,
  },
  motion: {
    enabled: false,
    distanceCm: 45,
    weightG: 500,
    tiltX: 0,
    tiltY: 0,
    tiltZ: 0,
    magnetGauss: 420,
    magnetPole: 'N',
  },
  bio: {
    enabled: false,
    bpm: 72,
    mode: 'rest',
  },
};

export const DOMAIN_META_AR: Record<MediaDomain, { title: string; action: string; desc: string }> = {
  water: {
    title: 'المياه والسوائل',
    action: 'تجهيز خزان المياه والأنابيب',
    desc: 'خزان سفلي/علوي + أنابيب توصيل مرئية لمضخة المياه وحساسات المستوى والتدفق والرطوبة.',
  },
  light: {
    title: 'الضوء والشمس والليزر',
    action: 'تجهيز الشمس والإضاءة',
    desc: 'مصدر إشعاع Lux قابل لضبط الزاوية + شعاع ليزر وإشارة IR للخلايا الشمسية وLDR.',
  },
  sound: {
    title: 'الصوت والاهتزاز',
    action: 'تجهيز مصدر الصوت والاهتزاز',
    desc: 'مولد صوت (Hz/dB) ومصدر اهتزاز ميكانيكي للميكروفون والسماعة والبازر والبيزو.',
  },
  thermal: {
    title: 'الحرارة والبرودة',
    action: 'تجهيز الوسط الحراري والهواء',
    desc: 'درجة حرارة محيطية (°C) وتدفق هواء (CFM) لحساسات الحرارة والمروحة وPeltier وTEG.',
  },
  gas: {
    title: 'الغازات والدخان والغبار',
    action: 'تجهيز وسط الغاز والدخان',
    desc: 'تركيز PPM وµg/m³ وزر إطلاق دخان فوري لاختبار MQ-2..135 وحساس الغبار واللهب.',
  },
  motion: {
    title: 'الحركة والوزن والمغناطيس',
    action: 'تجهيز الجسم والوزن والمغناطيس',
    desc: 'مسافة (cm)، وزن (g)، ميل (X/Y/Z)، ومغناطيس (Gauss N/S) للحساسات الفيزيائية.',
  },
  bio: {
    title: 'النبض والجهد الحيوي',
    action: 'تجهيز محاكي النبض ECG',
    desc: 'نبض قلب حي (BPM) وأوضاع راحة/مجهود/اضطراب مربوطة بالحساس والشاشة.',
  },
};

export const COMPONENT_MEDIA_DOMAIN: Partial<Record<ComponentCategory, MediaDomain>> = {
  // Water
  water_pump: 'water',
  water_level: 'water',
  water_flow: 'water',
  soil_moisture: 'water',
  // Light
  solar_cell: 'light',
  ldr: 'light',
  color_sensor: 'light',
  ir_receiver: 'light',
  laser_diode: 'light',
  // Sound & Vibration
  electret_mic: 'sound',
  speaker: 'sound',
  buzzer_active: 'sound',
  buzzer_passive: 'sound',
  piezo_vib: 'sound',
  // Thermal
  ntc: 'thermal',
  ptc: 'thermal',
  sensor: 'thermal',
  ds18b20: 'thermal',
  dht_sensor: 'thermal',
  mlx90614: 'thermal',
  peltier: 'thermal',
  dc_fan: 'thermal',
  heater_load: 'thermal',
  teg_gen: 'thermal',
  // Gas / Smoke / Dust
  gas_sensor: 'gas',
  smoke_sensor: 'gas',
  flame_sensor: 'gas',
  dust_sensor: 'gas',
  // Motion / Gravity / Weight / Magnet
  pir_sensor: 'motion',
  ultrasonic: 'motion',
  us_transducer: 'motion',
  load_cell: 'motion',
  mpu6050: 'motion',
  tilt_sensor: 'motion',
  angle_sensor: 'motion',
  hall_sensor: 'motion',
  reed_switch: 'motion',
  // Bio
  pulse_sensor: 'bio',
  emg_ecg_sensor: 'bio',
};

export interface MissingMediaNotice {
  domain: MediaDomain;
  componentUids: string[];
  componentNames: string[];
  titleAr: string;
  actionLabelAr: string;
}

export function getMissingMedia(
  components: BoardComponent[],
  env: EnvironmentState
): MissingMediaNotice[] {
  const byDomain = new Map<MediaDomain, BoardComponent[]>();
  for (const c of components) {
    const dom = COMPONENT_MEDIA_DOMAIN[c.category];
    if (!dom) continue;
    const isEnabled = env[dom].enabled;
    if (!isEnabled) {
      const list = byDomain.get(dom) ?? [];
      list.push(c);
      byDomain.set(dom, list);
    }
  }
  return Array.from(byDomain.entries()).map(([domain, list]) => ({
    domain,
    componentUids: list.map((x) => x.uid),
    componentNames: list.map((x) => x.nameAr),
    titleAr: DOMAIN_META_AR[domain].title,
    actionLabelAr: DOMAIN_META_AR[domain].action,
  }));
}

export function enableMediumState(env: EnvironmentState, domain: MediaDomain): EnvironmentState {
  switch (domain) {
    case 'water':
      return {
        ...env,
        water: { ...env.water, enabled: true, pipeConnected: true, levelPct: Math.max(env.water.levelPct, 75) },
      };
    case 'light':
      return {
        ...env,
        light: { ...env.light, enabled: true, lux: Math.max(env.light.lux, 75000), angleDeg: 0, laserActive: true, irActive: true },
      };
    case 'sound':
      return {
        ...env,
        sound: { ...env.sound, enabled: true, freqHz: 1000, dbLevel: 72, vibrationPct: 35 },
      };
    case 'thermal':
      return {
        ...env,
        thermal: { ...env.thermal, enabled: true, ambientC: 32, airflowCfm: 25 },
      };
    case 'gas':
      return {
        ...env,
        gas: { ...env.gas, enabled: true, ppm: 180, dustUgM3: 65 },
      };
    case 'motion':
      return {
        ...env,
        motion: { ...env.motion, enabled: true, distanceCm: 45, weightG: 500, magnetGauss: 420 },
      };
    case 'bio':
      return {
        ...env,
        bio: { ...env.bio, enabled: true, bpm: 72, mode: 'rest' },
      };
  }
}

/**
 * Applies physical media interaction on top of electrical MNA snapshot so
 * NO physical component operates silently in a vacuum.
 */
export function applyEnvironmentEffects(
  snapshot: SimulationSnapshot,
  components: BoardComponent[],
  env: EnvironmentState,
  running: boolean
): SimulationSnapshot {
  const telemetry = { ...snapshot.telemetry };
  const faults: FaultReport[] = [...snapshot.faults];

  // Global fan cooling boost if any active cooling fan + airflow is enabled
  const activeFanCount = running
    ? components.filter((c) => c.category === 'dc_fan' && (telemetry[c.uid]?.voltageAcross ?? 0) >= 3).length
    : 0;
  const fanCoolingC = activeFanCount * 10 + (env.thermal.enabled ? env.thermal.airflowCfm * 0.14 : 0);
  const ambientDeltaC = env.thermal.enabled ? env.thermal.ambientC - 25 : 0;

  // Apply thermal environment & cooling across all components
  for (const c of components) {
    const t = telemetry[c.uid];
    if (!t) continue;
    if (env.thermal.enabled || activeFanCount > 0) {
      const nextTemp = Math.max(-10, t.tempC + ambientDeltaC - (c.category === 'heater_load' ? 0 : fanCoolingC));
      telemetry[c.uid] = { ...t, tempC: nextTemp };
    }
  }

  // Missing-media explicit diagnostics (never silent!)
  const missing = getMissingMedia(components, env);
  for (const m of missing) {
    faults.push({
      id: `env-missing-${m.domain}`,
      code: 'OPEN_CIRCUIT',
      severity: 'info',
      componentUid: m.componentUids[0],
      componentLabel: m.componentNames.slice(0, 2).join('، '),
      titleAr: `ينقص وسط مادي: ${m.titleAr}`,
      rootCauseAr: `المكوّن (${m.componentNames.slice(0, 2).join('، ')}) يحتاج إلى تفعيل «${m.titleAr}» لكي يستجيب فيزيائياً بشكل حقيقي.`,
      mathFormulaAr: 'Media = OFF',
      fixAr: `اضغط زر «${m.actionLabelAr}» لتوصيل الوسط المادي فوراً.`,
      physicalEffect: 'none',
    });
  }

  // 1. Water & Dry Run protection
  for (const c of components) {
    const t = telemetry[c.uid];
    if (!t) continue;
    if (c.category === 'water_pump') {
      const powered = running && t.voltageAcross >= 3;
      if (powered && (!env.water.enabled || !env.water.pipeConnected || env.water.levelPct <= 2)) {
        telemetry[c.uid] = {
          ...t,
          tempC: Math.max(t.tempC, 128),
          flowLpm: 0,
          status: 'fault',
          statusLabelAr: 'تشغيل جاف Dry Run! 🔥',
        };
        faults.push({
          id: `dry-run-${c.uid}`,
          code: 'OVERPOWER_THERMAL',
          severity: 'critical',
          componentUid: c.uid,
          componentLabel: c.code,
          titleAr: 'خطر احتراق المضخة — تشغيل جاف (Dry Run)!',
          rootCauseAr: 'المضخة تعمل بدون وجود مياه كافية في الخزان أو بدون أنبوب موصل، مما يرفع حرارتها فوراً.',
          mathFormulaAr: 'Level ≤ 2% → T_motor ↑ 128°C',
          fixAr: 'فعّل خزان المياه والأنابيب وارفع المنسوب فوق 10%.',
          physicalEffect: 'smoke',
          measuredV: t.voltageAcross,
        });
      } else if (powered && env.water.enabled) {
        const flow = +(env.water.flowRateLpm * Math.min(1.4, t.voltageAcross / (c.voltageRating ?? 12))).toFixed(2);
        telemetry[c.uid] = {
          ...t,
          flowLpm: flow,
          statusLabelAr: `ضخ حي ${flow} L/min`,
        };
      }
    }
    if (c.category === 'water_level' && env.water.enabled) {
      telemetry[c.uid] = { ...t, sensorReading: `${Math.round(env.water.levelPct)}%`, statusLabelAr: `منسوب ${Math.round(env.water.levelPct)}%` };
    }
    if (c.category === 'water_flow' && env.water.enabled) {
      const pumpOn = running && components.some((x) => x.category === 'water_pump' && (telemetry[x.uid]?.flowLpm ?? 0) > 0);
      const fl = pumpOn ? env.water.flowRateLpm : 0;
      telemetry[c.uid] = { ...t, flowLpm: fl, sensorReading: `${fl.toFixed(1)} L/m`, statusLabelAr: `تدفق ${fl.toFixed(1)} L/m` };
    }
    if (c.category === 'soil_moisture' && env.water.enabled) {
      telemetry[c.uid] = { ...t, sensorReading: `${Math.round(env.water.levelPct)}%`, statusLabelAr: `رطوبة ${Math.round(env.water.levelPct)}%` };
    }

    // 2. Light / Solar / LDR / Color / IR
    if (env.light.enabled) {
      const angleCos = Math.max(0.15, Math.cos((env.light.angleDeg * Math.PI) / 180));
      const effPct = Math.round(Math.min(100, (env.light.lux / 100000) * 100 * angleCos));
      if (c.category === 'solar_cell') {
        const vOut = +((c.voltageRating ?? 6) * (effPct / 100)).toFixed(2);
        telemetry[c.uid] = { ...t, voltageAcross: vOut, sensorReading: `${effPct}%`, statusLabelAr: `شمسي ${vOut}V (${Math.round(env.light.lux / 1000)}kLx)` };
      } else if (c.category === 'ldr') {
        const rLdr = Math.round(100 + (100 - effPct) * 950);
        telemetry[c.uid] = { ...t, sensorReading: `${rLdr}Ω`, statusLabelAr: `LDR ${rLdr >= 1000 ? `${(rLdr / 1000).toFixed(1)}kΩ` : `${rLdr}Ω`}` };
      } else if (c.category === 'color_sensor') {
        telemetry[c.uid] = { ...t, sensorReading: `${Math.round(env.light.lux / 1000)}kLx`, statusLabelAr: `سطوع ${effPct}%` };
      } else if (c.category === 'ir_receiver') {
        telemetry[c.uid] = { ...t, statusLabelAr: env.light.irActive ? 'إشارة IR مستلمة' : 'لا توجد إشارة IR' };
      }
    }

    // 3. Sound & Vibration
    if (env.sound.enabled) {
      if (c.category === 'electret_mic') {
        telemetry[c.uid] = { ...t, sensorReading: `${env.sound.dbLevel} dB`, statusLabelAr: `${env.sound.dbLevel}dB @ ${env.sound.freqHz}Hz` };
      } else if (c.category === 'piezo_vib') {
        telemetry[c.uid] = { ...t, sensorReading: `${env.sound.vibrationPct}%`, statusLabelAr: `اهتزاز ${env.sound.vibrationPct}%` };
      } else if ((c.category === 'speaker' || c.category === 'buzzer_active' || c.category === 'buzzer_passive') && running && t.voltageAcross >= 1.5) {
        telemetry[c.uid] = { ...t, statusLabelAr: `خرج ${env.sound.freqHz}Hz · ${env.sound.dbLevel}dB` };
      }
    }

    // 4. Thermal sensors & TEG
    if (env.thermal.enabled) {
      const amb = env.thermal.ambientC;
      if (c.category === 'sensor' || c.category === 'ds18b20' || c.category === 'mlx90614' || c.category === 'dht_sensor') {
        telemetry[c.uid] = { ...t, tempC: amb, sensorReading: `${amb}°C`, statusLabelAr: `حرارة ${amb}°C` };
      } else if (c.category === 'ntc') {
        const rNtc = Math.round(10000 * Math.exp(-0.04 * (amb - 25)));
        telemetry[c.uid] = { ...t, tempC: amb, sensorReading: `${rNtc}Ω`, statusLabelAr: `NTC ${rNtc}Ω @ ${amb}°C` };
      } else if (c.category === 'ptc') {
        const rPtc = Math.round(10 + Math.max(0, amb - 50) * 18);
        telemetry[c.uid] = { ...t, tempC: amb, sensorReading: `${rPtc}Ω`, statusLabelAr: `PTC ${rPtc}Ω @ ${amb}°C` };
      } else if (c.category === 'teg_gen') {
        const dt = Math.abs(amb - 25);
        const vTeg = +(dt * 0.08).toFixed(2);
        telemetry[c.uid] = { ...t, deltaTempC: dt, voltageAcross: vTeg, statusLabelAr: `TEG ${vTeg}V (ΔT=${dt}°C)` };
      }
    }

    // 5. Gas / Smoke / Dust
    if (env.gas.enabled) {
      const ppm = env.gas.smokeActive ? Math.max(env.gas.ppm, 850) : env.gas.ppm;
      const danger = ppm >= 450 || env.gas.smokeActive;
      if (c.category === 'gas_sensor' || c.category === 'smoke_sensor') {
        telemetry[c.uid] = {
          ...t,
          sensorReading: `${ppm} PPM`,
          status: danger ? 'warning' : 'normal',
          statusLabelAr: danger ? `إنذار! ${ppm} PPM` : `${ppm} PPM`,
        };
      } else if (c.category === 'dust_sensor') {
        telemetry[c.uid] = { ...t, sensorReading: `${env.gas.dustUgM3} µg/m³`, statusLabelAr: `${env.gas.dustUgM3} µg/m³` };
      }
    }

    // 6. Motion / Weight / Tilt / Magnet
    if (env.motion.enabled) {
      if (c.category === 'ultrasonic' || c.category === 'us_transducer') {
        telemetry[c.uid] = { ...t, sensorReading: `${env.motion.distanceCm} cm`, statusLabelAr: `مسافة ${env.motion.distanceCm} cm` };
      } else if (c.category === 'pir_sensor') {
        const near = env.motion.distanceCm < 160;
        telemetry[c.uid] = { ...t, status: near ? 'warning' : 'normal', statusLabelAr: near ? 'حركة مكتشفة!' : 'لا حركة' };
      } else if (c.category === 'load_cell') {
        telemetry[c.uid] = {
          ...t,
          sensorReading: env.motion.weightG >= 1000 ? `${(env.motion.weightG / 1000).toFixed(2)} kg` : `${env.motion.weightG} g`,
          statusLabelAr: `وزن ${env.motion.weightG >= 1000 ? `${(env.motion.weightG / 1000).toFixed(2)}kg` : `${env.motion.weightG}g`}`,
        };
      } else if (c.category === 'mpu6050' || c.category === 'angle_sensor') {
        telemetry[c.uid] = { ...t, statusLabelAr: `X:${env.motion.tiltX}° Y:${env.motion.tiltY}° Z:${env.motion.tiltZ}°` };
      } else if (c.category === 'tilt_sensor') {
        const tilted = Math.abs(env.motion.tiltX) > 25 || Math.abs(env.motion.tiltY) > 25;
        telemetry[c.uid] = { ...t, statusLabelAr: tilted ? 'ميلان مكتشف!' : 'مستقر' };
      } else if (c.category === 'hall_sensor' || c.category === 'reed_switch') {
        const active = env.motion.magnetGauss >= 200;
        telemetry[c.uid] = {
          ...t,
          sensorReading: `${env.motion.magnetGauss}G ${env.motion.magnetPole}`,
          statusLabelAr: active ? `${env.motion.magnetPole} ${env.motion.magnetGauss}G نشط` : 'مجال ضعيف',
        };
      }
    }

    // 7. Bio (Pulse / ECG)
    if (env.bio.enabled) {
      const modeAr = env.bio.mode === 'exercise' ? 'مجهود' : env.bio.mode === 'arrhythmia' ? 'اضطراب!' : 'راحة';
      if (c.category === 'pulse_sensor' || c.category === 'emg_ecg_sensor') {
        telemetry[c.uid] = {
          ...t,
          sensorReading: `${env.bio.bpm} BPM`,
          status: env.bio.mode === 'arrhythmia' ? 'warning' : 'normal',
          statusLabelAr: `${env.bio.bpm} BPM · ${modeAr}`,
        };
      } else if ((c.category === 'oled_display' || c.category === 'oscilloscope') && running) {
        const hasBio = components.some((x) => x.category === 'pulse_sensor' || x.category === 'emg_ecg_sensor');
        if (hasBio) {
          telemetry[c.uid] = {
            ...t,
            noteAr: `موجة حيوية: ${env.bio.bpm} BPM (${modeAr})`,
          };
        }
      }
    }
  }

  return {
    ...snapshot,
    telemetry,
    faults,
  };
}
