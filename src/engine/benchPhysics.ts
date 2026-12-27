import type { BoardComponent, ComponentCategory, ComponentTelemetry, FaultReport } from '../types';
import { getSolverFamily } from './pinMap';

export const BENCH_SOURCE_CATEGORIES = new Set<ComponentCategory>([
  'mb102_psu',
  'func_gen',
]);

export const BENCH_HARDWARE_CATEGORIES = new Set<ComponentCategory>([
  'breadboard_full',
  'breadboard_half',
  'breadboard_mini',
  'perfboard',
  'pcb_board',
  'ic_socket',
  'heatsink',
  'thermal_pad',
  'enclosure_box',
  'soldering_kit',
]);

export function getBenchSourceVoltage(c: BoardComponent): number {
  if (c.category === 'mb102_psu') {
    return c.variant === '3.3V' ? 3.3 : 5;
  }
  if (c.category === 'func_gen') {
    return Math.max(0.5, c.value || 5);
  }
  if (c.category === 'battery_holder') {
    return 0; // Passive holder until user attaches/sets voltage (or optional 1.5–9V rail)
  }
  return c.value;
}

export function stampBenchComponent(
  c: BoardComponent,
  pinKey: (uid: string, pinId: string) => string,
  findNet: (key: string) => string,
  stampG: (n1: string, n2: string, g: number) => void
): boolean {
  switch (c.category) {
    case 'relay_socket':
    case 'fuse_holder':
    case 'jumper_bundle':
    case 'alligator_clip':
    case 'usb_cable':
    case 'pin_header': {
      const closed = c.category === 'fuse_holder' ? c.switchClosed !== false : true;
      const r = Math.max(0.01, c.resistanceOhm ?? 0.05);
      stampG(findNet(pinKey(c.uid, '1')), findNet(pinKey(c.uid, '2')), closed ? 1 / r : 1e-8);
      return true;
    }
    case 'incandescent_bulb': {
      const r = Math.max(2, c.resistanceOhm ?? (c.variant === '6V' ? 24 : 60));
      stampG(findNet(pinKey(c.uid, '1')), findNet(pinKey(c.uid, '2')), 1 / r);
      return true;
    }
    case 'led_strip': {
      const r = Math.max(2, c.resistanceOhm ?? 10);
      stampG(findNet(pinKey(c.uid, 'pos')), findNet(pinKey(c.uid, 'neg')), 1 / r);
      return true;
    }
    case 'lamp_220v': {
      const r = Math.max(200, c.resistanceOhm ?? 1210);
      stampG(findNet(pinKey(c.uid, '1')), findNet(pinKey(c.uid, '2')), 1 / r);
      return true;
    }
    case 'heater_load': {
      const r = Math.max(1, c.resistanceOhm ?? c.value ?? 10);
      stampG(findNet(pinKey(c.uid, '1')), findNet(pinKey(c.uid, '2')), 1 / r);
      return true;
    }
    case 'electric_bell': {
      const r = Math.max(4, c.resistanceOhm ?? 24);
      stampG(findNet(pinKey(c.uid, 'pos')), findNet(pinKey(c.uid, 'neg')), 1 / r);
      return true;
    }
    case 'battery_holder': {
      const r = 0.08;
      stampG(findNet(pinKey(c.uid, 'pos')), findNet(pinKey(c.uid, 'neg')), 1 / r);
      return true;
    }
    case 'pe_cable':
      return true;
    default:
      return false;
  }
}

export function evaluateBenchTelemetry(
  c: BoardComponent,
  getV: (uid: string, pinId: string) => number,
  sourceI: Map<string, number>,
  _prevT: number,
  faults: FaultReport[]
): ComponentTelemetry | null {
  const family = getSolverFamily(c.category);
  const mk = (over: Partial<ComponentTelemetry>): ComponentTelemetry => ({
    uid: c.uid,
    voltageAcross: 0,
    currentA: 0,
    powerW: 0,
    tempC: 25,
    ledBrightness: 0,
    capacitorChargeV: 0,
    status: 'normal',
    statusLabelAr: 'جاهز',
    solverFamily: family,
    ...over,
  });

  switch (c.category) {
    case 'breadboard_full':
    case 'breadboard_half':
    case 'breadboard_mini':
      return mk({ statusLabelAr: `${c.pinCount ?? c.value} نقطة` });
    case 'perfboard':
      return mk({ statusLabelAr: c.variant ?? 'Perfboard' });
    case 'pcb_board':
      return mk({ statusLabelAr: c.variant ?? 'FR4 2L' });
    case 'ic_socket':
      return mk({ statusLabelAr: `DIP-${c.pinCount ?? 8}` });
    case 'heatsink':
      return mk({
        tempC: 25,
        statusLabelAr: `تبريد ${c.variant ?? 'TO-220'}`,
      });
    case 'thermal_pad':
      return mk({ statusLabelAr: c.variant ?? 'عازل حراري' });
    case 'enclosure_box':
      return mk({ statusLabelAr: c.variant ?? 'ABS IP65' });
    case 'soldering_kit': {
      const on = Boolean(c.solderingActive);
      const target = Math.max(180, Math.min(450, c.solderTempC ?? c.value ?? 350));
      return mk({
        tempC: on ? target : 25,
        powerW: on ? (c.powerRating ?? 60) : 0,
        status: on ? 'warning' : 'normal',
        statusLabelAr: on ? `تسخين ${target}°C` : 'مطفأة 25°C',
      });
    }
    case 'pe_cable':
      return mk({ statusLabelAr: 'تأريض 0.00V' });
    case 'relay_socket':
    case 'fuse_holder':
    case 'jumper_bundle':
    case 'alligator_clip':
    case 'usb_cable':
    case 'pin_header': {
      const closed = c.category === 'fuse_holder' ? c.switchClosed !== false : true;
      const v = Math.abs(getV(c.uid, '1') - getV(c.uid, '2'));
      const r = Math.max(0.01, c.resistanceOhm ?? 0.05);
      const i = closed ? v / r : 0;
      const maxI = c.currentRating ?? 3;
      const over = closed && i > maxI * 1.15;
      if (over) {
        faults.push({
          id: `bench-ovc-${c.uid}`,
          code: 'OVERCURRENT',
          severity: 'warning',
          componentUid: c.uid,
          componentLabel: c.code,
          titleAr: `سخونة ${c.nameAr} بسبب تيار مرتفع`,
          rootCauseAr: `التيار (${i.toFixed(2)}A) تجاوز تحمل الموصل (${maxI}A).`,
          mathFormulaAr: `I = ${i.toFixed(2)}A > ${maxI}A`,
          fixAr: 'استخدم موصلاً أو سلكاً بقدرة تيار أعلى.',
          physicalEffect: 'smoke',
          measuredI: i,
        });
      }
      return mk({
        voltageAcross: v,
        currentA: i,
        powerW: v * i,
        tempC: 25 + Math.min(120, v * i * 28),
        status: over ? 'warning' : 'normal',
        statusLabelAr: !closed ? 'مفتوح' : c.variant ? `${c.variant} · ${i.toFixed(2)}A` : `${i.toFixed(2)}A`,
      });
    }
    case 'battery_holder': {
      const v = Math.abs(getV(c.uid, 'pos') - getV(c.uid, 'neg'));
      return mk({
        voltageAcross: v,
        statusLabelAr: c.variant ?? '9V Clip',
      });
    }
    case 'mb102_psu': {
      const v = c.variant === '3.3V' ? 3.3 : 5;
      const i = Math.abs(sourceI.get(c.uid) ?? 0);
      const p = v * i;
      const over = i > (c.currentRating ?? 0.7) * 1.15;
      if (over) {
        faults.push({
          id: `mb102-ovc-${c.uid}`,
          code: 'OVERCURRENT',
          severity: 'critical',
          componentUid: c.uid,
          componentLabel: c.code,
          titleAr: 'تحميل زائد على وحدة MB102!',
          rootCauseAr: `التيار المسحوب (${i.toFixed(2)}A) يتجاوز حد 700mA.`,
          mathFormulaAr: `I = ${i.toFixed(2)}A > 0.7A`,
          fixAr: 'قلّل الحمل أو استخدم مزود قدرة مكتبي أعلى تياراً.',
          physicalEffect: 'smoke',
          measuredI: i,
        });
      }
      return mk({
        voltageAcross: v,
        currentA: i,
        powerW: p,
        tempC: 28 + Math.min(110, p * 18),
        status: over ? 'fault' : 'normal',
        statusLabelAr: `${v.toFixed(1)}V · ${(i * 1000).toFixed(0)}mA`,
      });
    }
    case 'func_gen': {
      const v = Math.max(0.5, c.value || 5);
      const i = Math.abs(sourceI.get(c.uid) ?? 0);
      const wf = c.waveform ?? 'sine';
      const f = c.frequencyHz ?? 1000;
      return mk({
        voltageAcross: v,
        currentA: i,
        powerW: v * i,
        statusLabelAr: `${wf === 'square' ? 'مربعة' : wf === 'triangle' ? 'مثلثة' : 'جيبية'} ${f >= 1000 ? `${(f / 1000).toFixed(1)}kHz` : `${f}Hz`}`,
      });
    }
    case 'incandescent_bulb': {
      const v = Math.abs(getV(c.uid, '1') - getV(c.uid, '2'));
      const r = Math.max(2, c.resistanceOhm ?? (c.variant === '6V' ? 24 : 60));
      const i = v / r;
      const p = v * i;
      const vRated = c.variant === '6V' ? 6 : 12;
      const over = v > vRated * 1.25;
      const br = Math.min(1, v / vRated);
      if (over) {
        faults.push({
          id: `bulb-ovv-${c.uid}`,
          code: 'OVERVOLTAGE',
          severity: 'critical',
          componentUid: c.uid,
          componentLabel: c.code,
          titleAr: `احتراق فتيلة اللمبة (${v.toFixed(1)}V > ${vRated}V)!`,
          rootCauseAr: `الجهد المطبق أعلى بكثير من جهد اللمبة الاسمي (${vRated}V).`,
          mathFormulaAr: `V = ${v.toFixed(1)}V > V_max (${vRated}V)`,
          fixAr: `استخدم تغذية ${vRated}V أو مقاومة خافضة للتيار.`,
          physicalEffect: 'burn',
          measuredV: v,
        });
      }
      return mk({
        voltageAcross: v,
        currentA: i,
        powerW: p,
        tempC: 25 + Math.min(240, p * 40),
        ledBrightness: br,
        status: over ? 'fault' : 'normal',
        statusLabelAr: over ? 'فتيلة محترقة!' : br > 0.15 ? `مضيئة ${(br * 100).toFixed(0)}%` : 'مطفأة',
      });
    }
    case 'led_strip': {
      const v = Math.abs(getV(c.uid, 'pos') - getV(c.uid, 'neg'));
      const r = Math.max(2, c.resistanceOhm ?? 10);
      const i = v / r;
      const p = v * i;
      const vRated = c.voltageRating ?? 12;
      const over = v > vRated * 1.2;
      const br = Math.min(1, Math.max(0, (v - 6) / (vRated - 6)));
      if (over) {
        faults.push({
          id: `strip-ovv-${c.uid}`,
          code: 'OVERVOLTAGE',
          severity: 'critical',
          componentUid: c.uid,
          componentLabel: c.code,
          titleAr: `تلف شريط الليدات (${v.toFixed(1)}V)!`,
          rootCauseAr: `جهد التغذية (${v.toFixed(1)}V) أعلى من 12V المسموح بها.`,
          mathFormulaAr: `V = ${v.toFixed(1)}V > 12V`,
          fixAr: 'ثبّت الجهد على 12V DC عبر محول Buck أو منظم 7812.',
          physicalEffect: 'burn',
          measuredV: v,
        });
      }
      return mk({
        voltageAcross: v,
        currentA: i,
        powerW: p,
        tempC: 25 + Math.min(140, p * 4),
        ledBrightness: v > 6 ? br : 0,
        status: over ? 'fault' : 'normal',
        statusLabelAr: over ? 'جهد زائد!' : v > 6 ? `${p.toFixed(1)}W · مضيء` : 'مطفأ (<7V)',
      });
    }
    case 'lamp_220v': {
      const v = Math.abs(getV(c.uid, '1') - getV(c.uid, '2'));
      const r = Math.max(200, c.resistanceOhm ?? 1210);
      const i = v / r;
      const p = v * i;
      const br = Math.min(1, v / 220);
      return mk({
        voltageAcross: v,
        currentA: i,
        powerW: p,
        tempC: 25 + Math.min(200, p * 3.5),
        ledBrightness: br,
        status: v >= 100 ? 'warning' : 'normal',
        statusLabelAr: v >= 100 ? `220V نشط · ${p.toFixed(0)}W` : br > 0.03 ? 'جهد منخفض' : 'مطفأ',
      });
    }
    case 'heater_load': {
      const v = Math.abs(getV(c.uid, '1') - getV(c.uid, '2'));
      const r = Math.max(1, c.resistanceOhm ?? c.value ?? 10);
      const i = v / r;
      const p = v * i;
      const pMax = c.powerRating ?? 25;
      const over = p > pMax * 1.1;
      const tempC = 25 + Math.min(320, p * 8);
      if (over) {
        faults.push({
          id: `htr-ovp-${c.uid}`,
          code: 'OVERPOWER_THERMAL',
          severity: 'critical',
          componentUid: c.uid,
          componentLabel: c.code,
          titleAr: `تجاوز قدرة السخان (${p.toFixed(1)}W > ${pMax}W)!`,
          rootCauseAr: `القدرة المبددة (${p.toFixed(1)}W) أعلى من التحمل الاسمي.`,
          mathFormulaAr: `P = V²/R = ${p.toFixed(1)}W > ${pMax}W`,
          fixAr: 'ارفع قيمة المقاومة أو خفّض جهد المصدر.',
          physicalEffect: 'burn',
          measuredP: p,
        });
      }
      return mk({
        voltageAcross: v,
        currentA: i,
        powerW: p,
        tempC,
        ledBrightness: Math.min(1, p / pMax),
        status: over ? 'fault' : tempC > 95 ? 'warning' : 'normal',
        statusLabelAr: `${p.toFixed(1)}W · ${Math.round(tempC)}°C`,
      });
    }
    case 'electric_bell': {
      const v = Math.abs(getV(c.uid, 'pos') - getV(c.uid, 'neg'));
      const r = Math.max(4, c.resistanceOhm ?? 24);
      const i = v / r;
      const ringing = v >= 4;
      const over = v > (c.voltageRating ?? 12) * 1.25;
      return mk({
        voltageAcross: v,
        currentA: i,
        powerW: v * i,
        tempC: 25 + Math.min(110, v * i * 7),
        ledBrightness: ringing ? 1 : 0,
        status: over ? 'fault' : 'normal',
        statusLabelAr: over ? 'جهد زائد!' : ringing ? 'يرن الآن 🔔' : 'صامت',
      });
    }
    default:
      return null;
  }
}
