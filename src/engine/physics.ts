import type {
  BoardComponent,
  ComponentTelemetry,
  FaultReport,
  SimulationSnapshot,
  WireConnection,
} from '../types';
import { formatSI, getLocalPins, getSolverFamily } from './pinMap';
import {
  MEGA_SOURCE_CATEGORIES,
  getMegaSourceVoltage,
  stampMegaComponent,
  convergeMegaComponent,
  evaluateMegaTelemetry,
} from './megaPhysics';
import {
  BENCH_SOURCE_CATEGORIES,
  BENCH_HARDWARE_CATEGORIES,
  getBenchSourceVoltage,
  stampBenchComponent,
  evaluateBenchTelemetry,
} from './benchPhysics';

/** Disjoint-set (Union-Find) to merge pins connected by ideal wires into electrical nets. */
class UnionFind {
  parent = new Map<string, string>();

  add(k: string) {
    if (!this.parent.has(k)) this.parent.set(k, k);
  }

  find(k: string): string {
    this.add(k);
    let root = k;
    while (this.parent.get(root) !== root) {
      root = this.parent.get(root)!;
    }
    let curr = k;
    while (curr !== root) {
      const nxt = this.parent.get(curr)!;
      this.parent.set(curr, root);
      curr = nxt;
    }
    return root;
  }

  union(a: string, b: string) {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) this.parent.set(ra, rb);
  }
}

/** Solve A * x = b using Gaussian elimination with partial pivoting. */
function solveLinearSystem(A: number[][], b: number[]): number[] | null {
  const n = A.length;
  if (n === 0) return [];
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxAbs = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const val = Math.abs(M[r][col]);
      if (val > maxAbs) {
        maxAbs = val;
        pivotRow = r;
      }
    }
    if (maxAbs < 1e-12) {
      // Slightly regularize singular node (floating sub-circuit)
      M[col][col] += 1e-9;
    } else if (pivotRow !== col) {
      const tmp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = tmp;
    }

    const pivot = M[col][col];
    for (let c = col; c <= n; c++) M[col][c] /= pivot;

    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r][col];
      if (Math.abs(factor) < 1e-15) continue;
      for (let c = col; c <= n; c++) {
        M[r][c] -= factor * M[col][c];
      }
    }
  }

  return M.map((row) => (Number.isFinite(row[n]) ? row[n] : 0));
}

function pinKey(uid: string, pinId: string): string {
  return `${uid}::${pinId}`;
}

export interface SolveOptions {
  disasterMode: boolean;
  running: boolean;
  elapsedSec?: number;
  prevTemps?: Record<string, number>;
}

/**
 * Strict Physics & Consequence Engine.
 * Performs real Nodal Analysis (MNA) across all wired nodes, handles DC sources,
 * AC mains + transformer + bridge rectifier + smoothing cap ripple + voltage regulator,
 * detects short circuits, reverse polarity, missing resistors, thermal overload,
 * blown fuses, missing AC fuse/ground, and produces quantified Arabic incident reports.
 */
export function simulateCircuit(
  components: BoardComponent[],
  wires: WireConnection[],
  opts: SolveOptions
): SimulationSnapshot {
  const { disasterMode, running, prevTemps = {}, elapsedSec = 0 } = opts;
  const compMap = new Map<string, BoardComponent>();
  components.forEach((c) => compMap.set(c.uid, c));

  const faults: FaultReport[] = [];
  const telemetry: Record<string, ComponentTelemetry> = {};
  const wireCurrents: Record<string, number> = {};

  // Default idle telemetry
  for (const c of components) {
    telemetry[c.uid] = {
      uid: c.uid,
      voltageAcross: 0,
      currentA: 0,
      powerW: 0,
      tempC: prevTemps[c.uid] ?? 25,
      ledBrightness: 0,
      capacitorChargeV: 0,
      status: c.damage?.burned || c.damage?.exploded || c.damage?.fuseBlown ? 'damaged' : 'idle',
      statusLabelAr: c.damage?.exploded
        ? 'منفجر'
        : c.damage?.burned
        ? 'محترق'
        : c.damage?.fuseBlown
        ? 'فيوز منصهر'
        : 'جاهز',
    };
  }

  // Empty board check
  const sources = components.filter(
    (c) =>
      c.category === 'source' ||
      MEGA_SOURCE_CATEGORIES.has(c.category) ||
      BENCH_SOURCE_CATEGORIES.has(c.category)
  );
  const acSources = components.filter((c) => c.category === 'ac_mains');
  const hasPowerSource = sources.length > 0 || acSources.length > 0;

  if (!hasPowerSource) {
    return {
      running,
      disasterMode,
      nodeCount: 0,
      totalCurrentA: 0,
      totalPowerW: 0,
      supplyVoltageV: 0,
      hasGroundRef: components.some((c) => c.category === 'ground'),
      hasPowerSource: false,
      faults: components.length > 0 ? [{
        id: 'no-source',
        code: 'OPEN_CIRCUIT',
        severity: 'warning',
        componentLabel: 'اللوحة',
        titleAr: 'لا يوجد مصدر طاقة في الدائرة',
        rootCauseAr: 'أضف بطارية DC أو مصدر كهرباء AC لبدء التحليل الفيزيائي.',
        mathFormulaAr: 'V_supply = 0V ⇒ I = 0A',
        fixAr: 'افتح مكتبة المكونات وأضف بطارية (9V أو 5V) أو افتح دائرة جاهزة.',
        physicalEffect: 'none',
      }] : [],
      telemetry,
      wireCurrents,
      timestamp: Date.now(),
      summaryAr: components.length === 0 ? 'ابدأ ببطارية لتكوين دائرتك الأولى' : 'الدائرة بلا مصدر تغذية',
      safeToStart: false,
    };
  }

  // Build Union-Find nets from wires
  const uf = new UnionFind();
  for (const c of components) {
    for (const p of getLocalPins(c.category)) {
      uf.add(pinKey(c.uid, p.id));
    }
  }
  const activeWires = wires.filter(
    (w) => compMap.has(w.fromCompUid) && compMap.has(w.toCompUid)
  );
  for (const w of activeWires) {
    uf.union(pinKey(w.fromCompUid, w.fromPinId), pinKey(w.toCompUid, w.toPinId));
  }

  // Check AC Mains Safety (Fuse & Protective Earth Ground)
  const hasHighVoltageAC = acSources.some((a) => a.value >= 100);
  const fuses = components.filter((c) => c.category === 'fuse' && !c.damage?.fuseBlown);
  const transformers = components.filter((c) => c.category === 'transformer');
  const bridges = components.filter((c) => c.category === 'bridge');
  const grounds = components.filter(
    (c) => c.category === 'ground' || c.category === 'pe_earth' || c.category === 'pe_cable'
  );

  if (hasHighVoltageAC) {
    // Check PE connection on high voltage AC source
    for (const ac of acSources.filter((a) => a.value >= 100)) {
      const peConnected = activeWires.some(
        (w) =>
          (w.fromCompUid === ac.uid && w.fromPinId === 'PE') ||
          (w.toCompUid === ac.uid && w.toPinId === 'PE')
      );
      if (!peConnected) {
        faults.push({
          id: `missing-pe-${ac.uid}`,
          code: 'MISSING_GROUND',
          severity: 'warning',
          componentUid: ac.uid,
          componentLabel: ac.code,
          titleAr: 'غياب التأريض الأرضي (PE) على مدخل 220V',
          rootCauseAr: 'طرف الحماية الأرضية PE غير موصل بالأرض مما يرفع خطر الصعق الكهربائي عند تلف العزل.',
          mathFormulaAr: 'V_touch > 50V (خطر قاتل بدون PE)',
          fixAr: 'وصّل طرف PE في مصدر الكهرباء المنزلية بالأرضي GND/PE.',
          physicalEffect: 'shock_warning',
        });
      }

      // Check fuse in series on AC line L or N
      const lNet = uf.find(pinKey(ac.uid, 'L'));
      const nNet = uf.find(pinKey(ac.uid, 'N'));
      const hasFuseOnAC = fuses.some((f) => {
        const f1 = uf.find(pinKey(f.uid, '1'));
        const f2 = uf.find(pinKey(f.uid, '2'));
        return f1 === lNet || f2 === lNet || f1 === nNet || f2 === nNet;
      });
      if (!hasFuseOnAC) {
        faults.push({
          id: `missing-fuse-${ac.uid}`,
          code: 'MISSING_FUSE',
          severity: 'critical',
          componentUid: ac.uid,
          componentLabel: ac.code,
          titleAr: 'خطر حريق: لا يوجد فيوز حماية على دخل 220V AC',
          rootCauseAr: 'مدخل التيار المتردد موصل مباشرة بدون فيوز يقطع التيار عند حدوث قصر أو حمل زائد.',
          mathFormulaAr: 'I_short = V_rms / Z_line → >50A (خطر حريق فوري)',
          fixAr: 'ركّب فيوز حماية (1A–2A) على التوالي مع الطرف الحي L قبل المحول.',
          physicalEffect: 'shock_warning',
        });
      }

      // Check direct AC 220V to low-voltage DC components without transformer!
      const AC_SAFE_CATS = new Set([
        'transformer',
        'fuse',
        'thermal_breaker',
        'fuse_holder',
        'switch',
        'push_button',
        'slide_switch',
        'rotary_switch',
        'limit_switch',
        'estop_switch',
        'reed_switch',
        'ground',
        'pe_earth',
        'pe_cable',
        'ac_mains',
        'lamp_220v',
        'heater_load',
        'electric_bell',
        'jumper_wire',
        'jumper_bundle',
        'alligator_clip',
        'pin_header',
        'relay',
        'relay_socket',
        'contactor',
        'ssr',
        'optotriac',
        'emi_filter',
        'ac_line_filter',
        'ac_dimmer',
        'triac',
        'diac',
        'mov_varistor',
        'voltmeter',
        'ammeter',
        'ohmmeter',
        'multimeter',
        'oscilloscope',
      ]);
      const primaryNets = new Set([lNet, nNet]);
      const directDcBad = components.filter((c) => {
        if (AC_SAFE_CATS.has(c.category)) return false;
        const pins = getLocalPins(c.category);
        return pins.some((p) => primaryNets.has(uf.find(pinKey(c.uid, p.id))));
      });
      for (const bad of directDcBad) {
        faults.push({
          id: `ac-on-dc-${bad.uid}`,
          code: 'AC_ON_DC_PART',
          severity: 'critical',
          componentUid: bad.uid,
          componentLabel: bad.code,
          titleAr: `كارثة: جهد 220V AC مباشر على ${bad.nameAr}`,
          rootCauseAr: 'تم توصيل عنصر جهد منخفض مباشرة بالشبكة المنزلية دون محول خافض عازل.',
          mathFormulaAr: `V_peak = ${Math.round(ac.value * Math.SQRT2)}V ≫ rating (${bad.voltageRating ?? 16}V)`,
          fixAr: 'ضع محول خافض معزول (220V→12V/15V) بين مدخل AC وبقية الدائرة.',
          physicalEffect: 'explode',
          measuredV: Math.round(ac.value * Math.SQRT2),
        });
      }
    }
  }

  // Synthesize virtual DC power source entries from AC -> Transformer -> Bridge Rectifier chains
  interface VirtualDCSource {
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

  const virtualSources: VirtualDCSource[] = [];

  for (const s of sources) {
    virtualSources.push({
      id: s.uid,
      label: s.code,
      posNet: uf.find(pinKey(s.uid, 'pos')),
      negNet: uf.find(pinKey(s.uid, 'neg')),
      voltageV:
        s.category === 'source'
          ? s.value
          : BENCH_SOURCE_CATEGORIES.has(s.category)
          ? getBenchSourceVoltage(s)
          : getMegaSourceVoltage(s),
      rInt: s.resistanceOhm ?? 0.4,
      maxCurrentA: s.currentRating ?? 2.0,
      isRectified: false,
      rippleBaseV: 0,
      ownerUid: s.uid,
    });
  }

  // Detect AC -> (Fuse/Switch) -> Transformer -> Bridge Rectifier
  const acNetVoltage = new Map<string, number>();
  for (const ac of acSources) {
    acNetVoltage.set(uf.find(pinKey(ac.uid, 'L')), ac.value);
    acNetVoltage.set(uf.find(pinKey(ac.uid, 'N')), 0);
  }

  // Unified pass-through conductor descriptor (intact fuses, closed switches, jumpers, tiny resistors)
  interface PassEdge {
    comp: BoardComponent;
    n1: string;
    n2: string;
    r: number;
    label: string;
    isFuse: boolean;
  }

  const getPassThroughEdge = (c: BoardComponent): PassEdge | null => {
    if (c.damage?.burned || c.damage?.exploded || c.damage?.fuseBlown) return null;
    if (c.category === 'fuse') {
      return {
        comp: c,
        n1: uf.find(pinKey(c.uid, '1')),
        n2: uf.find(pinKey(c.uid, '2')),
        r: Math.max(0.05, c.resistanceOhm ?? 0.1),
        label: `FUSE(${c.currentRating ?? 1}A)`,
        isFuse: true,
      };
    }
    if (c.category === 'thermal_breaker' && c.switchClosed !== false) {
      return {
        comp: c,
        n1: uf.find(pinKey(c.uid, '1')),
        n2: uf.find(pinKey(c.uid, '2')),
        r: 0.06,
        label: `BREAKER(${c.currentRating ?? 1}A)`,
        isFuse: true,
      };
    }
    if (c.category === 'switch' && c.switchClosed !== false) {
      return {
        comp: c,
        n1: uf.find(pinKey(c.uid, '1')),
        n2: uf.find(pinKey(c.uid, '2')),
        r: 0.02,
        label: 'SW(ON)',
        isFuse: false,
      };
    }
    if (c.category === 'push_button') {
      const closed = c.variant === 'NC' ? c.switchClosed === false : Boolean(c.switchClosed);
      return closed
        ? {
            comp: c,
            n1: uf.find(pinKey(c.uid, '1')),
            n2: uf.find(pinKey(c.uid, '2')),
            r: 0.04,
            label: 'BTN(ON)',
            isFuse: false,
          }
        : null;
    }
    if (c.category === 'estop_switch' && c.switchClosed !== false) {
      return {
        comp: c,
        n1: uf.find(pinKey(c.uid, '1')),
        n2: uf.find(pinKey(c.uid, '2')),
        r: 0.04,
        label: 'ESTOP(ON)',
        isFuse: false,
      };
    }
    if (
      (c.category === 'limit_switch' || c.category === 'reed_switch' || c.category === 'tilt_sensor') &&
      c.switchClosed
    ) {
      return {
        comp: c,
        n1: uf.find(pinKey(c.uid, '1')),
        n2: uf.find(pinKey(c.uid, '2')),
        r: 0.04,
        label: `${c.code}(ON)`,
        isFuse: false,
      };
    }
    if (c.category === 'slide_switch' || c.category === 'rotary_switch') {
      const pos = c.switchPos ?? 1;
      return {
        comp: c,
        n1: uf.find(pinKey(c.uid, pos % 2 === 1 ? '1' : '3')),
        n2: uf.find(pinKey(c.uid, 'wiper')),
        r: 0.04,
        label: `${c.code}(ON)`,
        isFuse: false,
      };
    }
    if (
      ['jumper_wire', 'jumper_bundle', 'alligator_clip', 'usb_cable', 'pin_header', 'fuse_holder'].includes(
        c.category
      )
    ) {
      return {
        comp: c,
        n1: uf.find(pinKey(c.uid, '1')),
        n2: uf.find(pinKey(c.uid, '2')),
        r: 0.02,
        label: c.code,
        isFuse: false,
      };
    }
    if (c.category === 'resistor' && c.value < 2) {
      return {
        comp: c,
        n1: uf.find(pinKey(c.uid, '1')),
        n2: uf.find(pinKey(c.uid, '2')),
        r: Math.max(0.05, c.value),
        label: `${c.code}(${c.valueLabel})`,
        isFuse: false,
      };
    }
    return null;
  };

  const passEdges: PassEdge[] = [];
  for (const c of components) {
    const e = getPassThroughEdge(c);
    if (e) passEdges.push(e);
  }

  // BFS shortest low-resistance path between two electrical nets (for exact short-circuit node tracing)
  const findShortPath = (startNet: string, endNet: string): PassEdge[] | null => {
    if (startNet === endNet) return [];
    const adj = new Map<string, Array<{ next: string; edge: PassEdge }>>();
    for (const e of passEdges) {
      if (e.n1 === e.n2) continue;
      if (!adj.has(e.n1)) adj.set(e.n1, []);
      if (!adj.has(e.n2)) adj.set(e.n2, []);
      adj.get(e.n1)!.push({ next: e.n2, edge: e });
      adj.get(e.n2)!.push({ next: e.n1, edge: e });
    }
    const visited = new Set<string>([startNet]);
    const queue: Array<{ net: string; path: PassEdge[] }> = [{ net: startNet, path: [] }];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      const neighbors = adj.get(cur.net) ?? [];
      for (const { next, edge } of neighbors) {
        if (visited.has(next)) continue;
        const nextPath = [...cur.path, edge];
        if (next === endNet) return nextPath;
        visited.add(next);
        queue.push({ net: next, path: nextPath });
      }
    }
    return null;
  };

  // Propagate across intact fuses, closed switches, and jumpers for AC secondary tracing
  const acUF = new UnionFind();
  for (const c of components) {
    for (const p of getLocalPins(c.category)) acUF.add(pinKey(c.uid, p.id));
  }
  for (const w of activeWires) acUF.union(pinKey(w.fromCompUid, w.fromPinId), pinKey(w.toCompUid, w.toPinId));
  for (const e of passEdges) {
    acUF.union(e.n1, e.n2);
  }

  // Track AC short-circuit & RMS load telemetry so DC pass never overwrites it with 0 µA
  let totalCurrentA = 0;
  let totalPowerW = 0;
  let primaryVoltageV = virtualSources[0]?.voltageV ?? acSources[0]?.value ?? 0;

  const acShortOverride = new Map<
    string,
    { v: number; i: number; p: number; statusLabel: string; chainStr: string; isFuse: boolean }
  >();
  const acShortNets = new Set<string>();
  const acShortCompUids = new Set<string>();
  const acRmsCurrentOverride = new Map<string, { v: number; i: number; p: number }>();

  for (const ac of acSources) {
    const lNet = uf.find(pinKey(ac.uid, 'L'));
    const nNet = uf.find(pinKey(ac.uid, 'N'));
    const shortPath = findShortPath(lNet, nNet);
    if (shortPath !== null) {
      const zLine = ac.value >= 100 ? 0.5 : 0.15;
      const rPath = shortPath.reduce((acc, e) => acc + e.r, 0);
      const rTotal = Math.max(0.05, zLine + rPath);
      const iShort = ac.value / rTotal;
      const pShort = ac.value * iShort;
      const chainParts = ['L', ...shortPath.map((e) => e.label), 'N'];
      const chainStr = chainParts.join(' -> ');

      primaryVoltageV = Math.max(primaryVoltageV, ac.value);
      totalCurrentA += iShort;
      totalPowerW += pShort;

      acShortCompUids.add(ac.uid);
      acShortNets.add(lNet);
      acShortNets.add(nNet);
      shortPath.forEach((e) => {
        acShortCompUids.add(e.comp.uid);
        acShortNets.add(e.n1);
        acShortNets.add(e.n2);
      });

      const fuseEdge = shortPath.find((e) => e.isFuse);
      acShortOverride.set(ac.uid, {
        v: ac.value,
        i: iShort,
        p: pShort,
        statusLabel: `قصر! ${formatSI(iShort, 'A')}`,
        chainStr,
        isFuse: false,
      });

      if (fuseEdge) {
        const fc = fuseEdge.comp;
        const rFuse = fuseEdge.r;
        const vFuse = Math.min(ac.value, iShort * rFuse);
        const pFuse = iShort * iShort * rFuse;
        acShortOverride.set(fc.uid, {
          v: vFuse,
          i: iShort,
          p: pFuse,
          statusLabel: `انصهار! ${formatSI(iShort, 'A')}`,
          chainStr,
          isFuse: true,
        });
        faults.push({
          id: `ac-fuse-short-${fc.uid}`,
          code: 'FUSE_BLOWN',
          severity: 'critical',
          componentUid: fc.uid,
          componentLabel: fc.code,
          titleAr: `انصهار فوري للفيوز (${fc.code}) بسبب قصر AC: ${chainStr}`,
          rootCauseAr: `مسار القصر المباشر (${chainStr}) بدون حمل رفع التيار إلى ${formatSI(iShort, 'A')} وهو أضعاف سعة الفيوز (${fc.currentRating ?? 1}A) مما يصهر السلك الداخلي فوراً لحماية المصدر.`,
          mathFormulaAr: `I_short = ${ac.value}V / ${rTotal.toFixed(2)}Ω = ${formatSI(iShort, 'A')} ≫ I_rated (${fc.currentRating ?? 1}A)`,
          fixAr: 'افتح المفتاح أو أضف حملاً مناسباً بين L و N ثم استبدل الفيوز المنصهر.',
          physicalEffect: 'blow_fuse',
          measuredV: ac.value,
          measuredI: iShort,
          measuredP: pShort,
          ratedLimit: `${fc.currentRating ?? 1}A`,
        });
      }

      // Always report the direct AC short circuit with the exact chain on the AC source
      faults.push({
        id: `ac-short-${ac.uid}`,
        code: 'SHORT_CIRCUIT',
        severity: 'critical',
        componentUid: ac.uid,
        componentLabel: ac.code,
        titleAr: `قصر دائرة مباشر (AC Short Circuit): ${chainStr}`,
        rootCauseAr: fuseEdge
          ? `تم قفل المسار مباشرة من L إلى N بدون حمل عبر (${chainStr}). سيتعرض الفيوز (${fuseEdge.comp.code}) للانصهار الفوري.`
          : `تم توصيل L مباشرة إلى N بدون أي حمل أو فيوز حماية (${chainStr})! خطر حريق وانفجار فوري.`,
        mathFormulaAr: `I_short = ${ac.value}V / ${rTotal.toFixed(2)}Ω = ${formatSI(iShort, 'A')} · P = ${formatSI(pShort, 'W')}`,
        fixAr: 'افصل المسار المباشر بين L و N وضع حملاً مناسباً (مصباح 220V أو محول خافض) مع فيوز حماية.',
        physicalEffect: fuseEdge ? 'spark' : 'explode',
        measuredV: ac.value,
        measuredI: iShort,
        measuredP: pShort,
      });

      // Mark every switch/conductor along the short path as carrying I_short and faulted
      for (const e of shortPath) {
        if (e === fuseEdge) continue;
        const vDrop = Math.min(ac.value, iShort * e.r);
        const pLoss = iShort * iShort * e.r;
        acShortOverride.set(e.comp.uid, {
          v: vDrop,
          i: iShort,
          p: pLoss,
          statusLabel: `قصر! ${formatSI(iShort, 'A')}`,
          chainStr,
          isFuse: e.isFuse,
        });
        if (!fuseEdge && (e.comp.category === 'switch' || e.comp.category === 'push_button')) {
          faults.push({
            id: `ac-sw-burn-${e.comp.uid}`,
            code: 'SHORT_CIRCUIT',
            severity: 'critical',
            componentUid: e.comp.uid,
            componentLabel: e.comp.code,
            titleAr: `احتراق تلامس المفتاح (${e.comp.code}) بسبب قصر: ${chainStr}`,
            rootCauseAr: `مرور تيار القصر (${formatSI(iShort, 'A')}) عبر المفتاح بدون فيوز يحرق التلامسات الداخلية فوراً.`,
            mathFormulaAr: `I_short = ${formatSI(iShort, 'A')} · P = ${formatSI(pLoss, 'W')}`,
            fixAr: 'افتح المفتاح وأضف فيوز حماية وحملاً في المسار.',
            physicalEffect: 'burn',
            measuredV: ac.value,
            measuredI: iShort,
            measuredP: pLoss,
          });
        }
      }
    }
  }

  for (const tr of transformers) {
    const p1 = acUF.find(pinKey(tr.uid, 'P1'));
    const p2 = acUF.find(pinKey(tr.uid, 'P2'));
    let vPri = 0;
    for (const ac of acSources) {
      const l = acUF.find(pinKey(ac.uid, 'L'));
      const n = acUF.find(pinKey(ac.uid, 'N'));
      if ((p1 === l && p2 === n) || (p1 === n && p2 === l)) {
        vPri = ac.value;
      }
    }
    if (vPri > 0) {
      const vSecRms = vPri / (tr.turnsRatio ?? 18.33);
      telemetry[tr.uid] = {
        ...telemetry[tr.uid],
        voltageAcross: vSecRms,
        status: 'normal',
        statusLabelAr: `خرج ${vSecRms.toFixed(1)}V~`,
      };
      // Check if bridge rectifier is attached to secondary
      const s1 = acUF.find(pinKey(tr.uid, 'S1'));
      const s2 = acUF.find(pinKey(tr.uid, 'S2'));
      for (const br of bridges) {
        const b1 = acUF.find(pinKey(br.uid, 'AC1'));
        const b2 = acUF.find(pinKey(br.uid, 'AC2'));
        if ((b1 === s1 && b2 === s2) || (b1 === s2 && b2 === s1)) {
          const vPeak = Math.max(0, vSecRms * Math.SQRT2 - (br.forwardVoltage ?? 1.4));
          virtualSources.push({
            id: `bridge-${br.uid}`,
            label: `${tr.code}→${br.code}`,
            posNet: uf.find(pinKey(br.uid, 'pos')),
            negNet: uf.find(pinKey(br.uid, 'neg')),
            voltageV: vPeak,
            rInt: 0.45,
            maxCurrentA: Math.min(tr.currentRating ?? 2, br.currentRating ?? 5),
            isRectified: true,
            rippleBaseV: vPeak * 0.9,
            ownerUid: br.uid,
          });
          telemetry[br.uid] = {
            ...telemetry[br.uid],
            voltageAcross: vPeak,
            status: 'normal',
            statusLabelAr: `توحيد ${vPeak.toFixed(1)}V`,
          };
        }
      }
    } else {
      telemetry[tr.uid] = {
        ...telemetry[tr.uid],
        statusLabelAr: 'دخل مفصول',
      };
    }
  }

  // Also direct low-voltage AC -> Bridge
  for (const ac of acSources) {
    if (ac.value > 48) continue;
    const l = acUF.find(pinKey(ac.uid, 'L'));
    const n = acUF.find(pinKey(ac.uid, 'N'));
    for (const br of bridges) {
      const b1 = acUF.find(pinKey(br.uid, 'AC1'));
      const b2 = acUF.find(pinKey(br.uid, 'AC2'));
      if ((b1 === l && b2 === n) || (b1 === n && b2 === l)) {
        const vPeak = Math.max(0, ac.value * Math.SQRT2 - (br.forwardVoltage ?? 1.4));
        virtualSources.push({
          id: `bridge-ac-${br.uid}`,
          label: `${ac.code}→${br.code}`,
          posNet: uf.find(pinKey(br.uid, 'pos')),
          negNet: uf.find(pinKey(br.uid, 'neg')),
          voltageV: vPeak,
          rInt: 0.45,
          maxCurrentA: Math.min(ac.currentRating ?? 2, br.currentRating ?? 5),
          isRectified: true,
          rippleBaseV: vPeak * 0.9,
          ownerUid: br.uid,
        });
      }
    }
  }

  // Handle Voltage Regulators as regulated secondary sources (if IN/GND powered properly)
  // We'll first run Pass 1 MNA on the primary DC sources, check regulator inputs, then include regulators in Pass 2!
  const netSet = new Set<string>();
  for (const w of activeWires) {
    netSet.add(uf.find(pinKey(w.fromCompUid, w.fromPinId)));
    netSet.add(uf.find(pinKey(w.toCompUid, w.toPinId)));
  }

  // Determine ground reference net
  let refNet: string | null = null;
  if (grounds.length > 0) {
    refNet = uf.find(pinKey(grounds[0].uid, 'gnd'));
  } else if (virtualSources.length > 0) {
    refNet = virtualSources[0].negNet;
  }

  // Check if two batteries or bridge pins are dead-shorted by wires OR closed switches/fuses
  for (const vs of virtualSources) {
    const dcShortPath = findShortPath(vs.posNet, vs.negNet);
    if (vs.posNet === vs.negNet || dcShortPath !== null) {
      const pathEdges = dcShortPath ?? [];
      const rPath = pathEdges.reduce((acc, e) => acc + e.r, 0);
      const rTot = Math.max(0.05, vs.rInt + rPath);
      const iShort = vs.voltageV / rTot;
      const pShort = vs.voltageV * iShort;
      const chainStr = ['+', ...pathEdges.map((e) => e.label), '−'].join(' -> ');
      const fuseEdge = pathEdges.find((e) => e.isFuse);

      if (fuseEdge) {
        const fc = fuseEdge.comp;
        acShortOverride.set(fc.uid, {
          v: Math.min(vs.voltageV, iShort * fuseEdge.r),
          i: iShort,
          p: iShort * iShort * fuseEdge.r,
          statusLabel: `انصهار! ${formatSI(iShort, 'A')}`,
          chainStr,
          isFuse: true,
        });
        faults.push({
          id: `dc-fuse-short-${fc.uid}`,
          code: 'FUSE_BLOWN',
          severity: 'critical',
          componentUid: fc.uid,
          componentLabel: fc.code,
          titleAr: `انصهار فوري للفيوز (${fc.code}) بسبب قصر DC: ${chainStr}`,
          rootCauseAr: `التيار الناتج عن القصر (${formatSI(iShort, 'A')}) تجاوز سعة الفيوز (${fc.currentRating ?? 1}A).`,
          mathFormulaAr: `I = ${vs.voltageV.toFixed(1)}V / ${rTot.toFixed(2)}Ω = ${formatSI(iShort, 'A')}`,
          fixAr: 'أزل مسار القصر ثم استبدل الفيوز.',
          physicalEffect: 'blow_fuse',
          measuredV: vs.voltageV,
          measuredI: iShort,
          measuredP: pShort,
          ratedLimit: `${fc.currentRating ?? 1}A`,
        });
      }

      acShortCompUids.add(vs.ownerUid);
      acShortNets.add(vs.posNet);
      acShortNets.add(vs.negNet);
      pathEdges.forEach((e) => {
        acShortCompUids.add(e.comp.uid);
        acShortNets.add(e.n1);
        acShortNets.add(e.n2);
      });

      faults.push({
        id: `direct-short-${vs.id}`,
        code: 'SHORT_CIRCUIT',
        severity: 'critical',
        componentUid: vs.ownerUid,
        componentLabel: vs.label,
        titleAr: `قصر دائرة مباشر (Short Circuit): ${chainStr}`,
        rootCauseAr: `تم توصيل القطب الموجب (+) مباشرة بالسالب (−) دون أي حمل يحد التيار (${chainStr}).`,
        mathFormulaAr: `I = V / R_total = ${vs.voltageV.toFixed(1)}V / ${rTot.toFixed(2)}Ω = ${iShort.toFixed(1)}A`,
        fixAr: 'افصل السلك أو افتح المفتاح الذي يجمع الموجب مع السالب وضع حملاً مناسباً.',
        physicalEffect: 'spark',
        measuredV: vs.voltageV,
        measuredI: iShort,
        measuredP: pShort,
      });
    }
  }

  // Helper to solve a nodal network given current list of active DC sources
  const runMNAPass = (
    activeSources: VirtualDCSource[],
    diodeOn: Set<string>,
    bjtOn: Set<string>,
    extraSources: VirtualDCSource[] = []
  ) => {
    const allSources = [...activeSources, ...extraSources].filter((s) => s.posNet !== s.negNet);
    const activeNets = Array.from(netSet).filter((n) => n !== refNet);
    const netIdx = new Map<string, number>();
    activeNets.forEach((n, i) => netIdx.set(n, i));

    const N = activeNets.length;
    const M = allSources.length;
    const dim = N + M;
    if (dim === 0 || !refNet) {
      return { nodeV: new Map<string, number>(), sourceI: new Map<string, number>() };
    }

    const A: number[][] = Array.from({ length: dim }, () => Array(dim).fill(0));
    const b: number[] = Array(dim).fill(0);

    const stampG = (n1: string, n2: string, g: number) => {
      if (n1 === n2) return;
      const i1 = netIdx.get(n1);
      const i2 = netIdx.get(n2);
      if (i1 !== undefined) A[i1][i1] += g;
      if (i2 !== undefined) A[i2][i2] += g;
      if (i1 !== undefined && i2 !== undefined) {
        A[i1][i2] -= g;
        A[i2][i1] -= g;
      }
    };

    const stampI = (nFrom: string, nTo: string, current: number) => {
      const iFrom = netIdx.get(nFrom);
      const iTo = netIdx.get(nTo);
      if (iFrom !== undefined) b[iFrom] -= current;
      if (iTo !== undefined) b[iTo] += current;
    };

    // Tiny bleed conductance to prevent floating singularities
    for (let i = 0; i < N; i++) A[i][i] += 1e-8;

    for (const c of components) {
      if (c.damage?.burned || c.damage?.exploded) continue;

      if (c.category === 'resistor') {
        const n1 = uf.find(pinKey(c.uid, '1'));
        const n2 = uf.find(pinKey(c.uid, '2'));
        stampG(n1, n2, 1 / Math.max(0.05, c.value));
      } else if (c.category === 'potentiometer') {
        const r = Math.max(0.05, Math.min(0.95, c.potRatio ?? 0.5));
        const r1 = Math.max(5, c.value * r);
        const r2 = Math.max(5, c.value * (1 - r));
        const n1 = uf.find(pinKey(c.uid, '1'));
        const nw = uf.find(pinKey(c.uid, 'wiper'));
        const n3 = uf.find(pinKey(c.uid, '3'));
        stampG(n1, nw, 1 / r1);
        stampG(nw, n3, 1 / r2);
      } else if (c.category === 'inductor') {
        const n1 = uf.find(pinKey(c.uid, '1'));
        const n2 = uf.find(pinKey(c.uid, '2'));
        stampG(n1, n2, 1 / Math.max(0.05, c.resistanceOhm ?? 0.5));
      } else if (c.category === 'fuse' && !c.damage?.fuseBlown) {
        const n1 = uf.find(pinKey(c.uid, '1'));
        const n2 = uf.find(pinKey(c.uid, '2'));
        stampG(n1, n2, 1 / Math.max(0.02, c.resistanceOhm ?? 0.1));
      } else if (c.category === 'switch' && c.switchClosed !== false) {
        const n1 = uf.find(pinKey(c.uid, '1'));
        const n2 = uf.find(pinKey(c.uid, '2'));
        stampG(n1, n2, 1 / 0.02);
      } else if (c.category === 'capacitor') {
        // DC steady state leakage + ESR check; very small conductance keeps cap nodes well-conditioned
        const n1 = uf.find(pinKey(c.uid, 'pos'));
        const n2 = uf.find(pinKey(c.uid, 'neg'));
        stampG(n1, n2, 1e-6);
      } else if (c.category === 'led') {
        const na = uf.find(pinKey(c.uid, 'anode'));
        const nk = uf.find(pinKey(c.uid, 'cathode'));
        if (diodeOn.has(c.uid)) {
          const vf = c.forwardVoltage ?? 2.0;
          const rDyn = 12; // Realistic LED dynamic resistance
          stampG(na, nk, 1 / rDyn);
          stampI(nk, na, vf / rDyn);
        } else {
          stampG(na, nk, 1e-7);
        }
      } else if (c.category === 'diode') {
        const na = uf.find(pinKey(c.uid, 'anode'));
        const nk = uf.find(pinKey(c.uid, 'cathode'));
        if (diodeOn.has(c.uid)) {
          const vf = c.forwardVoltage ?? 0.7;
          const rDyn = 1.2;
          stampG(na, nk, 1 / rDyn);
          stampI(nk, na, vf / rDyn);
        } else {
          stampG(na, nk, 1e-7);
        }
      } else if (c.category === 'zener') {
        const na = uf.find(pinKey(c.uid, 'anode'));
        const nk = uf.find(pinKey(c.uid, 'cathode'));
        if (diodeOn.has(c.uid)) {
          const vf = c.forwardVoltage ?? 0.7;
          stampG(na, nk, 1 / 1.5);
          stampI(nk, na, vf / 1.5);
        } else if (diodeOn.has(`rev:${c.uid}`)) {
          const vz = c.zenerVoltage ?? 5.1;
          stampG(nk, na, 1 / 2.5);
          stampI(na, nk, vz / 2.5);
        } else {
          stampG(na, nk, 1e-7);
        }
      } else if (c.category === 'bjt' || c.category === 'mosfet') {
        const ctrl = uf.find(pinKey(c.uid, c.category === 'bjt' ? 'B' : 'G'));
        const dOrC = uf.find(pinKey(c.uid, c.category === 'bjt' ? 'C' : 'D'));
        const eOrS = uf.find(pinKey(c.uid, c.category === 'bjt' ? 'E' : 'S'));
        stampG(ctrl, eOrS, c.category === 'bjt' ? 1 / 2200 : 1e-7);
        if (bjtOn.has(c.uid)) {
          const rOn = c.category === 'mosfet' ? Math.max(0.05, c.resistanceOhm ?? 0.05) : 1.5;
          stampG(dOrC, eOrS, 1 / rOn);
        } else {
          stampG(dOrC, eOrS, 1e-7);
        }
      } else if (c.category === 'relay') {
        const c1 = uf.find(pinKey(c.uid, 'COIL1'));
        const c2 = uf.find(pinKey(c.uid, 'COIL2'));
        stampG(c1, c2, 1 / (c.resistanceOhm ?? 70));
        if (bjtOn.has(c.uid)) {
          stampG(uf.find(pinKey(c.uid, 'COM')), uf.find(pinKey(c.uid, 'NO')), 1 / 0.05);
        }
      } else if (c.category === 'logic' || c.category === 'timer' || c.category === 'mcu' || c.category === 'sensor') {
        const vcc = uf.find(pinKey(c.uid, 'VCC'));
        const gnd = uf.find(pinKey(c.uid, 'GND'));
        stampG(vcc, gnd, 1 / 1200);
      } else if (
        c.category === 'dc_motor' ||
        c.category === 'water_pump' ||
        c.category === 'dc_fan' ||
        c.category === 'solenoid' ||
        c.category === 'peltier'
      ) {
        const n1 = uf.find(pinKey(c.uid, 'pos'));
        const n2 = uf.find(pinKey(c.uid, 'neg'));
        const baseR =
          c.resistanceOhm ??
          (c.category === 'peltier'
            ? 2.8
            : c.category === 'solenoid'
            ? 14
            : c.category === 'dc_fan'
            ? 45
            : c.category === 'water_pump'
            ? 18
            : 12);
        const loadFactor = Math.max(0.45, 1.15 - ((c.motorLoadPct ?? 30) / 150) * 0.65);
        stampG(n1, n2, 1 / Math.max(1.2, baseR * loadFactor));
      } else if (c.category === 'servo') {
        stampG(uf.find(pinKey(c.uid, 'VCC')), uf.find(pinKey(c.uid, 'GND')), 1 / 38);
      } else if (c.category === 'stepper') {
        stampG(uf.find(pinKey(c.uid, 'A1')), uf.find(pinKey(c.uid, 'A2')), 1 / (c.resistanceOhm ?? 22));
        stampG(uf.find(pinKey(c.uid, 'B1')), uf.find(pinKey(c.uid, 'B2')), 1 / (c.resistanceOhm ?? 22));
      } else if (c.category === 'supercap') {
        stampG(uf.find(pinKey(c.uid, 'pos')), uf.find(pinKey(c.uid, 'neg')), 1e-5);
      } else if (c.category === 'toroid' || c.category === 'emi_filter') {
        stampG(uf.find(pinKey(c.uid, '1')), uf.find(pinKey(c.uid, '2')), 1 / Math.max(0.05, c.resistanceOhm ?? 0.25));
      } else if (c.category === 'crystal' || c.category === 'resonator') {
        stampG(uf.find(pinKey(c.uid, '1')), uf.find(pinKey(c.uid, '2')), 1e-5);
      } else if (c.category === 'ssr' || c.category === 'optotriac') {
        stampG(uf.find(pinKey(c.uid, 'IN+')), uf.find(pinKey(c.uid, 'IN-')), 1 / 330);
        if (bjtOn.has(c.uid) || c.triggerActive) {
          stampG(uf.find(pinKey(c.uid, 'L1')), uf.find(pinKey(c.uid, 'L2')), 1 / 0.12);
        }
      } else if (c.category === 'thermal_timer') {
        stampG(uf.find(pinKey(c.uid, 'VCC')), uf.find(pinKey(c.uid, 'GND')), 1 / 850);
        if (bjtOn.has(c.uid)) {
          stampG(uf.find(pinKey(c.uid, 'VCC')), uf.find(pinKey(c.uid, 'OUT')), 1 / 0.15);
        }
      } else if (c.category === 'tp4056' || c.category === 'bms' || c.category === 'buck_boost' || c.category === 'cc_source') {
        stampG(uf.find(pinKey(c.uid, 'IN+')), uf.find(pinKey(c.uid, 'IN-')), 1 / 120);
      } else if (c.category === 'led_matrix' || c.category === 'led_bar' || c.category === 'oled_display' || c.category === 'tft_display') {
        const rLoad = c.category === 'led_matrix' ? 65 : c.category === 'tft_display' ? 95 : c.category === 'led_bar' ? 120 : 250;
        stampG(uf.find(pinKey(c.uid, 'VCC')), uf.find(pinKey(c.uid, 'GND')), 1 / rLoad);
      } else if (c.category === 'laser_diode') {
        const na = uf.find(pinKey(c.uid, 'pos'));
        const nk = uf.find(pinKey(c.uid, 'neg'));
        if (diodeOn.has(c.uid)) {
          const vf = c.forwardVoltage ?? 2.2;
          stampG(na, nk, 1 / 8);
          stampI(nk, na, vf / 8);
        } else {
          stampG(na, nk, 1e-7);
        }
      } else if (c.category === 'keypad_4x4' || c.category === 'ir_receiver') {
        stampG(uf.find(pinKey(c.uid, 'VCC')), uf.find(pinKey(c.uid, 'GND')), 1 / 1500);
      } else if (c.category === 'joystick' || c.category === 'rotary_encoder') {
        stampG(uf.find(pinKey(c.uid, 'VCC')), uf.find(pinKey(c.uid, 'GND')), 1 / 1000);
      } else if (c.category === 'h_bridge' || c.category === 'stepper_driver') {
        stampG(uf.find(pinKey(c.uid, 'VCC')), uf.find(pinKey(c.uid, 'GND')), 1 / 280);
      } else {
        stampMegaComponent(c, pinKey, (k) => uf.find(k), stampG, stampI, diodeOn, bjtOn);
        stampBenchComponent(c, pinKey, (k) => uf.find(k), stampG);
      }
    }

    // Stamp voltage sources with internal series resistance
    allSources.forEach((vs, k) => {
      const row = N + k;
      const iPos = netIdx.get(vs.posNet);
      const iNeg = netIdx.get(vs.negNet);
      if (iPos !== undefined) {
        A[iPos][row] += 1;
        A[row][iPos] += 1;
      }
      if (iNeg !== undefined) {
        A[iNeg][row] -= 1;
        A[row][iNeg] -= 1;
      }
      A[row][row] -= Math.max(0.05, vs.rInt);
      b[row] = vs.voltageV;
    });

    const sol = solveLinearSystem(A, b);
    const nodeV = new Map<string, number>();
    if (refNet) nodeV.set(refNet, 0);
    const sourceI = new Map<string, number>();

    if (sol) {
      activeNets.forEach((n, i) => nodeV.set(n, sol[i]));
      allSources.forEach((vs, k) => sourceI.set(vs.id, -sol[N + k]));
    }

    return { nodeV, sourceI };
  };

  // Iterative solution to converge diodes, LEDs, Zeners, BJTs, MOSFETs, and Regulators
  const diodeOn = new Set<string>();
  const bjtOn = new Set<string>();
  const regSources: VirtualDCSource[] = [];

  let nodeV = new Map<string, number>();
  let sourceI = new Map<string, number>();

  for (let iter = 0; iter < 8; iter++) {
    const res = runMNAPass(virtualSources, diodeOn, bjtOn, regSources);
    nodeV = res.nodeV;
    sourceI = res.sourceI;

    const getV = (uid: string, pinId: string) => nodeV.get(uf.find(pinKey(uid, pinId))) ?? 0;

    let changed = false;
    regSources.length = 0;

    for (const c of components) {
      if (c.damage?.burned || c.damage?.exploded) continue;
      if (c.category === 'led') {
        const vd = getV(c.uid, 'anode') - getV(c.uid, 'cathode');
        const shouldOn = vd >= (c.forwardVoltage ?? 2.0) - 0.12;
        if (shouldOn !== diodeOn.has(c.uid)) {
          shouldOn ? diodeOn.add(c.uid) : diodeOn.delete(c.uid);
          changed = true;
        }
      } else if (c.category === 'diode') {
        const vd = getV(c.uid, 'anode') - getV(c.uid, 'cathode');
        const shouldOn = vd >= (c.forwardVoltage ?? 0.7) - 0.08;
        if (shouldOn !== diodeOn.has(c.uid)) {
          shouldOn ? diodeOn.add(c.uid) : diodeOn.delete(c.uid);
          changed = true;
        }
      } else if (c.category === 'zener') {
        const vd = getV(c.uid, 'anode') - getV(c.uid, 'cathode');
        const fwd = vd >= (c.forwardVoltage ?? 0.7) - 0.08;
        const rev = -vd >= (c.zenerVoltage ?? 5.1) - 0.1;
        if (fwd !== diodeOn.has(c.uid)) {
          fwd ? diodeOn.add(c.uid) : diodeOn.delete(c.uid);
          changed = true;
        }
        if (rev !== diodeOn.has(`rev:${c.uid}`)) {
          rev ? diodeOn.add(`rev:${c.uid}`) : diodeOn.delete(`rev:${c.uid}`);
          changed = true;
        }
      } else if (c.category === 'bjt' || c.category === 'mosfet') {
        const vCtrl =
          getV(c.uid, c.category === 'bjt' ? 'B' : 'G') -
          getV(c.uid, c.category === 'bjt' ? 'E' : 'S');
        const threshold = c.category === 'bjt' ? 0.65 : 2.2;
        const on = vCtrl >= threshold;
        if (on !== bjtOn.has(c.uid)) {
          on ? bjtOn.add(c.uid) : bjtOn.delete(c.uid);
          changed = true;
        }
      } else if (c.category === 'relay') {
        const vc = Math.abs(getV(c.uid, 'COIL1') - getV(c.uid, 'COIL2'));
        const on = vc >= (c.voltageRating ?? 5) * 0.72;
        if (on !== bjtOn.has(c.uid)) {
          on ? bjtOn.add(c.uid) : bjtOn.delete(c.uid);
          changed = true;
        }
      } else if (c.category === 'regulator') {
        const vIn = getV(c.uid, 'IN') - getV(c.uid, 'GND');
        const vTarget = c.vOut ?? c.value;
        const drop = c.dropoutV ?? 2.0;
        if (vIn > 0.5) {
          const outV = vIn >= vTarget + drop ? vTarget : Math.max(0, vIn - drop);
          regSources.push({
            id: `reg-${c.uid}`,
            label: c.code,
            posNet: uf.find(pinKey(c.uid, 'OUT')),
            negNet: uf.find(pinKey(c.uid, 'GND')),
            voltageV: outV,
            rInt: 0.12,
            maxCurrentA: c.currentRating ?? 1.5,
            isRectified: false,
            rippleBaseV: 0,
            ownerUid: c.uid,
          });
        }
      } else if (c.category === 'buck_boost') {
        const vIn = getV(c.uid, 'IN+') - getV(c.uid, 'IN-');
        const target = c.vOut ?? c.value;
        if (vIn > 1.8) {
          const outV = c.buckMode === 'boost' ? Math.max(vIn, target) : Math.min(vIn, target);
          regSources.push({
            id: `reg-${c.uid}`,
            label: c.code,
            posNet: uf.find(pinKey(c.uid, 'OUT+')),
            negNet: uf.find(pinKey(c.uid, 'OUT-')),
            voltageV: outV,
            rInt: 0.18,
            maxCurrentA: c.currentRating ?? 3.0,
            isRectified: false,
            rippleBaseV: 0,
            ownerUid: c.uid,
          });
        }
      } else if (c.category === 'tp4056') {
        const vIn = getV(c.uid, 'IN+') - getV(c.uid, 'IN-');
        if (vIn >= 4.2 && vIn <= 6.2) {
          regSources.push({
            id: `reg-${c.uid}`,
            label: c.code,
            posNet: uf.find(pinKey(c.uid, 'OUT+')),
            negNet: uf.find(pinKey(c.uid, 'OUT-')),
            voltageV: 4.2,
            rInt: 0.45,
            maxCurrentA: c.currentRating ?? 1.0,
            isRectified: false,
            rippleBaseV: 0,
            ownerUid: c.uid,
          });
        }
      } else if (c.category === 'bms') {
        const vIn = getV(c.uid, 'IN+') - getV(c.uid, 'IN-');
        const cells = c.bmsSeries ?? 1;
        const maxV = cells * 4.25;
        const safePass = vIn >= cells * 2.5 && vIn <= maxV + 0.5;
        if (safePass) {
          regSources.push({
            id: `reg-${c.uid}`,
            label: c.code,
            posNet: uf.find(pinKey(c.uid, 'OUT+')),
            negNet: uf.find(pinKey(c.uid, 'OUT-')),
            voltageV: vIn,
            rInt: 0.15,
            maxCurrentA: c.currentRating ?? 4.0,
            isRectified: false,
            rippleBaseV: 0,
            ownerUid: c.uid,
          });
        }
      } else if (c.category === 'cc_source') {
        const vIn = getV(c.uid, 'IN+') - getV(c.uid, 'IN-');
        if (vIn > 2.5) {
          regSources.push({
            id: `reg-${c.uid}`,
            label: c.code,
            posNet: uf.find(pinKey(c.uid, 'OUT+')),
            negNet: uf.find(pinKey(c.uid, 'OUT-')),
            voltageV: Math.max(0, vIn - 1.25),
            rInt: 0.5,
            maxCurrentA: c.targetCurrentA ?? c.currentRating ?? 0.35,
            isRectified: false,
            rippleBaseV: 0,
            ownerUid: c.uid,
          });
        }
      } else if (c.category === 'h_bridge') {
        const vIn = getV(c.uid, 'VCC') - getV(c.uid, 'GND');
        const dir = c.hBridgeDir ?? 'FWD';
        const duty = Math.max(0, Math.min(1, (c.pwmDuty ?? 75) / 100));
        if (vIn > 2.0 && dir !== 'BRAKE') {
          const vOut = (vIn - 1.2) * duty;
          regSources.push({
            id: `reg-${c.uid}`,
            label: c.code,
            posNet: uf.find(pinKey(c.uid, dir === 'FWD' ? 'OUT1' : 'OUT2')),
            negNet: uf.find(pinKey(c.uid, dir === 'FWD' ? 'OUT2' : 'OUT1')),
            voltageV: Math.max(0, vOut),
            rInt: 0.4,
            maxCurrentA: c.currentRating ?? 2.0,
            isRectified: false,
            rippleBaseV: 0,
            ownerUid: c.uid,
          });
        }
      } else if (c.category === 'ssr' || c.category === 'optotriac') {
        const vCtl = Math.abs(getV(c.uid, 'IN+') - getV(c.uid, 'IN-'));
        const on = vCtl >= 2.2 || Boolean(c.triggerActive);
        if (on !== bjtOn.has(c.uid)) {
          on ? bjtOn.add(c.uid) : bjtOn.delete(c.uid);
          changed = true;
        }
      } else if (c.category === 'thermal_timer') {
        const vIn = getV(c.uid, 'VCC') - getV(c.uid, 'GND');
        const tripped = prevTemps[c.uid] !== undefined && prevTemps[c.uid] >= (c.tripTempC ?? 65);
        const on = vIn >= 3.0 && !tripped;
        if (on !== bjtOn.has(c.uid)) {
          on ? bjtOn.add(c.uid) : bjtOn.delete(c.uid);
          changed = true;
        }
      } else if (c.category === 'laser_diode') {
        const vd = getV(c.uid, 'pos') - getV(c.uid, 'neg');
        const shouldOn = vd >= (c.forwardVoltage ?? 2.2) - 0.1;
        if (shouldOn !== diodeOn.has(c.uid)) {
          shouldOn ? diodeOn.add(c.uid) : diodeOn.delete(c.uid);
          changed = true;
        }
      } else {
        if (convergeMegaComponent(c, getV, pinKey, (k) => uf.find(k), diodeOn, bjtOn, regSources)) {
          changed = true;
        }
      }
    }

    if (!changed && iter >= 2) break;
  }

  // Final pass ensuring regulator outputs settle completely
  const finalRes = runMNAPass(virtualSources, diodeOn, bjtOn, regSources);
  nodeV = finalRes.nodeV;
  sourceI = finalRes.sourceI;
  const getV = (uid: string, pinId: string) => nodeV.get(uf.find(pinKey(uid, pinId))) ?? 0;

  // Dedicated AC RMS MNA pass for non-shorted AC mains circuits (e.g. 220V~ -> Fuse -> SW -> Lamp/Heater -> N)
  for (const ac of acSources) {
    if (acShortCompUids.has(ac.uid)) continue;
    const lNet = uf.find(pinKey(ac.uid, 'L'));
    const nNet = uf.find(pinKey(ac.uid, 'N'));
    if (lNet === nNet) continue;

    const acNets = Array.from(netSet).filter((n) => n !== nNet);
    const acIdx = new Map<string, number>();
    acNets.forEach((n, i) => acIdx.set(n, i));
    const Na = acNets.length;
    if (Na === 0) continue;

    const dimA = Na + 1;
    const AA: number[][] = Array.from({ length: dimA }, () => Array(dimA).fill(0));
    const bb: number[] = Array(dimA).fill(0);
    for (let i = 0; i < Na; i++) AA[i][i] += 1e-8;

    const stampAcG = (n1: string, n2: string, g: number) => {
      if (n1 === n2) return;
      const i1 = acIdx.get(n1);
      const i2 = acIdx.get(n2);
      if (i1 !== undefined) AA[i1][i1] += g;
      if (i2 !== undefined) AA[i2][i2] += g;
      if (i1 !== undefined && i2 !== undefined) {
        AA[i1][i2] -= g;
        AA[i2][i1] -= g;
      }
    };

    for (const e of passEdges) {
      stampAcG(e.n1, e.n2, 1 / Math.max(0.02, e.r));
    }
    for (const c of components) {
      if (c.damage?.burned || c.damage?.exploded || c.damage?.fuseBlown) continue;
      if (c.category === 'resistor') {
        stampAcG(uf.find(pinKey(c.uid, '1')), uf.find(pinKey(c.uid, '2')), 1 / Math.max(0.05, c.value));
      } else if (c.category === 'lamp_220v') {
        const rLamp = Math.max(20, (220 * 220) / Math.max(5, c.powerRating ?? 60));
        stampAcG(uf.find(pinKey(c.uid, '1')), uf.find(pinKey(c.uid, '2')), 1 / rLamp);
      } else if (c.category === 'heater_load') {
        stampAcG(
          uf.find(pinKey(c.uid, '1')),
          uf.find(pinKey(c.uid, '2')),
          1 / Math.max(2, c.resistanceOhm ?? c.value ?? 50)
        );
      } else if (c.category === 'incandescent_bulb') {
        stampAcG(uf.find(pinKey(c.uid, '1')), uf.find(pinKey(c.uid, '2')), 1 / Math.max(4, c.resistanceOhm ?? 24));
      } else if (c.category === 'transformer') {
        stampAcG(uf.find(pinKey(c.uid, 'P1')), uf.find(pinKey(c.uid, 'P2')), 1 / 450);
      }
    }

    const iL = acIdx.get(lNet);
    if (iL !== undefined) {
      AA[iL][Na] += 1;
      AA[Na][iL] += 1;
    }
    AA[Na][Na] -= ac.value >= 100 ? 0.5 : 0.15;
    bb[Na] = ac.value;

    const acSol = solveLinearSystem(AA, bb);
    if (acSol) {
      const iAcSrc = Math.abs(-acSol[Na]);
      if (iAcSrc > 0.0005) {
        acRmsCurrentOverride.set(ac.uid, { v: ac.value, i: iAcSrc, p: ac.value * iAcSrc });
        primaryVoltageV = Math.max(primaryVoltageV, ac.value);
        totalCurrentA += iAcSrc;
        totalPowerW += ac.value * iAcSrc;
      }
      const getAcV = (n: string) => {
        if (n === nNet) return 0;
        const idx = acIdx.get(n);
        return idx !== undefined ? acSol[idx] : 0;
      };
      for (const e of passEdges) {
        const dv = Math.abs(getAcV(e.n1) - getAcV(e.n2));
        const ie = dv / Math.max(0.02, e.r);
        if (ie > 0.0005) {
          acRmsCurrentOverride.set(e.comp.uid, { v: dv, i: ie, p: dv * ie });
        }
      }
    }
  }

  // Evaluate smoothing capacitors across rectified outputs for ripple calculation
  const totalCapFByNetPair = new Map<string, number>();
  for (const c of components) {
    if (c.category === 'capacitor' && !c.damage?.exploded) {
      const k = `${uf.find(pinKey(c.uid, 'pos'))}|${uf.find(pinKey(c.uid, 'neg'))}`;
      totalCapFByNetPair.set(k, (totalCapFByNetPair.get(k) ?? 0) + c.value);
    }
  }

  // Compute component telemetry & strict physical fault checks (totals already seeded by AC short/RMS passes)
  for (const c of components) {
    const prevT = prevTemps[c.uid] ?? 25;
    let vAcross = 0;
    let iA = 0;
    let pW = 0;
    let ledBrightness = 0;
    let capV = 0;
    let rippleVpp: number | undefined;
    let status: ComponentTelemetry['status'] = 'normal';
    let statusLabelAr = 'يعمل طبيعياً';
    let noteAr: string | undefined;

    if (c.damage?.exploded) {
      telemetry[c.uid] = {
        uid: c.uid, voltageAcross: 0, currentA: 0, powerW: 0, tempC: Math.max(prevT, 120),
        ledBrightness: 0, capacitorChargeV: 0, status: 'damaged', statusLabelAr: 'منفجر',
      };
      continue;
    }
    if (c.damage?.burned) {
      telemetry[c.uid] = {
        uid: c.uid, voltageAcross: 0, currentA: 0, powerW: 0, tempC: Math.max(prevT, 95),
        ledBrightness: 0, capacitorChargeV: 0, status: 'damaged', statusLabelAr: 'محترق',
      };
      continue;
    }
    if (c.damage?.fuseBlown) {
      telemetry[c.uid] = {
        uid: c.uid, voltageAcross: 0, currentA: 0, powerW: 0, tempC: 45,
        ledBrightness: 0, capacitorChargeV: 0, status: 'damaged', statusLabelAr: 'فيوز منصهر / تالف',
        noteAr: c.damage.causeAr,
      };
      faults.push({
        id: `blown-${c.uid}`,
        code: 'FUSE_BLOWN',
        severity: 'critical',
        componentUid: c.uid,
        componentLabel: c.code,
        titleAr: `انصهار فيوز الحماية (${c.code}) — مسار مقطوع`,
        rootCauseAr: c.damage.causeAr || 'تجاوز التيار المار الحد المقنن فانقطع السلك الداخلي لحماية الدائرة.',
        mathFormulaAr: `I_max = ${c.currentRating ?? 1}A`,
        fixAr: 'أزل سبب القصر أو الحمل الزائد ثم اضغط "استبدال/إصلاح التالف".',
        physicalEffect: 'blow_fuse',
      });
      continue;
    }

    if (c.category === 'source') {
      vAcross = c.value;
      iA = Math.abs(sourceI.get(c.uid) ?? 0);
      pW = vAcross * iA;
      totalCurrentA += iA;
      totalPowerW += pW;
      primaryVoltageV = Math.max(primaryVoltageV, vAcross);
      if (iA > (c.currentRating ?? 2) * 1.6) {
        status = 'fault';
        statusLabelAr = 'حمل زائد / قصر';
        faults.push({
          id: `overcurr-src-${c.uid}`,
          code: iA > (c.currentRating ?? 2) * 2.5 ? 'SHORT_CIRCUIT' : 'OVERCURRENT',
          severity: 'critical',
          componentUid: c.uid,
          componentLabel: c.code,
          titleAr: `تيار مفرط من المصدر ${c.code}`,
          rootCauseAr: `التيار المسحوب (${formatSI(iA, 'A')}) يتجاوز قدرة المصدر (${c.currentRating ?? 2}A).`,
          mathFormulaAr: `I = ${formatSI(iA, 'A')} · P = ${formatSI(pW, 'W')}`,
          fixAr: 'تحقق من وجود قصر دائرة أو أضف مقاومة للحد من التيار.',
          physicalEffect: 'spark',
          measuredV: vAcross,
          measuredI: iA,
          measuredP: pW,
          ratedLimit: `${c.currentRating ?? 2}A`,
        });
      } else {
        statusLabelAr = iA > 0.0005 ? `${formatSI(iA, 'A')}` : 'مفتوح';
      }
    } else if (c.category === 'resistor') {
      vAcross = Math.abs(getV(c.uid, '1') - getV(c.uid, '2'));
      iA = vAcross / Math.max(0.05, c.value);
      pW = vAcross * iA;
      const pMax = c.powerRating ?? 0.25;
      if (pW > pMax) {
        status = 'fault';
        statusLabelAr = 'حرارة مفرطة!';
        faults.push({
          id: `overpwr-res-${c.uid}`,
          code: 'OVERPOWER_THERMAL',
          severity: 'critical',
          componentUid: c.uid,
          componentLabel: c.code,
          titleAr: `احتراق حراري في المقاومة ${c.valueLabel}`,
          rootCauseAr: `القدرة المبددة (${formatSI(pW, 'W')}) أعلى من قدرة تحمل المقاومة (${pMax}W).`,
          mathFormulaAr: `P = V² / R = ${vAcross.toFixed(2)}² / ${c.value} = ${formatSI(pW, 'W')} > ${pMax}W`,
          fixAr: `استبدلها بمقاومة أكبر قيمةً أو بقدرة لا تقل عن ${(pW * 2).toFixed(2)}W.`,
          physicalEffect: 'smoke',
          measuredV: vAcross,
          measuredI: iA,
          measuredP: pW,
          ratedLimit: `${pMax}W`,
        });
      } else if (pW > pMax * 0.72) {
        status = 'warning';
        statusLabelAr = 'ساخنة';
      } else {
        statusLabelAr = pW > 0.0001 ? formatSI(pW, 'W') : 'خامل';
      }
    } else if (c.category === 'fuse') {
      const ovShort = acShortOverride.get(c.uid);
      const ovRms = acRmsCurrentOverride.get(c.uid);
      if (ovShort) {
        vAcross = ovShort.v;
        iA = ovShort.i;
        pW = ovShort.p;
        status = 'fault';
        statusLabelAr = ovShort.statusLabel;
        noteAr = ovShort.chainStr;
      } else {
        if (ovRms) {
          vAcross = ovRms.v;
          iA = ovRms.i;
          pW = ovRms.p;
        } else {
          vAcross = Math.abs(getV(c.uid, '1') - getV(c.uid, '2'));
          iA = vAcross / Math.max(0.02, c.resistanceOhm ?? 0.1);
          pW = vAcross * iA;
        }
        const iMax = c.currentRating ?? 1;
        if (iA > iMax * 1.15) {
          status = 'fault';
          statusLabelAr = `انصهار! (${formatSI(iA, 'A')})`;
          if (!faults.some((f) => f.componentUid === c.uid && f.code === 'FUSE_BLOWN')) {
            faults.push({
              id: `fuse-trip-${c.uid}`,
              code: 'FUSE_BLOWN',
              severity: 'critical',
              componentUid: c.uid,
              componentLabel: c.code,
              titleAr: `تجاوز تيار الفيوز ${c.code} — انصهار فوري`,
              rootCauseAr: `التيار المار (${formatSI(iA, 'A')}) تجاوز سعة الفيوز (${iMax}A).`,
              mathFormulaAr: `I = ${formatSI(iA, 'A')} > I_rated (${iMax}A)`,
              fixAr: 'افحص الدائرة بحثاً عن قصر أو حمل زائد قبل استبدال الفيوز.',
              physicalEffect: 'blow_fuse',
              measuredI: iA,
              ratedLimit: `${iMax}A`,
            });
          }
        } else {
          statusLabelAr = `سليم (${formatSI(iA, 'A')})`;
        }
      }
    } else if (c.category === 'led') {
      const vd = getV(c.uid, 'anode') - getV(c.uid, 'cathode');
      const vf = c.forwardVoltage ?? 2.0;
      const iMax = c.currentRating ?? 0.025;
      if (vd < -0.5) {
        status = 'blocked';
        statusLabelAr = 'قطبية معكوسة';
        if (Math.abs(vd) > (c.voltageRating ?? 5)) {
          status = 'fault';
          faults.push({
            id: `rev-led-${c.uid}`,
            code: 'REVERSE_POLARITY_LED',
            severity: 'critical',
            componentUid: c.uid,
            componentLabel: c.code,
            titleAr: `تلف LED بسبب جهد عكسي مفرط (${c.code})`,
            rootCauseAr: `الجهد العكسي (${Math.abs(vd).toFixed(1)}V) أعلى من أقصى جهد عكسي للثنائي (${c.voltageRating ?? 5}V).`,
            mathFormulaAr: `V_rev = ${Math.abs(vd).toFixed(1)}V > V_r(max) = ${c.voltageRating ?? 5}V`,
            fixAr: 'أدر الـ LED بزاوية 180° أو بدّل توصيل الأنود (+) مع الكاثود (−).',
            physicalEffect: 'burn',
            measuredV: Math.abs(vd),
          });
        } else {
          faults.push({
            id: `rev-led-info-${c.uid}`,
            code: 'REVERSE_POLARITY_LED',
            severity: 'warning',
            componentUid: c.uid,
            componentLabel: c.code,
            titleAr: `LED موصل بعكس القطبية (${c.code})`,
            rootCauseAr: 'الأنود (+) موصل بجهد أقل من الكاثود (−) لذلك لن يضيء.',
            mathFormulaAr: `V_AK = ${vd.toFixed(2)}V < V_f (${vf}V)`,
            fixAr: 'اعكس توصيل الطرفين الطويل (+) والقصير (−).',
            physicalEffect: 'none',
            measuredV: vd,
          });
        }
      } else if (diodeOn.has(c.uid)) {
        vAcross = vd;
        iA = Math.max(0, (vd - vf) / 12);
        pW = vAcross * iA;
        ledBrightness = Math.max(0.05, Math.min(1, iA / 0.018));

        // Check if LED has NO series current limiting resistor (excessive current)
        if (iA > iMax * 1.4) {
          status = 'fault';
          statusLabelAr = 'احتراق فوري!';
          ledBrightness = 1;
          faults.push({
            id: `led-no-res-${c.uid}`,
            code: 'LED_NO_RESISTOR',
            severity: 'critical',
            componentUid: c.uid,
            componentLabel: c.code,
            titleAr: `احتراق فوري للـ LED — بدون مقاومة تحجيم تيار!`,
            rootCauseAr: `التيار المار (${formatSI(iA, 'A')}) تجاوز أقصى تيار للـ LED (${Math.round(iMax * 1000)}mA).`,
            mathFormulaAr: `R_needed = (V_s − V_f) / 0.015A ≈ ${Math.round(Math.max(100, (primaryVoltageV - vf) / 0.015))}Ω`,
            fixAr: `أضف مقاومة على التوالي مع الـ LED بقيمة ${Math.round(Math.max(100, (primaryVoltageV - vf) / 0.015))}Ω (مثلاً 330Ω أو 470Ω).`,
            physicalEffect: 'burn',
            measuredV: vAcross,
            measuredI: iA,
            measuredP: pW,
            ratedLimit: `${Math.round(iMax * 1000)}mA`,
          });
        } else {
          statusLabelAr = `مضيء (${Math.round(iA * 1000)}mA)`;
        }
      } else {
        vAcross = vd;
        statusLabelAr = vd > 0.1 ? 'جهد غير كافٍ' : 'منطفئ';
      }
    } else if (c.category === 'capacitor') {
      const vp = getV(c.uid, 'pos');
      const vn = getV(c.uid, 'neg');
      const vDiff = vp - vn;
      vAcross = Math.abs(vDiff);
      capV = vDiff;
      const vRated = c.voltageRating ?? 16;

      // Compute ripple if attached to rectified bridge
      const pairKey = `${uf.find(pinKey(c.uid, 'pos'))}|${uf.find(pinKey(c.uid, 'neg'))}`;
      const cSum = totalCapFByNetPair.get(pairKey) ?? c.value;
      if (virtualSources.some((vs) => vs.isRectified && vs.posNet === uf.find(pinKey(c.uid, 'pos')))) {
        const acFreq = acSources[0]?.frequencyHz ?? 50;
        rippleVpp = Math.min(vAcross, Math.max(0.05, totalCurrentA / (2 * Math.max(1, acFreq) * Math.max(1e-6, cSum))));
        noteAr = `تموّج Ripple ≈ ${rippleVpp.toFixed(2)}Vpp`;
      }

      if (c.polarized && vDiff < -0.5) {
        status = 'fault';
        statusLabelAr = 'انتفاخ وانفجار!';
        faults.push({
          id: `rev-cap-${c.uid}`,
          code: 'REVERSE_POLARITY_CAP',
          severity: 'critical',
          componentUid: c.uid,
          componentLabel: c.code,
          titleAr: `كارثة: عكس قطبية مكثف إلكتروليتي (${c.valueLabel})!`,
          rootCauseAr: `القطب السالب (−) متصل بجهد أعلى بمقدار ${Math.abs(vDiff).toFixed(1)}V. يتحلل العازل الكيميائي ويتصاعد غاز الهيدروجين.`,
          mathFormulaAr: `V_cap = ${vDiff.toFixed(2)}V (المسموح ≥ 0V فقط)`,
          fixAr: 'أدر المكثف 180° بحيث يتصل الخط الأبيض (−) بالأرضي أو الجهد الأقل.',
          physicalEffect: 'explode',
          measuredV: vDiff,
          ratedLimit: `+${vRated}V max`,
        });
      } else if (vAcross > vRated * 1.05) {
        status = 'fault';
        statusLabelAr = 'تجاوز الجهد!';
        faults.push({
          id: `ov-cap-${c.uid}`,
          code: 'OVERVOLTAGE',
          severity: 'critical',
          componentUid: c.uid,
          componentLabel: c.code,
          titleAr: `انهيار عازل المكثف (${c.code}) بسبب جهد زائد`,
          rootCauseAr: `الجهد المطبق (${vAcross.toFixed(1)}V) تجاوز أقصى جهد للمكثف (${vRated}V).`,
          mathFormulaAr: `V = ${vAcross.toFixed(1)}V > V_rated = ${vRated}V`,
          fixAr: `استبدل المكثف بقيمة جهد لا تقل عن ${Math.ceil(vAcross * 1.5)}V.`,
          physicalEffect: 'bulge',
          measuredV: vAcross,
          ratedLimit: `${vRated}V`,
        });
      } else {
        statusLabelAr = vAcross > 0.2 ? `مشحون ${vAcross.toFixed(1)}V` : 'مفرّغ';
      }
    } else if (c.category === 'regulator') {
      const vIn = getV(c.uid, 'IN') - getV(c.uid, 'GND');
      const vOut = getV(c.uid, 'OUT') - getV(c.uid, 'GND');
      const iOut = Math.abs(sourceI.get(`reg-${c.uid}`) ?? 0);
      const vTarget = c.vOut ?? c.value;
      const drop = c.dropoutV ?? 2.0;

      vAcross = vOut;
      iA = iOut;
      pW = Math.max(0, (vIn - vOut) * iOut);

      if (vIn < -0.5) {
        status = 'fault';
        statusLabelAr = 'قطبية معكوسة!';
        faults.push({
          id: `rev-reg-${c.uid}`,
          code: 'REVERSE_POLARITY_IC',
          severity: 'critical',
          componentUid: c.uid,
          componentLabel: c.code,
          titleAr: `تلف فوري للمنظم ${c.code} بسبب عكس القطبية`,
          rootCauseAr: `جهد الدخل سلبي (${vIn.toFixed(1)}V) مما يُحرق الشريحة الداخلية للمنظم.`,
          mathFormulaAr: `V_IN = ${vIn.toFixed(1)}V < 0V`,
          fixAr: 'تأكد من توصيل IN بالموجب (+) وGND بالسالب (−).',
          physicalEffect: 'burn',
          measuredV: vIn,
        });
      } else if (vIn > (c.voltageRating ?? 35)) {
        status = 'fault';
        statusLabelAr = 'جهد دخل خطر!';
        faults.push({
          id: `ov-reg-${c.uid}`,
          code: 'OVERVOLTAGE',
          severity: 'critical',
          componentUid: c.uid,
          componentLabel: c.code,
          titleAr: `تجاوز جهد دخل المنظم ${c.code}`,
          rootCauseAr: `جهد الدخل (${vIn.toFixed(1)}V) أعلى من الحد الأقصى (${c.voltageRating ?? 35}V).`,
          mathFormulaAr: `V_IN = ${vIn.toFixed(1)}V > ${c.voltageRating ?? 35}V`,
          fixAr: 'اخفض جهد المحول أو استخدم منظم تقطيع عالي الجهد.',
          physicalEffect: 'smoke',
          measuredV: vIn,
        });
      } else if (vIn > 0.5 && vIn < vTarget + drop) {
        status = 'warning';
        statusLabelAr = `هبوط جهد (${vOut.toFixed(1)}V)`;
        faults.push({
          id: `drop-reg-${c.uid}`,
          code: 'REGULATOR_DROPOUT',
          severity: 'warning',
          componentUid: c.uid,
          componentLabel: c.code,
          titleAr: `جهد دخل غير كافٍ للمنظم ${c.code}`,
          rootCauseAr: `يحتاج المنظم إلى ${(vTarget + drop).toFixed(1)}V على الأقل لتثبيت الخرج عند ${vTarget}V.`,
          mathFormulaAr: `V_in (${vIn.toFixed(1)}V) < V_out (${vTarget}V) + V_drop (${drop}V)`,
          fixAr: `ارفع جهد الدخل إلى ${(vTarget + drop + 1).toFixed(0)}V أو أكثر.`,
          physicalEffect: 'none',
          measuredV: vIn,
        });
      } else if (pW > 2.5) {
        status = 'fault';
        statusLabelAr = `حرارة ${pW.toFixed(1)}W!`;
        faults.push({
          id: `heat-reg-${c.uid}`,
          code: 'OVERPOWER_THERMAL',
          severity: 'critical',
          componentUid: c.uid,
          componentLabel: c.code,
          titleAr: `سخونة مفرطة في المنظم ${c.code}`,
          rootCauseAr: `القدرة الحرارية (${pW.toFixed(2)}W) تستدعي مشتت ألومنيوم كبير أو تقليل فرق الجهد.`,
          mathFormulaAr: `P = (${vIn.toFixed(1)} − ${vOut.toFixed(1)}) × ${formatSI(iOut, 'A')} = ${pW.toFixed(2)}W`,
          fixAr: 'ركّب مشتت حرارة (Heatsink) أو اخفض جهد الدخل ليقترب من الخرج.',
          physicalEffect: 'smoke',
          measuredP: pW,
          measuredI: iOut,
        });
      } else {
        statusLabelAr = vIn > 0.5 ? `خرج ${vOut.toFixed(1)}V` : 'مفصول';
      }
    } else if (c.category === 'diode') {
      const vd = getV(c.uid, 'anode') - getV(c.uid, 'cathode');
      vAcross = vd;
      if (diodeOn.has(c.uid)) {
        iA = Math.max(0, (vd - (c.forwardVoltage ?? 0.7)) / 1.2);
        pW = Math.abs(vd * iA);
        statusLabelAr = `موصل (${formatSI(iA, 'A')})`;
      } else if (vd < -0.5) {
        status = 'blocked';
        statusLabelAr = 'مانع عكسياً';
      } else {
        statusLabelAr = 'خامل';
      }
    } else if (c.category === 'zener') {
      const vd = getV(c.uid, 'anode') - getV(c.uid, 'cathode');
      vAcross = vd;
      if (diodeOn.has(`rev:${c.uid}`)) {
        iA = Math.max(0, (-vd - (c.zenerVoltage ?? 5.1)) / 2.5);
        pW = Math.abs(vd * iA);
        statusLabelAr = `تثبيت ${(c.zenerVoltage ?? 5.1).toFixed(1)}V`;
      } else if (diodeOn.has(c.uid)) {
        iA = Math.max(0, (vd - 0.7) / 1.5);
        pW = Math.abs(vd * iA);
        statusLabelAr = 'انحياز أمامي';
      }
    } else if (c.category === 'potentiometer') {
      vAcross = Math.abs(getV(c.uid, '1') - getV(c.uid, '3'));
      const vw = getV(c.uid, 'wiper');
      iA = vAcross / Math.max(10, c.value);
      pW = vAcross * iA;
      statusLabelAr = `W=${vw.toFixed(1)}V`;
    } else if (c.category === 'switch') {
      const closed = c.switchClosed !== false;
      const ovShort = acShortOverride.get(c.uid);
      const ovRms = acRmsCurrentOverride.get(c.uid);
      if (ovShort) {
        vAcross = ovShort.v;
        iA = ovShort.i;
        pW = ovShort.p;
        status = 'fault';
        statusLabelAr = `مغلق (ON) · قصر! ${formatSI(iA, 'A')}`;
        noteAr = ovShort.chainStr;
      } else if (ovRms) {
        vAcross = ovRms.v;
        iA = ovRms.i;
        pW = ovRms.p;
        statusLabelAr = closed ? `مغلق (ON) · ${formatSI(iA, 'A')}` : 'مفتوح (OFF)';
      } else {
        vAcross = Math.abs(getV(c.uid, '1') - getV(c.uid, '2'));
        iA = closed ? vAcross / 0.02 : 0;
        statusLabelAr = closed ? 'مغلق (ON)' : 'مفتوح (OFF)';
      }
    } else if (c.category === 'bjt' || c.category === 'mosfet') {
      const on = bjtOn.has(c.uid);
      vAcross = Math.abs(
        getV(c.uid, c.category === 'bjt' ? 'C' : 'D') -
        getV(c.uid, c.category === 'bjt' ? 'E' : 'S')
      );
      const rOn = c.category === 'mosfet' ? Math.max(0.05, c.resistanceOhm ?? 0.05) : 1.5;
      iA = on ? vAcross / rOn : 0;
      pW = vAcross * iA;
      statusLabelAr = on ? 'موصل (SAT)' : 'مقطوع (OFF)';
    } else if (c.category === 'logic' || c.category === 'timer' || c.category === 'mcu') {
      const vcc = getV(c.uid, 'VCC') - getV(c.uid, 'GND');
      vAcross = vcc;
      if (vcc < -0.5) {
        status = 'fault';
        statusLabelAr = 'قطبية IC معكوسة!';
        faults.push({
          id: `rev-ic-${c.uid}`,
          code: 'REVERSE_POLARITY_IC',
          severity: 'critical',
          componentUid: c.uid,
          componentLabel: c.code,
          titleAr: `تدمير الشريحة ${c.code} بعكس قطبية التغذية!`,
          rootCauseAr: `جهد VCC أقل من GND (${vcc.toFixed(1)}V).`,
          mathFormulaAr: `V_DD = ${vcc.toFixed(1)}V < 0V`,
          fixAr: 'تأكد من توصيل VCC بالموجب وGND بالسالب.',
          physicalEffect: 'smoke',
          measuredV: vcc,
        });
      } else if (vcc > (c.voltageRating ?? 6) * 1.1) {
        status = 'fault';
        statusLabelAr = 'جهد زائد على IC!';
        faults.push({
          id: `ov-ic-${c.uid}`,
          code: 'OVERVOLTAGE',
          severity: 'critical',
          componentUid: c.uid,
          componentLabel: c.code,
          titleAr: `تجاوز الجهد الأقصى للشريحة ${c.code}`,
          rootCauseAr: `الجهد (${vcc.toFixed(1)}V) أعلى من تحمل الشريحة (${c.voltageRating ?? 6}V).`,
          mathFormulaAr: `V = ${vcc.toFixed(1)}V > V_max (${c.voltageRating ?? 6}V)`,
          fixAr: 'استخدم منظم جهد 7805 أو 3.3V لتغذية الشريحة.',
          physicalEffect: 'smoke',
          measuredV: vcc,
        });
      } else if (c.category === 'logic' && vcc >= 2.5) {
        const va = getV(c.uid, 'A') - getV(c.uid, 'GND');
        const vb = getV(c.uid, 'B') - getV(c.uid, 'GND');
        const a = va >= vcc * 0.5;
        const b = vb >= vcc * 0.5;
        const gate = c.logicGate ?? 'AND';
        const outHigh =
          gate === 'OR'
            ? a || b
            : gate === 'NOT'
            ? !a
            : gate === 'NAND'
            ? !(a && b)
            : gate === 'NOR'
            ? !(a || b)
            : gate === 'XOR'
            ? a !== b
            : a && b;
        statusLabelAr = `${gate}: ${outHigh ? 'HIGH (1)' : 'LOW (0)'}`;
        noteAr = gate === 'NOT' ? `A=${a ? 1 : 0}` : `A=${a ? 1 : 0}, B=${b ? 1 : 0}`;
      } else if (c.category === 'timer' && vcc >= 4.0) {
        const pulse = Math.sin(elapsedSec * 5) > 0;
        statusLabelAr = pulse ? 'نبضة HIGH' : 'نبضة LOW';
      } else {
        statusLabelAr = vcc > 0.5 ? `${vcc.toFixed(1)}V` : 'غير مغذى';
      }
    } else if (c.category === 'ground') {
      statusLabelAr = '0.00V مرجع';
    } else if (c.category === 'ac_mains') {
      const ovShort = acShortOverride.get(c.uid);
      const ovRms = acRmsCurrentOverride.get(c.uid);
      const anyBlownFuse = components.some((f) => f.category === 'fuse' && f.damage?.fuseBlown);
      vAcross = c.value;
      if (ovShort) {
        iA = ovShort.i;
        pW = ovShort.p;
        status = 'fault';
        statusLabelAr = ovShort.statusLabel;
        noteAr = ovShort.chainStr;
      } else if (ovRms) {
        iA = ovRms.i;
        pW = ovRms.p;
        statusLabelAr = `${c.value}V~ · ${formatSI(iA, 'A')}`;
      } else if (anyBlownFuse) {
        statusLabelAr = 'مقطوع (فيوز منصهر)';
      } else {
        statusLabelAr = `${c.value}V~ ${c.frequencyHz ?? 50}Hz`;
      }
    } else if (c.category === 'transformer' || c.category === 'bridge') {
      telemetry[c.uid] = { ...telemetry[c.uid], solverFamily: getSolverFamily(c.category) };
      continue;
    } else if (c.category === 'dc_motor' || c.category === 'water_pump' || c.category === 'dc_fan' || c.category === 'solenoid' || c.category === 'peltier') {
      const vSigned = getV(c.uid, 'pos') - getV(c.uid, 'neg');
      vAcross = Math.abs(vSigned);
      const baseR =
        c.resistanceOhm ??
        (c.category === 'peltier' ? 2.8 : c.category === 'solenoid' ? 14 : c.category === 'dc_fan' ? 45 : c.category === 'water_pump' ? 18 : 12);
      const loadFactor = Math.max(0.45, 1.15 - ((c.motorLoadPct ?? 30) / 150) * 0.65);
      iA = vAcross / Math.max(1.2, baseR * loadFactor);
      pW = vAcross * iA;
      const vRated = c.voltageRating ?? 12;
      const iRated = c.currentRating ?? 1.5;

      if (vAcross > vRated * 1.35) {
        status = 'fault';
        statusLabelAr = 'جهد زائد / احتراق!';
        faults.push({
          id: `ov-act-${c.uid}`,
          code: 'OVERVOLTAGE',
          severity: 'critical',
          componentUid: c.uid,
          componentLabel: c.code,
          titleAr: `تلف ${c.nameAr} بسبب جهد زائد`,
          rootCauseAr: `الجهد المطبق (${vAcross.toFixed(1)}V) أعلى من جهد التشغيل المقنن (${vRated}V).`,
          mathFormulaAr: `V = ${vAcross.toFixed(1)}V > ${vRated}V · P = ${formatSI(pW, 'W')}`,
          fixAr: `اخفض الجهد إلى ${vRated}V أو استخدم منظم Buck/PWM.`,
          physicalEffect: 'smoke',
          measuredV: vAcross,
          measuredI: iA,
          measuredP: pW,
          ratedLimit: `${vRated}V`,
        });
      } else if (iA > iRated * 1.35) {
        status = 'fault';
        statusLabelAr = 'حمل زائد / Stall!';
        faults.push({
          id: `stall-${c.uid}`,
          code: 'OVERCURRENT',
          severity: 'critical',
          componentUid: c.uid,
          componentLabel: c.code,
          titleAr: `تيار إقلاع/حمل زائد على ${c.nameAr}`,
          rootCauseAr: `التيار المسحوب (${formatSI(iA, 'A')}) تجاوز سعة الملفات (${iRated}A).`,
          mathFormulaAr: `I = V / R_eq = ${formatSI(iA, 'A')} > ${iRated}A`,
          fixAr: 'قلّل الحمل الميكانيكي أو استخدم مصدر/سائق تيار أعلى.',
          physicalEffect: 'smoke',
          measuredV: vAcross,
          measuredI: iA,
          measuredP: pW,
          ratedLimit: `${iRated}A`,
        });
      } else if (vAcross > 0.4) {
        if (c.category === 'dc_motor' || c.category === 'dc_fan') {
          const rpm = Math.round((vAcross / vRated) * (c.category === 'dc_fan' ? 3200 : 1800) * Math.max(0.35, 1 - (c.motorLoadPct ?? 20) / 220));
          const dir = vSigned >= 0 ? 'CW' : 'CCW';
          statusLabelAr = `${rpm} RPM ${dir}`;
          telemetry[c.uid].rpm = rpm;
          telemetry[c.uid].direction = dir;
        } else if (c.category === 'water_pump') {
          const flow = Number(((vAcross / vRated) * 2.4).toFixed(1));
          statusLabelAr = `ضخ ${flow} L/m`;
          telemetry[c.uid].flowLpm = flow;
        } else if (c.category === 'solenoid') {
          statusLabelAr = vAcross >= vRated * 0.65 ? `منجذب (${formatSI(iA, 'A')})` : 'جهد منخفض';
        } else if (c.category === 'peltier') {
          const dt = Number(((vSigned / vRated) * 28).toFixed(1));
          statusLabelAr = dt >= 0 ? `تبريد −${Math.abs(dt)}°C` : `تسخين +${Math.abs(dt)}°C`;
          telemetry[c.uid].deltaTempC = dt;
        }
      } else {
        statusLabelAr = 'متوقف';
      }
    } else if (c.category === 'servo') {
      const vcc = getV(c.uid, 'VCC') - getV(c.uid, 'GND');
      vAcross = Math.max(0, vcc);
      iA = vAcross > 0.5 ? vAcross / 38 : 0;
      pW = vAcross * iA;
      const angle = c.servoAngle ?? 90;
      if (vAcross > 7.2) {
        status = 'fault';
        statusLabelAr = 'جهد خطر >7V!';
        faults.push({
          id: `ov-servo-${c.uid}`,
          code: 'OVERVOLTAGE',
          severity: 'critical',
          componentUid: c.uid,
          componentLabel: c.code,
          titleAr: `تلف السيرفو ${c.code} بسبب جهد أعلى من 6V`,
          rootCauseAr: `جهد التغذية (${vAcross.toFixed(1)}V) يتجاوز أقصى جهد آمن لمحرك السيرفو.`,
          mathFormulaAr: `V = ${vAcross.toFixed(1)}V > 6.0V`,
          fixAr: 'غذِّ السيرفو بجهد 5V عبر منظم 7805 أو Buck.',
          physicalEffect: 'smoke',
          measuredV: vAcross,
          ratedLimit: '6V',
        });
      } else {
        statusLabelAr = vAcross >= 3.5 ? `زاوية ${angle}°` : 'غير مغذى';
      }
    } else if (c.category === 'stepper') {
      const va = Math.abs(getV(c.uid, 'A1') - getV(c.uid, 'A2'));
      const vb = Math.abs(getV(c.uid, 'B1') - getV(c.uid, 'B2'));
      vAcross = Math.max(va, vb);
      iA = (va + vb) / Math.max(5, c.resistanceOhm ?? 22);
      pW = vAcross * iA;
      statusLabelAr = vAcross >= 2 ? `خطوة ${c.stepCount ?? 0}` : 'خامل';
    } else if (c.category === 'tp4056') {
      const vIn = getV(c.uid, 'IN+') - getV(c.uid, 'IN-');
      vAcross = vIn;
      iA = Math.abs(sourceI.get(`reg-${c.uid}`) ?? 0);
      pW = Math.max(0, (vIn - 4.2) * iA);
      if (vIn > 6.2) {
        status = 'fault';
        statusLabelAr = 'تلف دخل TP4056!';
        faults.push({
          id: `ov-tp4056-${c.uid}`,
          code: 'OVERVOLTAGE',
          severity: 'critical',
          componentUid: c.uid,
          componentLabel: c.code,
          titleAr: 'جهد دخل أعلى من 6V على شاحن TP4056',
          rootCauseAr: `تم تطبيق ${vIn.toFixed(1)}V على وحدة مصممة لـ 5V USB.`,
          mathFormulaAr: `V_in = ${vIn.toFixed(1)}V > 6.0V`,
          fixAr: 'استخدم مصدر 5V فقط لمدخل وحدة الشحن.',
          physicalEffect: 'smoke',
          measuredV: vIn,
          ratedLimit: '5.5V',
        });
      } else if (vIn >= 4.2) {
        statusLabelAr = iA > 0.05 ? `شحن ${Math.round(iA * 1000)}mA` : 'مكتمل (أخضر)';
      } else {
        statusLabelAr = 'بدون دخل 5V';
      }
    } else if (c.category === 'bms') {
      const vIn = getV(c.uid, 'IN+') - getV(c.uid, 'IN-');
      const cells = c.bmsSeries ?? 1;
      const maxV = cells * 4.25;
      vAcross = vIn;
      iA = Math.abs(sourceI.get(`reg-${c.uid}`) ?? 0);
      pW = vIn * iA * 0.02;
      if (vIn > maxV + 0.5 || iA > (c.currentRating ?? 4) * 1.2) {
        status = 'blocked';
        statusLabelAr = 'حماية BMS قاطعة!';
        faults.push({
          id: `bms-trip-${c.uid}`,
          code: 'OVERVOLTAGE',
          severity: 'warning',
          componentUid: c.uid,
          componentLabel: c.code,
          titleAr: `قطع تلقائي للـ BMS (${cells}S)`,
          rootCauseAr: `الجهد (${vIn.toFixed(1)}V) أو التيار (${formatSI(iA, 'A')}) تجاوز حد الحماية.`,
          mathFormulaAr: `V_max(${cells}S) = ${maxV.toFixed(2)}V`,
          fixAr: 'تحقق من عدد الخلايا 1S/2S/3S أو أزل الحمل الزائد.',
          physicalEffect: 'none',
          measuredV: vIn,
          measuredI: iA,
          ratedLimit: `${maxV.toFixed(1)}V`,
        });
      } else {
        statusLabelAr = vIn > 1 ? `نشط ${cells}S (${vIn.toFixed(1)}V)` : 'مفصول';
      }
    } else if (c.category === 'buck_boost') {
      const vIn = getV(c.uid, 'IN+') - getV(c.uid, 'IN-');
      const vTarget = c.vOut ?? c.value;
      const vOut = vIn > 1.8 ? (c.buckMode === 'boost' ? Math.max(vIn, vTarget) : Math.min(vIn, vTarget)) : 0;
      vAcross = vOut;
      iA = Math.abs(sourceI.get(`reg-${c.uid}`) ?? 0);
      pW = vOut * iA * 0.14; // switching losses (~88% eff)
      statusLabelAr = vIn > 1.8 ? `${c.buckMode === 'boost' ? 'رفع' : 'خفض'} ${vOut.toFixed(1)}V` : 'دخل مفصول';
    } else if (c.category === 'cc_source') {
      const vIn = getV(c.uid, 'IN+') - getV(c.uid, 'IN-');
      const iTgt = c.targetCurrentA ?? c.currentRating ?? 0.35;
      vAcross = Math.max(0, vIn - 1.25);
      iA = Math.min(iTgt, Math.abs(sourceI.get(`reg-${c.uid}`) ?? 0));
      pW = Math.max(0, 1.25 * iA);
      statusLabelAr = vIn > 2.5 ? `تيار ثابت ${formatSI(iTgt, 'A')}` : 'مفصول';
    } else if (c.category === 'supercap') {
      const vDiff = getV(c.uid, 'pos') - getV(c.uid, 'neg');
      vAcross = Math.abs(vDiff);
      capV = vDiff;
      const vRated = c.voltageRating ?? 5.5;
      const energyJ = 0.5 * c.value * vAcross * vAcross;
      if (vDiff < -0.3) {
        status = 'fault';
        statusLabelAr = 'عكس قطبية!';
        faults.push({
          id: `rev-scap-${c.uid}`,
          code: 'REVERSE_POLARITY_CAP',
          severity: 'critical',
          componentUid: c.uid,
          componentLabel: c.code,
          titleAr: 'عكس قطبية المكثف الفائق (Supercapacitor)',
          rootCauseAr: `جهد سالب (${vDiff.toFixed(2)}V) يسبب تلف العازل وتمدد الغاز.`,
          mathFormulaAr: `V = ${vDiff.toFixed(2)}V < 0V`,
          fixAr: 'أدر المكثف الفائق 180°.',
          physicalEffect: 'bulge',
          measuredV: vDiff,
        });
      } else if (vAcross > vRated * 1.08) {
        status = 'fault';
        statusLabelAr = 'تجاوز جهد فائق!';
        faults.push({
          id: `ov-scap-${c.uid}`,
          code: 'OVERVOLTAGE',
          severity: 'critical',
          componentUid: c.uid,
          componentLabel: c.code,
          titleAr: `تجاوز الجهد الأقصى للمكثف الفائق (${vRated}V)`,
          rootCauseAr: `المكثف الفائق حساس جداً للجهد (${vAcross.toFixed(2)}V > ${vRated}V).`,
          mathFormulaAr: `E = ½CV² = ${energyJ.toFixed(1)}J`,
          fixAr: `استخدم منظم جهد أقل من ${vRated}V.`,
          physicalEffect: 'explode',
          measuredV: vAcross,
          ratedLimit: `${vRated}V`,
        });
      } else {
        statusLabelAr = `${vAcross.toFixed(2)}V · ${energyJ.toFixed(1)}J`;
      }
    } else if (c.category === 'toroid' || c.category === 'emi_filter') {
      vAcross = Math.abs(getV(c.uid, '1') - getV(c.uid, '2'));
      iA = vAcross / Math.max(0.05, c.resistanceOhm ?? 0.25);
      pW = vAcross * iA;
      statusLabelAr = c.category === 'emi_filter' ? `عزل ضوضاء (${formatSI(iA, 'A')})` : `${c.valueLabel} · ${formatSI(iA, 'A')}`;
    } else if (c.category === 'ssr' || c.category === 'optotriac') {
      const vCtl = Math.abs(getV(c.uid, 'IN+') - getV(c.uid, 'IN-'));
      const active = vCtl >= 2.2 || Boolean(c.triggerActive);
      vAcross = Math.abs(getV(c.uid, 'L1') - getV(c.uid, 'L2'));
      iA = active ? vAcross / 0.12 : 0;
      statusLabelAr = active ? 'معزول / موصّل ON' : 'معزول / مفصول OFF';
    } else if (c.category === 'thermal_timer') {
      const tripped = prevT >= (c.tripTempC ?? 65);
      status = tripped ? 'warning' : 'normal';
      statusLabelAr = tripped ? `فصل حراري ${c.tripTempC ?? 65}°C` : 'مراقبة نشطة';
    } else if (c.category === 'led_matrix' || c.category === 'led_bar' || c.category === 'oled_display' || c.category === 'tft_display') {
      const vcc = getV(c.uid, 'VCC') - getV(c.uid, 'GND');
      vAcross = Math.max(0, vcc);
      const rLoad = c.category === 'led_matrix' ? 65 : c.category === 'tft_display' ? 95 : c.category === 'led_bar' ? 120 : 250;
      iA = vAcross / rLoad;
      pW = vAcross * iA;
      ledBrightness = Math.max(0, Math.min(1, vAcross / (c.voltageRating ?? 5)));
      if (vAcross > (c.voltageRating ?? 5.5) * 1.2) {
        status = 'fault';
        statusLabelAr = 'احتراق الشاشة!';
        faults.push({
          id: `ov-disp-${c.uid}`,
          code: 'OVERVOLTAGE',
          severity: 'critical',
          componentUid: c.uid,
          componentLabel: c.code,
          titleAr: `تلف ${c.nameAr} بسبب جهد مرتفع`,
          rootCauseAr: `الجهد (${vAcross.toFixed(1)}V) تجاوز التحمل الأقصى (${c.voltageRating ?? 5}V).`,
          mathFormulaAr: `V = ${vAcross.toFixed(1)}V > ${c.voltageRating ?? 5}V`,
          fixAr: 'استخدم تغذية 3.3V أو 5V منظمة.',
          physicalEffect: 'smoke',
          measuredV: vAcross,
          ratedLimit: `${c.voltageRating ?? 5}V`,
        });
      } else {
        statusLabelAr = vAcross >= 2.2 ? `شغّال ${vAcross.toFixed(1)}V` : 'منطفئ';
      }
    } else if (c.category === 'laser_diode') {
      const vd = getV(c.uid, 'pos') - getV(c.uid, 'neg');
      const vf = c.forwardVoltage ?? 2.2;
      const iMax = c.currentRating ?? 0.05;
      if (diodeOn.has(c.uid)) {
        vAcross = vd;
        iA = Math.max(0, (vd - vf) / 8);
        pW = vAcross * iA;
        ledBrightness = Math.min(1, iA / 0.035);
        if (iA > iMax * 1.5) {
          status = 'fault';
          statusLabelAr = 'تلف الليزر!';
          faults.push({
            id: `ov-laser-${c.uid}`,
            code: 'OVERCURRENT',
            severity: 'critical',
            componentUid: c.uid,
            componentLabel: c.code,
            titleAr: 'احتراق دايود الليزر بسبب تيار مفرط',
            rootCauseAr: `التيار (${formatSI(iA, 'A')}) أعلى من حد الدايود (${Math.round(iMax * 1000)}mA).`,
            mathFormulaAr: `I = ${formatSI(iA, 'A')} > ${Math.round(iMax * 1000)}mA`,
            fixAr: 'أضف مقاومة أو منظم تيار ثابت LM317 CC.',
            physicalEffect: 'burn',
            measuredI: iA,
            ratedLimit: `${Math.round(iMax * 1000)}mA`,
          });
        } else {
          statusLabelAr = `شعاع نشط (${Math.round(iA * 1000)}mA)`;
        }
      } else {
        statusLabelAr = 'متوقف';
      }
    } else if (c.category === 'keypad_4x4') {
      const vcc = Math.max(0, getV(c.uid, 'VCC') - getV(c.uid, 'GND'));
      vAcross = vcc;
      statusLabelAr = c.keyPressed ? `زر: ${c.keyPressed}` : 'جاهز للإدخال';
    } else if (c.category === 'joystick') {
      const vcc = Math.max(0, getV(c.uid, 'VCC') - getV(c.uid, 'GND'));
      vAcross = vcc;
      statusLabelAr = `X:${c.joystickX ?? 0} Y:${c.joystickY ?? 0}`;
    } else if (c.category === 'rotary_encoder') {
      const vcc = Math.max(0, getV(c.uid, 'VCC') - getV(c.uid, 'GND'));
      vAcross = vcc;
      statusLabelAr = `نبضات: ${c.encoderCount ?? 0}`;
    } else if (c.category === 'ir_receiver') {
      const vcc = Math.max(0, getV(c.uid, 'VCC') - getV(c.uid, 'GND'));
      vAcross = vcc;
      statusLabelAr = c.irCode ? `IR: ${c.irCode}` : 'بانتظار إشارة';
    } else if (c.category === 'h_bridge') {
      const vIn = getV(c.uid, 'VCC') - getV(c.uid, 'GND');
      vAcross = Math.max(0, vIn);
      iA = Math.abs(sourceI.get(`reg-${c.uid}`) ?? 0);
      pW = 1.2 * iA;
      const dir = c.hBridgeDir ?? 'FWD';
      statusLabelAr = vIn > 2 ? `${dir} · ${c.pwmDuty ?? 75}%` : 'بدون تغذية';
    } else if (c.category === 'stepper_driver') {
      const vIn = getV(c.uid, 'VCC') - getV(c.uid, 'GND');
      vAcross = Math.max(0, vIn);
      statusLabelAr = vIn > 4 ? `1/${c.microStep ?? 16} · ${c.stepCount ?? 0}` : 'غير مغذى';
    } else if (c.category === 'crystal' || c.category === 'resonator') {
      vAcross = Math.abs(getV(c.uid, '1') - getV(c.uid, '2'));
      const f = c.frequencyHz ?? 16e6;
      statusLabelAr = f >= 1e6 ? `${+(f / 1e6).toFixed(2)} MHz` : `${+(f / 1e3).toFixed(1)} kHz`;
    } else {
      const megaT = evaluateMegaTelemetry(c, getV, sourceI, prevT, faults, totalCurrentA);
      if (megaT) {
        if (MEGA_SOURCE_CATEGORIES.has(c.category)) {
          totalCurrentA += megaT.currentA;
          totalPowerW += megaT.powerW;
          primaryVoltageV = Math.max(primaryVoltageV, megaT.voltageAcross);
        }
        telemetry[c.uid] = megaT;
        continue;
      }
      const benchT = evaluateBenchTelemetry(c, getV, sourceI, prevT, faults);
      if (benchT) {
        if (BENCH_SOURCE_CATEGORIES.has(c.category)) {
          totalCurrentA += benchT.currentA;
          totalPowerW += benchT.powerW;
          primaryVoltageV = Math.max(primaryVoltageV, benchT.voltageAcross);
        }
        telemetry[c.uid] = benchT;
        continue;
      }
    }

    // Smooth thermal rise model (ΔT = P * Rth)
    const rTheta =
      c.category === 'regulator' || c.category === 'h_bridge' || c.category === 'peltier'
        ? 28
        : c.category === 'resistor'
        ? 160
        : 85;
    const targetTemp = Math.min(220, 25 + pW * rTheta + (status === 'fault' && running ? 65 : 0));
    const tempC = running ? prevT + (targetTemp - prevT) * 0.35 : 25;

    telemetry[c.uid] = {
      ...telemetry[c.uid],
      uid: c.uid,
      voltageAcross: vAcross,
      currentA: iA,
      powerW: pW,
      tempC,
      ledBrightness,
      capacitorChargeV: capV,
      rippleVpp,
      solverFamily: getSolverFamily(c.category),
      status,
      statusLabelAr,
      noteAr,
    };
  }

  // Also accumulate rectified virtual DC source currents (for AC -> Transformer -> Bridge PSUs)
  let regLoadSum = 0;
  for (const rs of regSources) {
    regLoadSum += Math.abs(sourceI.get(rs.id) ?? 0);
  }
  for (const vs of virtualSources) {
    if (vs.isRectified) {
      const iBridge = Math.abs(sourceI.get(vs.id) ?? 0) + regLoadSum;
      totalCurrentA += iBridge;
      totalPowerW += vs.voltageV * iBridge;
      if (telemetry[vs.ownerUid]) {
        telemetry[vs.ownerUid].currentA = iBridge;
        telemetry[vs.ownerUid].powerW = vs.voltageV * iBridge;
        telemetry[vs.ownerUid].statusLabelAr = `توحيد ${vs.voltageV.toFixed(1)}V · ${formatSI(iBridge, 'A')}`;
      }
    }
  }

  // Approximate wire current visualization by taking max current of endpoint components
  for (const w of activeWires) {
    const i1 = telemetry[w.fromCompUid]?.currentA ?? 0;
    const i2 = telemetry[w.toCompUid]?.currentA ?? 0;
    const onShortPath = acShortCompUids.has(w.fromCompUid) && acShortCompUids.has(w.toCompUid);
    wireCurrents[w.id] = running ? Math.max(i1, i2, onShortPath ? 50 : 0) : 0;
  }

  // Detect completely unconnected components (informational)
  for (const c of components) {
    if (
      c.category === 'ground' ||
      c.category === 'pe_earth' ||
      c.category === 'pe_cable' ||
      BENCH_HARDWARE_CATEGORIES.has(c.category)
    )
      continue;
    const connected = activeWires.some(
      (w) => w.fromCompUid === c.uid || w.toCompUid === c.uid
    );
    if (!connected && components.length > 1) {
      faults.push({
        id: `float-${c.uid}`,
        code: 'FLOATING_PIN',
        severity: 'info',
        componentUid: c.uid,
        componentLabel: c.code,
        titleAr: `عنصر غير موصل بالأسلاك (${c.nameAr})`,
        rootCauseAr: 'لم يتم توصيل أي سلك بهذا المكون بعد.',
        mathFormulaAr: 'I = 0A (مسار مفتوح)',
        fixAr: 'اختر أداة الأسلاك وصل أطرافه بالدائرة.',
        physicalEffect: 'none',
      });
    }
  }

  const criticalFaults = faults.filter((f) => f.severity === 'critical');
  const warningFaults = faults.filter((f) => f.severity === 'warning');
  const safeToStart = criticalFaults.length === 0;

  let summaryAr = 'الدائرة سليمة ومستقرة';
  if (criticalFaults.length > 0) {
    summaryAr = `${criticalFaults.length} خطر فادح — ${criticalFaults[0].titleAr}`;
  } else if (warningFaults.length > 0) {
    summaryAr = `${warningFaults.length} تحذير — ${warningFaults[0].titleAr}`;
  } else if (totalCurrentA > 0.0001) {
    summaryAr = `التيار الكلي ${formatSI(totalCurrentA, 'A')} · القدرة ${formatSI(totalPowerW, 'W')}`;
  } else {
    summaryAr = 'وصّل مساراً مغلقاً بين (+) و(−) ليمر التيار';
  }

  return {
    running,
    disasterMode,
    nodeCount: netSet.size,
    totalCurrentA,
    totalPowerW,
    supplyVoltageV: primaryVoltageV,
    hasGroundRef: grounds.length > 0,
    hasPowerSource: true,
    faults,
    telemetry,
    wireCurrents,
    timestamp: Date.now(),
    summaryAr,
    safeToStart,
  };
}
