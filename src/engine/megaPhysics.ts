import type { BoardComponent, ComponentTelemetry, FaultReport } from '../types';
import { formatSI, getSolverFamily } from './pinMap';

export interface MegaVirtualSource {
  id: string;
  label: string;
  posNet: string;
  negNet: string;
  voltageV: number;
  rInt: number;
  maxCurrentA: number;
  isRectified: boolean;
  rippleBaseV: number;
  ownerUid: string;
}

export const MEGA_SOURCE_CATEGORIES = new Set<string>([
  'li_ion_cell',
  'pulse_gen',
  'solar_cell',
  'teg_gen',
  'usb_c',
]);

export function getMegaSourceVoltage(c: BoardComponent): number {
  switch (c.category) {
    case 'li_ion_cell':
      return Math.max(2.5, Math.min(4.35, c.value));
    case 'solar_cell':
      return Number((c.value * Math.max(0, (c.irradiancePct ?? 80) / 100)).toFixed(2));
    case 'teg_gen':
      return Number(Math.max(0, ((c.deltaT ?? 60) / 100) * (c.voltageRating ?? 5)).toFixed(2));
    case 'pulse_gen':
      return Number((c.value * Math.max(0.05, (c.pwmDuty ?? 50) / 100)).toFixed(2));
    case 'usb_c':
      return c.value;
    default:
      return c.value;
  }
}

export function stampMegaComponent(
  c: BoardComponent,
  pinKey: (uid: string, pinId: string) => string,
  findNet: (k: string) => string,
  stampG: (n1: string, n2: string, g: number) => void,
  stampI: (nFrom: string, nTo: string, current: number) => void,
  diodeOn: Set<string>,
  bjtOn: Set<string>
): boolean {
  switch (c.category) {
    case 'jumper_wire':
      stampG(findNet(pinKey(c.uid, '1')), findNet(pinKey(c.uid, '2')), 1 / 0.02);
      return true;
    case 'rheostat': {
      const r = Math.max(0.05, c.potRatio ?? 0.5);
      stampG(findNet(pinKey(c.uid, '1')), findNet(pinKey(c.uid, '2')), 1 / Math.max(0.2, c.value * r));
      return true;
    }
    case 'trimmer':
    case 'voltage_divider': {
      const r = Math.max(0.05, Math.min(0.95, c.potRatio ?? 0.5));
      const n1 = findNet(pinKey(c.uid, '1'));
      const nw = findNet(pinKey(c.uid, 'wiper'));
      const n3 = findNet(pinKey(c.uid, '3'));
      stampG(n1, nw, 1 / Math.max(5, c.value * r));
      stampG(nw, n3, 1 / Math.max(5, c.value * (1 - r)));
      return true;
    }
    case 'cap_film':
    case 'cap_var':
    case 'mov_varistor':
    case 'piezo_vib':
      stampG(findNet(pinKey(c.uid, '1')), findNet(pinKey(c.uid, '2')), 1e-6);
      return true;
    case 'inductor_var':
      stampG(findNet(pinKey(c.uid, '1')), findNet(pinKey(c.uid, '2')), 1 / Math.max(0.08, c.resistanceOhm ?? 0.4));
      return true;
    case 'ac_line_filter':
    case 'rc_lc_filter':
      stampG(findNet(pinKey(c.uid, 'IN+')), findNet(pinKey(c.uid, 'OUT+')), 1 / Math.max(0.1, c.resistanceOhm ?? 0.25));
      stampG(findNet(pinKey(c.uid, 'IN-')), findNet(pinKey(c.uid, 'OUT-')), 1 / Math.max(0.05, c.resistanceOhm ?? 0.12));
      return true;
    case 'ldr': {
      // Brighter light => lower resistance (150Ω at 100%, 50kΩ at 0%)
      const lvl = Math.max(0, Math.min(100, c.sensorLevel ?? 60));
      const rLdr = 150 + Math.pow(1 - lvl / 100, 2) * 48000;
      stampG(findNet(pinKey(c.uid, '1')), findNet(pinKey(c.uid, '2')), 1 / rLdr);
      return true;
    }
    case 'ntc': {
      const temp = c.sensorLevel ?? 25;
      const rNtc = Math.max(120, 10000 * Math.exp((25 - temp) * 0.04));
      stampG(findNet(pinKey(c.uid, '1')), findNet(pinKey(c.uid, '2')), 1 / rNtc);
      return true;
    }
    case 'ptc': {
      const temp = c.sensorLevel ?? 25;
      const rPtc = temp > 70 ? 2500 + (temp - 70) * 180 : Math.max(4, 10 + Math.max(0, temp - 25) * 0.9);
      stampG(findNet(pinKey(c.uid, '1')), findNet(pinKey(c.uid, '2')), 1 / rPtc);
      return true;
    }
    case 'schottky':
    case 'tvs_diode':
    case 'varactor': {
      const na = findNet(pinKey(c.uid, 'anode'));
      const nk = findNet(pinKey(c.uid, 'cathode'));
      if (diodeOn.has(c.uid)) {
        const vf = c.forwardVoltage ?? 0.3;
        stampG(na, nk, 1 / 0.8);
        stampI(nk, na, vf / 0.8);
      } else {
        stampG(na, nk, 1e-7);
      }
      return true;
    }
    case 'diac': {
      const n1 = findNet(pinKey(c.uid, '1'));
      const n2 = findNet(pinKey(c.uid, '2'));
      stampG(n1, n2, diodeOn.has(c.uid) ? 1 / 2 : 1e-7);
      return true;
    }
    case 'half_rectifier':
    case 'solar_charger':
    case 'wireless_charger':
    case 'dc_ac_inverter':
    case 'ac_dimmer':
      stampG(findNet(pinKey(c.uid, 'IN+')), findNet(pinKey(c.uid, 'IN-')), 1 / 120);
      return true;
    case 'igbt':
    case 'scr':
    case 'triac': {
      const p1 = c.category === 'igbt' ? 'C' : c.category === 'scr' ? 'A' : 'MT1';
      const p2 = c.category === 'igbt' ? 'E' : c.category === 'scr' ? 'K' : 'MT2';
      stampG(findNet(pinKey(c.uid, 'G')), findNet(pinKey(c.uid, p2)), 1 / 1800);
      stampG(findNet(pinKey(c.uid, p1)), findNet(pinKey(c.uid, p2)), bjtOn.has(c.uid) || c.triggerActive ? 1 / 0.15 : 1e-7);
      return true;
    }
    case 'optocoupler':
    case 'digital_isolator':
    case 'level_shifter':
      stampG(findNet(pinKey(c.uid, 'IN+')), findNet(pinKey(c.uid, 'IN-')), 1 / 470);
      stampG(findNet(pinKey(c.uid, 'OUT+')), findNet(pinKey(c.uid, 'OUT-')), bjtOn.has(c.uid) || c.triggerActive ? 1 / 2.5 : 1e-7);
      return true;
    case 'contactor':
      stampG(findNet(pinKey(c.uid, 'COIL1')), findNet(pinKey(c.uid, 'COIL2')), 1 / (c.resistanceOhm ?? 60));
      if (bjtOn.has(c.uid) || c.triggerActive) {
        stampG(findNet(pinKey(c.uid, 'COM')), findNet(pinKey(c.uid, 'NO')), 1 / 0.04);
      }
      return true;
    case 'push_button':
    case 'limit_switch':
    case 'estop_switch':
    case 'reed_switch':
    case 'tilt_sensor': {
      const isClosed =
        c.category === 'push_button' && c.variant === 'NC'
          ? c.switchClosed === false
          : c.category === 'estop_switch'
          ? c.switchClosed !== false
          : Boolean(c.switchClosed);
      stampG(findNet(pinKey(c.uid, '1')), findNet(pinKey(c.uid, '2')), isClosed ? 1 / 0.04 : 1e-8);
      return true;
    }
    case 'thermal_breaker':
      if (!c.damage?.fuseBlown && c.switchClosed !== false) {
        stampG(findNet(pinKey(c.uid, '1')), findNet(pinKey(c.uid, '2')), 1 / 0.06);
      }
      return true;
    case 'slide_switch':
    case 'rotary_switch': {
      const pos = c.switchPos ?? 1;
      const nW = findNet(pinKey(c.uid, 'wiper'));
      if (pos % 2 === 1) stampG(findNet(pinKey(c.uid, '1')), nW, 1 / 0.04);
      else stampG(findNet(pinKey(c.uid, '3')), nW, 1 / 0.04);
      return true;
    }
    case 'led_bicolor': {
      const na = findNet(pinKey(c.uid, 'pos'));
      const nk = findNet(pinKey(c.uid, 'neg'));
      if (diodeOn.has(c.uid)) {
        stampG(na, nk, 1 / 12);
        stampI(nk, na, (c.forwardVoltage ?? 2.1) / 12);
      } else {
        stampG(na, nk, 1e-7);
      }
      return true;
    }
    case 'led_rgb': {
      const ng = findNet(pinKey(c.uid, 'GND'));
      for (const ch of ['R', 'G', 'B']) {
        stampG(findNet(pinKey(c.uid, ch)), ng, 1 / 120);
      }
      return true;
    }
    case 'buzzer_active':
    case 'buzzer_passive':
    case 'electret_mic':
      stampG(findNet(pinKey(c.uid, 'pos')), findNet(pinKey(c.uid, 'neg')), 1 / (c.resistanceOhm ?? 180));
      return true;
    case 'speaker':
      stampG(findNet(pinKey(c.uid, '1')), findNet(pinKey(c.uid, '2')), 1 / Math.max(2, c.resistanceOhm ?? 8));
      return true;
    case 'bldc_motor':
      stampG(findNet(pinKey(c.uid, 'U')), findNet(pinKey(c.uid, 'V')), 1 / 6);
      stampG(findNet(pinKey(c.uid, 'V')), findNet(pinKey(c.uid, 'W')), 1 / 6);
      return true;
    case 'esc_driver':
      stampG(findNet(pinKey(c.uid, 'VCC')), findNet(pinKey(c.uid, 'GND')), 1 / 32);
      return true;
    case 'voltmeter':
    case 'ohmmeter':
    case 'multimeter':
    case 'oscilloscope':
    case 'logic_analyzer':
      stampG(findNet(pinKey(c.uid, '1')), findNet(pinKey(c.uid, '2')), c.category === 'multimeter' && c.meterMode === 'I' ? 1 / 0.05 : 1e-7);
      return true;
    case 'ammeter':
      stampG(findNet(pinKey(c.uid, '1')), findNet(pinKey(c.uid, '2')), 1 / 0.05);
      return true;
    // All 4-pin VCC/IN/OUT/GND modules (sensors, displays, logic, mixed-signal, wireless & memory)
    case 'seven_seg':
    case 'lcd_16x2':
    case 'eink_display':
    case 'audio_amp':
    case 'ds18b20':
    case 'dht_sensor':
    case 'mlx90614':
    case 'pir_sensor':
    case 'ultrasonic':
    case 'us_transducer':
    case 'gas_sensor':
    case 'smoke_sensor':
    case 'flame_sensor':
    case 'dust_sensor':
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
    case 'rtc_ds3231':
    case 'eeprom_ic':
    case 'microsd_module':
    case 'bt_hc05':
    case 'rf_module': {
      const rMap: Record<string, number> = {
        seven_seg: 90,
        lcd_16x2: 140,
        eink_display: 1800,
        audio_amp: 65,
        gas_sensor: 36,
        smoke_sensor: 110,
        bt_hc05: 140,
        rf_module: 220,
        microsd_module: 160,
      };
      stampG(findNet(pinKey(c.uid, 'VCC')), findNet(pinKey(c.uid, 'GND')), 1 / (rMap[c.category] ?? 950));
      return true;
    }
    default:
      return false;
  }
}

export function convergeMegaComponent(
  c: BoardComponent,
  getV: (uid: string, pinId: string) => number,
  pinKey: (uid: string, pinId: string) => string,
  findNet: (k: string) => string,
  diodeOn: Set<string>,
  bjtOn: Set<string>,
  regSources: MegaVirtualSource[]
): boolean {
  let changed = false;
  switch (c.category) {
    case 'schottky':
    case 'tvs_diode':
    case 'varactor': {
      const vd = getV(c.uid, 'anode') - getV(c.uid, 'cathode');
      const on = vd >= (c.forwardVoltage ?? 0.3) - 0.08;
      if (on !== diodeOn.has(c.uid)) {
        on ? diodeOn.add(c.uid) : diodeOn.delete(c.uid);
        changed = true;
      }
      break;
    }
    case 'diac': {
      const vd = Math.abs(getV(c.uid, '1') - getV(c.uid, '2'));
      const on = vd >= (c.voltageRating ?? 32);
      if (on !== diodeOn.has(c.uid)) {
        on ? diodeOn.add(c.uid) : diodeOn.delete(c.uid);
        changed = true;
      }
      break;
    }
    case 'led_bicolor': {
      const vd = getV(c.uid, 'pos') - getV(c.uid, 'neg');
      const on = vd >= (c.forwardVoltage ?? 2.1) - 0.1;
      if (on !== diodeOn.has(c.uid)) {
        on ? diodeOn.add(c.uid) : diodeOn.delete(c.uid);
        changed = true;
      }
      break;
    }
    case 'igbt':
    case 'scr':
    case 'triac': {
      const refPin = c.category === 'igbt' ? 'E' : c.category === 'scr' ? 'K' : 'MT2';
      const vG = getV(c.uid, 'G') - getV(c.uid, refPin);
      const on = vG >= 2.0 || Boolean(c.triggerActive);
      if (on !== bjtOn.has(c.uid)) {
        on ? bjtOn.add(c.uid) : bjtOn.delete(c.uid);
        changed = true;
      }
      break;
    }
    case 'optocoupler':
    case 'digital_isolator':
    case 'level_shifter': {
      const vIn = Math.abs(getV(c.uid, 'IN+') - getV(c.uid, 'IN-'));
      const on = vIn >= 1.5 || Boolean(c.triggerActive);
      if (on !== bjtOn.has(c.uid)) {
        on ? bjtOn.add(c.uid) : bjtOn.delete(c.uid);
        changed = true;
      }
      break;
    }
    case 'contactor': {
      const vc = Math.abs(getV(c.uid, 'COIL1') - getV(c.uid, 'COIL2'));
      const on = vc >= (c.voltageRating ?? 24) * 0.7 || Boolean(c.triggerActive);
      if (on !== bjtOn.has(c.uid)) {
        on ? bjtOn.add(c.uid) : bjtOn.delete(c.uid);
        changed = true;
      }
      break;
    }
    case 'solar_charger': {
      const vIn = getV(c.uid, 'IN+') - getV(c.uid, 'IN-');
      if (vIn >= 5) {
        regSources.push({
          id: `reg-${c.uid}`,
          label: c.code,
          posNet: findNet(pinKey(c.uid, 'OUT+')),
          negNet: findNet(pinKey(c.uid, 'OUT-')),
          voltageV: c.vOut ?? 12.6,
          rInt: 0.25,
          maxCurrentA: c.currentRating ?? 5,
          isRectified: false,
          rippleBaseV: 0,
          ownerUid: c.uid,
        });
      }
      break;
    }
    case 'wireless_charger': {
      const vIn = getV(c.uid, 'IN+') - getV(c.uid, 'IN-');
      const coup = Math.max(0, Math.min(1, (c.couplingPct ?? 85) / 100));
      if (vIn >= 3.5 && coup > 0.1) {
        regSources.push({
          id: `reg-${c.uid}`,
          label: c.code,
          posNet: findNet(pinKey(c.uid, 'OUT+')),
          negNet: findNet(pinKey(c.uid, 'OUT-')),
          voltageV: Number(((c.vOut ?? 5) * (0.4 + 0.6 * coup)).toFixed(2)),
          rInt: 0.5,
          maxCurrentA: (c.currentRating ?? 1.5) * coup,
          isRectified: false,
          rippleBaseV: 0,
          ownerUid: c.uid,
        });
      }
      break;
    }
    case 'dc_ac_inverter': {
      const vIn = getV(c.uid, 'IN+') - getV(c.uid, 'IN-');
      if (vIn >= 8) {
        regSources.push({
          id: `reg-${c.uid}`,
          label: c.code,
          posNet: findNet(pinKey(c.uid, 'OUT+')),
          negNet: findNet(pinKey(c.uid, 'OUT-')),
          voltageV: c.vOut ?? 220,
          rInt: 0.8,
          maxCurrentA: c.currentRating ?? 2,
          isRectified: false,
          rippleBaseV: 0,
          ownerUid: c.uid,
        });
      }
      break;
    }
    case 'ac_dimmer': {
      const vIn = getV(c.uid, 'IN+') - getV(c.uid, 'IN-');
      const pct = Math.max(0, Math.min(1, (c.acAnglePct ?? 75) / 100));
      if (vIn > 2) {
        regSources.push({
          id: `reg-${c.uid}`,
          label: c.code,
          posNet: findNet(pinKey(c.uid, 'OUT+')),
          negNet: findNet(pinKey(c.uid, 'OUT-')),
          voltageV: Number((vIn * pct).toFixed(2)),
          rInt: 0.35,
          maxCurrentA: c.currentRating ?? 8,
          isRectified: false,
          rippleBaseV: 0,
          ownerUid: c.uid,
        });
      }
      break;
    }
    case 'half_rectifier': {
      const vIn = Math.abs(getV(c.uid, 'IN+') - getV(c.uid, 'IN-'));
      if (vIn > 1.2) {
        const drop = c.variant === 'full' ? 1.4 : 0.7;
        const factor = c.variant === 'full' ? 0.9 : 0.45;
        regSources.push({
          id: `reg-${c.uid}`,
          label: c.code,
          posNet: findNet(pinKey(c.uid, 'OUT+')),
          negNet: findNet(pinKey(c.uid, 'OUT-')),
          voltageV: Math.max(0, vIn * factor - drop * 0.5),
          rInt: 0.5,
          maxCurrentA: c.currentRating ?? 3,
          isRectified: true,
          rippleBaseV: vIn * 0.4,
          ownerUid: c.uid,
        });
      }
      break;
    }
    default:
      break;
  }
  return changed;
}

export function getSensorDisplayText(c: BoardComponent): string {
  const lvl = c.sensorLevel ?? 50;
  switch (c.category) {
    case 'ldr':
      return `${Math.round(lvl)}% Lux`;
    case 'ntc':
    case 'ptc':
    case 'ds18b20':
    case 'mlx90614':
      return `${Math.round(lvl)}°C`;
    case 'dht_sensor':
      return `${Math.round(lvl)}% RH`;
    case 'pir_sensor':
      return lvl > 50 ? 'MOTION!' : 'CLEAR';
    case 'ultrasonic':
      return `${Math.round(4 + (lvl / 100) * 396)} cm`;
    case 'us_transducer':
      return `${Math.round(lvl)}% ECHO`;
    case 'gas_sensor':
      return `${Math.round(lvl * 10)} ppm`;
    case 'smoke_sensor':
      return lvl > 55 ? `ALARM ${Math.round(lvl)}%` : `${Math.round(lvl)}%`;
    case 'flame_sensor':
      return lvl > 40 ? 'FLAME!' : 'SAFE';
    case 'dust_sensor':
      return `${Math.round(lvl * 2)} µg/m³`;
    case 'soil_moisture':
      return `${Math.round(lvl)}% WET`;
    case 'water_level':
      return `${Math.round(lvl)}% LVL`;
    case 'water_flow':
      return `${((lvl / 100) * 15).toFixed(1)} L/m`;
    case 'pressure_sensor':
      return `${Math.round(900 + lvl * 2)} hPa`;
    case 'load_cell':
      return `${((lvl / 100) * 5).toFixed(2)} kg`;
    case 'tilt_sensor':
      return c.switchClosed ? 'TILTED' : 'LEVEL';
    case 'mpu6050':
      return `${Math.round((lvl - 50) * 1.8)}°`;
    case 'angle_sensor':
      return `${Math.round((lvl / 100) * 360)}°`;
    case 'piezo_vib':
      return `${Math.round(lvl)}% VIB`;
    case 'hall_sensor':
      return `${Math.round(lvl)} mT`;
    case 'pulse_sensor':
      return `${Math.round(45 + lvl * 1.4)} BPM`;
    case 'emg_ecg_sensor':
      return `${(lvl * 0.05).toFixed(2)} mV`;
    case 'touch_sensor':
      return lvl > 50 ? 'TOUCHED' : 'IDLE';
    case 'electret_mic':
      return `${Math.round(30 + lvl * 0.8)} dB`;
    default:
      return `${Math.round(lvl)}%`;
  }
}

export function evaluateMegaTelemetry(
  c: BoardComponent,
  getV: (uid: string, pinId: string) => number,
  sourceI: Map<string, number>,
  prevT: number,
  faults: FaultReport[],
  totalCurrentA: number
): ComponentTelemetry | null {
  const solverFamily = getSolverFamily(c.category);
  const mk = (partial: Partial<ComponentTelemetry>): ComponentTelemetry => ({
    uid: c.uid,
    voltageAcross: 0,
    currentA: 0,
    powerW: 0,
    tempC: prevT,
    ledBrightness: 0,
    capacitorChargeV: 0,
    solverFamily,
    status: 'normal',
    statusLabelAr: 'جاهز',
    ...partial,
  });

  switch (c.category) {
    // Sources
    case 'li_ion_cell':
    case 'solar_cell':
    case 'teg_gen':
    case 'pulse_gen':
    case 'usb_c': {
      const v = getMegaSourceVoltage(c);
      const iA = Math.abs(sourceI.get(c.uid) ?? 0);
      return mk({
        voltageAcross: v,
        currentA: iA,
        powerW: v * iA,
        statusLabelAr:
          c.category === 'solar_cell'
            ? `${v.toFixed(1)}V (${c.irradiancePct ?? 80}%)`
            : c.category === 'teg_gen'
            ? `${v.toFixed(1)}V (ΔT ${c.deltaT ?? 60}°C)`
            : c.category === 'pulse_gen'
            ? `${c.frequencyHz ?? 1000}Hz ${c.pwmDuty ?? 50}%`
            : `${v.toFixed(1)}V · ${formatSI(iA, 'A')}`,
      });
    }
    case 'pe_earth':
      return mk({ statusLabelAr: 'PE 0.00V' });
    case 'jumper_wire': {
      const v = Math.abs(getV(c.uid, '1') - getV(c.uid, '2'));
      const iA = v / 0.02;
      return mk({ voltageAcross: v, currentA: iA, powerW: v * iA, statusLabelAr: formatSI(iA, 'A') });
    }
    // Instruments (Live Readings!)
    case 'voltmeter': {
      const v = getV(c.uid, '1') - getV(c.uid, '2');
      return mk({ voltageAcross: Math.abs(v), statusLabelAr: `${v.toFixed(2)} V` });
    }
    case 'ammeter': {
      const v = getV(c.uid, '1') - getV(c.uid, '2');
      const iA = v / 0.05;
      return mk({ voltageAcross: Math.abs(v), currentA: Math.abs(iA), statusLabelAr: formatSI(Math.abs(iA), 'A') });
    }
    case 'ohmmeter': {
      const v = Math.abs(getV(c.uid, '1') - getV(c.uid, '2'));
      const estR = totalCurrentA > 0.0005 ? v / totalCurrentA : 0;
      return mk({ voltageAcross: v, statusLabelAr: estR > 0 ? formatSI(estR, 'Ω') : 'OL ∞' });
    }
    case 'multimeter': {
      const v = getV(c.uid, '1') - getV(c.uid, '2');
      const mode = c.meterMode ?? 'V';
      const label =
        mode === 'I'
          ? formatSI(Math.abs(v) / 0.05, 'A')
          : mode === 'R'
          ? totalCurrentA > 0.0005 ? formatSI(Math.abs(v) / totalCurrentA, 'Ω') : 'OL ∞'
          : `${v.toFixed(2)} V`;
      return mk({ voltageAcross: Math.abs(v), currentA: mode === 'I' ? Math.abs(v) / 0.05 : 0, statusLabelAr: label });
    }
    case 'oscilloscope': {
      const v = getV(c.uid, '1') - getV(c.uid, '2');
      return mk({ voltageAcross: Math.abs(v), statusLabelAr: `${Math.abs(v).toFixed(2)} Vpp` });
    }
    case 'logic_analyzer': {
      const v = getV(c.uid, '1') - getV(c.uid, '2');
      const high = Math.abs(v) >= 2.2;
      return mk({ voltageAcross: Math.abs(v), statusLabelAr: high ? 'HIGH (1)' : 'LOW (0)' });
    }
    // Power modules
    case 'solar_charger':
    case 'wireless_charger':
    case 'dc_ac_inverter':
    case 'ac_dimmer':
    case 'half_rectifier': {
      const vIn = Math.abs(getV(c.uid, 'IN+') - getV(c.uid, 'IN-'));
      const iA = Math.abs(sourceI.get(`reg-${c.uid}`) ?? 0);
      const out =
        c.category === 'ac_dimmer'
          ? `${c.acAnglePct ?? 75}%`
          : c.category === 'wireless_charger'
          ? `اقتران ${c.couplingPct ?? 85}%`
          : c.category === 'dc_ac_inverter'
          ? `${c.vOut ?? 220}V~`
          : `${vIn.toFixed(1)}V`;
      return mk({ voltageAcross: vIn, currentA: iA, powerW: vIn * iA * 0.1, statusLabelAr: vIn > 1 ? `نشط · ${out}` : 'مفصول' });
    }
    case 'ac_line_filter':
    case 'rc_lc_filter': {
      const v = Math.abs(getV(c.uid, 'IN+') - getV(c.uid, 'OUT+'));
      const iA = v / Math.max(0.1, c.resistanceOhm ?? 0.25);
      return mk({ voltageAcross: v, currentA: iA, statusLabelAr: c.category === 'rc_lc_filter' ? `fc ${c.frequencyHz ?? 1000}Hz` : `${c.value}dB` });
    }
    // Passive / Basic
    case 'trimmer':
    case 'voltage_divider': {
      const vIn = Math.abs(getV(c.uid, '1') - getV(c.uid, '3'));
      const vw = getV(c.uid, 'wiper');
      return mk({ voltageAcross: vIn, statusLabelAr: `OUT=${vw.toFixed(2)}V` });
    }
    case 'rheostat': {
      const r = Math.max(0.05, c.potRatio ?? 0.5) * c.value;
      const v = Math.abs(getV(c.uid, '1') - getV(c.uid, '2'));
      const iA = v / Math.max(0.2, r);
      return mk({ voltageAcross: v, currentA: iA, powerW: v * iA, statusLabelAr: `${formatSI(r, 'Ω')}` });
    }
    case 'cap_film':
    case 'cap_var': {
      const v = Math.abs(getV(c.uid, '1') - getV(c.uid, '2'));
      const vMax = c.voltageRating ?? 50;
      if (v > vMax * 1.1) {
        faults.push({
          id: `ov-cf-${c.uid}`,
          code: 'OVERVOLTAGE',
          severity: 'critical',
          componentUid: c.uid,
          componentLabel: c.code,
          titleAr: `تجاوز الجهد على ${c.nameAr}`,
          rootCauseAr: `الجهد (${v.toFixed(1)}V) أعلى من تحمل المكثف (${vMax}V).`,
          mathFormulaAr: `V = ${v.toFixed(1)}V > ${vMax}V`,
          fixAr: `استخدم مكثفاً بجهد أعلى من ${Math.ceil(v * 1.4)}V.`,
          physicalEffect: 'smoke',
          measuredV: v,
          ratedLimit: `${vMax}V`,
        });
        return mk({ voltageAcross: v, status: 'fault', statusLabelAr: 'جهد زائد!' });
      }
      return mk({ voltageAcross: v, statusLabelAr: v > 0.2 ? `مشحون ${v.toFixed(1)}V` : c.valueLabel });
    }
    case 'inductor_var': {
      const v = Math.abs(getV(c.uid, '1') - getV(c.uid, '2'));
      const iA = v / Math.max(0.1, c.resistanceOhm ?? 0.4);
      return mk({ voltageAcross: v, currentA: iA, statusLabelAr: c.valueLabel });
    }
    // Semiconductors
    case 'schottky':
    case 'varactor':
    case 'tvs_diode': {
      const vd = getV(c.uid, 'anode') - getV(c.uid, 'cathode');
      const iA = vd >= (c.forwardVoltage ?? 0.3) ? (vd - (c.forwardVoltage ?? 0.3)) / 0.8 : 0;
      return mk({ voltageAcross: vd, currentA: iA, statusLabelAr: iA > 0 ? formatSI(iA, 'A') : vd < -0.5 ? 'مانع عكسياً' : 'خامل' });
    }
    case 'diac': {
      const vd = Math.abs(getV(c.uid, '1') - getV(c.uid, '2'));
      return mk({ voltageAcross: vd, statusLabelAr: vd >= (c.voltageRating ?? 32) ? 'قدح!' : 'خامل' });
    }
    case 'igbt':
    case 'scr':
    case 'triac': {
      const p1 = c.category === 'igbt' ? 'C' : c.category === 'scr' ? 'A' : 'MT1';
      const p2 = c.category === 'igbt' ? 'E' : c.category === 'scr' ? 'K' : 'MT2';
      const v = Math.abs(getV(c.uid, p1) - getV(c.uid, p2));
      const vG = getV(c.uid, 'G') - getV(c.uid, p2);
      const on = vG >= 2.0 || Boolean(c.triggerActive);
      return mk({ voltageAcross: v, currentA: on ? v / 0.15 : 0, statusLabelAr: on ? 'موصّل ON' : 'مقطوع OFF' });
    }
    case 'optocoupler':
    case 'digital_isolator':
    case 'level_shifter': {
      const vIn = Math.abs(getV(c.uid, 'IN+') - getV(c.uid, 'IN-'));
      const on = vIn >= 1.5 || Boolean(c.triggerActive);
      return mk({ voltageAcross: vIn, statusLabelAr: on ? 'عزل نشط ON' : 'مفصول OFF' });
    }
    // Switches & Protection
    case 'push_button':
    case 'limit_switch':
    case 'estop_switch':
    case 'reed_switch': {
      const closed =
        c.category === 'push_button' && c.variant === 'NC'
          ? c.switchClosed === false
          : c.category === 'estop_switch'
          ? c.switchClosed !== false
          : Boolean(c.switchClosed);
      const v = Math.abs(getV(c.uid, '1') - getV(c.uid, '2'));
      return mk({
        voltageAcross: v,
        currentA: closed ? v / 0.04 : 0,
        statusLabelAr: c.category === 'estop_switch' && !closed ? 'طوارئ! قاطع' : closed ? 'مغلق ON' : 'مفتوح OFF',
      });
    }
    case 'slide_switch':
    case 'rotary_switch':
      return mk({ statusLabelAr: `وضع ${c.switchPos ?? 1}` });
    case 'thermal_breaker': {
      const v = Math.abs(getV(c.uid, '1') - getV(c.uid, '2'));
      const iA = c.switchClosed !== false ? v / 0.06 : 0;
      const iMax = c.currentRating ?? 5;
      if (iA > iMax * 1.15) {
        faults.push({
          id: `brk-${c.uid}`,
          code: 'OVERCURRENT',
          severity: 'warning',
          componentUid: c.uid,
          componentLabel: c.code,
          titleAr: `فصل القاطع الحراري ${c.code}`,
          rootCauseAr: `التيار (${formatSI(iA, 'A')}) تجاوز حد الفصل (${iMax}A).`,
          mathFormulaAr: `I = ${formatSI(iA, 'A')} > ${iMax}A`,
          fixAr: 'أزل الحمل الزائد ثم اضغط إعادة ضبط القاطع.',
          physicalEffect: 'none',
          measuredI: iA,
          ratedLimit: `${iMax}A`,
        });
        return mk({ voltageAcross: v, currentA: iA, status: 'warning', statusLabelAr: 'فصل حراري!' });
      }
      return mk({ voltageAcross: v, currentA: iA, statusLabelAr: c.switchClosed !== false ? `سليم ${formatSI(iA, 'A')}` : 'مفصول' });
    }
    case 'mov_varistor': {
      const v = Math.abs(getV(c.uid, '1') - getV(c.uid, '2'));
      return mk({ voltageAcross: v, statusLabelAr: v > (c.voltageRating ?? 275) ? 'امتصاص طفرة!' : 'حراسة' });
    }
    case 'contactor': {
      const vc = Math.abs(getV(c.uid, 'COIL1') - getV(c.uid, 'COIL2'));
      const on = vc >= (c.voltageRating ?? 24) * 0.7 || Boolean(c.triggerActive);
      return mk({ voltageAcross: vc, statusLabelAr: on ? 'مُغلق (ON)' : 'مفصول (OFF)' });
    }
    // Displays & LEDs
    case 'led_bicolor': {
      const vd = getV(c.uid, 'pos') - getV(c.uid, 'neg');
      const on = vd >= (c.forwardVoltage ?? 2.1) - 0.1;
      return mk({ voltageAcross: Math.max(0, vd), ledBrightness: on ? Math.min(1, vd / 3) : 0, statusLabelAr: on ? `مضيء (${c.variant ?? 'red'})` : 'منطفئ' });
    }
    case 'led_rgb': {
      const v = Math.max(getV(c.uid, 'R'), getV(c.uid, 'G'), getV(c.uid, 'B')) - getV(c.uid, 'GND');
      return mk({ voltageAcross: Math.max(0, v), ledBrightness: v > 1.5 ? Math.min(1, v / 3.5) : 0, statusLabelAr: v > 1.5 ? 'RGB نشط' : 'منطفئ' });
    }
    case 'seven_seg':
    case 'lcd_16x2':
    case 'eink_display': {
      const vcc = getV(c.uid, 'VCC') - getV(c.uid, 'GND');
      return mk({
        voltageAcross: Math.max(0, vcc),
        ledBrightness: vcc >= 2.2 ? Math.min(1, vcc / (c.voltageRating ?? 5)) : 0,
        statusLabelAr:
          c.category === 'seven_seg'
            ? `رقم ${c.digitValue ?? 8}`
            : c.category === 'eink_display'
            ? c.displayText || 'E-INK'
            : vcc >= 2.2 ? `${vcc.toFixed(1)}V ON` : 'منطفئ',
      });
    }
    // Audio
    case 'buzzer_active':
    case 'buzzer_passive':
    case 'speaker': {
      const v =
        c.category === 'speaker'
          ? Math.abs(getV(c.uid, '1') - getV(c.uid, '2'))
          : Math.abs(getV(c.uid, 'pos') - getV(c.uid, 'neg'));
      const iA = v / Math.max(2, c.resistanceOhm ?? 160);
      return mk({
        voltageAcross: v,
        currentA: iA,
        powerW: v * iA,
        ledBrightness: v > 1.2 ? Math.min(1, v / 5) : 0,
        statusLabelAr: v > 1.2 ? (c.category === 'buzzer_passive' ? `نغمة ${c.frequencyHz ?? 2000}Hz` : `صوت ${formatSI(v * iA, 'W')}`) : 'صامت',
      });
    }
    // Motors & Drivers
    case 'bldc_motor': {
      const v = Math.max(Math.abs(getV(c.uid, 'U') - getV(c.uid, 'V')), Math.abs(getV(c.uid, 'V') - getV(c.uid, 'W')));
      const duty = (c.pwmDuty ?? 45) / 100;
      const rpm = v > 1 ? Math.round((v / (c.voltageRating ?? 12)) * 11000 * duty) : 0;
      return mk({ voltageAcross: v, rpm, statusLabelAr: rpm > 0 ? `${rpm} RPM` : 'متوقف' });
    }
    case 'esc_driver': {
      const vcc = getV(c.uid, 'VCC') - getV(c.uid, 'GND');
      return mk({ voltageAcross: Math.max(0, vcc), statusLabelAr: `خانق ${c.pwmDuty ?? 50}%` });
    }
    // Sensors (real dynamic readings!)
    case 'ldr':
    case 'ntc':
    case 'ptc': {
      const v = Math.abs(getV(c.uid, '1') - getV(c.uid, '2'));
      const reading = getSensorDisplayText(c);
      return mk({ voltageAcross: v, sensorReading: reading, statusLabelAr: reading });
    }
    case 'electret_mic': {
      const v = Math.abs(getV(c.uid, 'pos') - getV(c.uid, 'neg'));
      const reading = getSensorDisplayText(c);
      return mk({ voltageAcross: v, sensorReading: reading, statusLabelAr: reading });
    }
    case 'ds18b20':
    case 'dht_sensor':
    case 'mlx90614':
    case 'pir_sensor':
    case 'ultrasonic':
    case 'us_transducer':
    case 'gas_sensor':
    case 'smoke_sensor':
    case 'flame_sensor':
    case 'dust_sensor':
    case 'soil_moisture':
    case 'water_level':
    case 'water_flow':
    case 'pressure_sensor':
    case 'load_cell':
    case 'mpu6050':
    case 'angle_sensor':
    case 'piezo_vib':
    case 'color_sensor':
    case 'hall_sensor':
    case 'current_sensor':
    case 'pulse_sensor':
    case 'emg_ecg_sensor':
    case 'touch_sensor':
    case 'touch_keypad': {
      const vcc =
        c.category === 'piezo_vib'
          ? Math.abs(getV(c.uid, '1') - getV(c.uid, '2'))
          : getV(c.uid, 'VCC') - getV(c.uid, 'GND');
      const reading =
        c.category === 'current_sensor'
          ? formatSI(totalCurrentA, 'A')
          : c.category === 'color_sensor'
          ? `RGB ${c.rgbColor ?? '#22C55E'}`
          : c.category === 'touch_keypad'
          ? `لمس: ${c.keyPressed ?? '-'}`
          : getSensorDisplayText(c);
      return mk({
        voltageAcross: Math.max(0, vcc),
        sensorReading: reading,
        statusLabelAr: reading,
      });
    }
    // Control, Logic, Mixed-Signal, Audio Amp, Wireless & Memory
    case 'audio_amp':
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
    case 'rtc_ds3231':
    case 'eeprom_ic':
    case 'microsd_module':
    case 'bt_hc05':
    case 'rf_module': {
      const vcc = getV(c.uid, 'VCC') - getV(c.uid, 'GND');
      const statusLabelAr =
        c.category === 'opamp'
          ? `Gain ${c.value}×`
          : c.category === 'comparator'
          ? (getV(c.uid, 'IN') - getV(c.uid, 'GND') >= c.value ? 'OUT: HIGH' : 'OUT: LOW')
          : c.category === 'flip_flop'
          ? `Q = ${c.switchClosed ? 1 : 0}`
          : c.category === 'counter_ic'
          ? `CNT: ${c.digitValue ?? 0}`
          : c.category === 'analog_mux'
          ? `CH ${c.digitValue ?? 0}`
          : c.category === 'dac_ic'
          ? `${(((c.sensorLevel ?? 50) / 100) * 5).toFixed(2)}V`
          : c.category === 'adc_ic'
          ? `ADC: ${Math.round(Math.min(1, Math.max(0, vcc / 5)) * 1023)}`
          : c.category === 'bt_hc05' || c.category === 'rf_module'
          ? (c.wirelessConnected ? 'متصل ✓' : 'في الانتظار')
          : c.category === 'rtc_ds3231'
          ? new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
          : c.category === 'volt_supervisor'
          ? (vcc > 0.5 && vcc < c.value ? 'RESET!' : 'OK')
          : vcc >= 2 ? 'نشط ✓' : 'غير مغذى';
      return mk({
        voltageAcross: Math.max(0, vcc),
        status: c.category === 'volt_supervisor' && vcc > 0.5 && vcc < c.value ? 'warning' : 'normal',
        statusLabelAr,
      });
    }
    default:
      return null;
  }
}
