import type { BoardComponent } from '../types';

interface Props {
  comp: BoardComponent;
  onUpdate: (uid: string, patch: Partial<BoardComponent>) => void;
}

const KEYPAD_KEYS = ['1','2','3','A','4','5','6','B','7','8','9','C','*','0','#','D'];
const IR_CODES = ['PWR', 'VOL+', 'VOL-', 'CH+', 'OK', 'PLAY'];
const MATRIX_MODES: { id: NonNullable<BoardComponent['matrixPattern']>; label: string }[] = [
  { id: 'heart', label: 'قلب' },
  { id: 'smile', label: 'ابتسامة' },
  { id: 'arrow', label: 'سهم' },
  { id: 'checker', label: 'شطرنج' },
  { id: 'full', label: 'كامل' },
];
const LASER_COLORS = ['#EF4444', '#22C55E', '#3B82F6', '#A855F7'];

function SliderLine({
  label,
  value,
  min,
  max,
  step,
  suffix,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  suffix: string;
  onChange: (v: number) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-bold text-slate-700 dark:text-slate-200">{label}</span>
        <span className="font-mono font-bold text-[#C2521D] tabular-nums" dir="ltr">
          {Number(value.toFixed(step < 1 ? 1 : 0))} {suffix}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={Math.max(min, Math.min(max, value))}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full h-2 rounded-lg appearance-none bg-slate-200 dark:bg-slate-700 accent-[#C2521D] cursor-pointer"
      />
    </div>
  );
}

/**
 * Tailored manual & interactive controls for all 30 extended components.
 */
export function renderExtendedInspector({ comp, onUpdate }: Props) {
  switch (comp.category) {
    case 'dc_motor':
    case 'water_pump':
    case 'dc_fan':
    case 'solenoid':
    case 'peltier':
      return (
        <div className="space-y-2.5">
          <SliderLine
            label="الجهد المقنن"
            value={comp.voltageRating ?? 12}
            min={3}
            max={24}
            step={1}
            suffix="V"
            onChange={(v) =>
              onUpdate(comp.uid, {
                voltageRating: v,
                value: v,
                valueLabel: `${v}V`,
              })
            }
          />
          <SliderLine
            label="أقصى تيار"
            value={comp.currentRating ?? 1.2}
            min={0.2}
            max={8}
            step={0.1}
            suffix="A"
            onChange={(v) => onUpdate(comp.uid, { currentRating: v })}
          />
          {(comp.category === 'dc_motor' || comp.category === 'water_pump' || comp.category === 'dc_fan') && (
            <SliderLine
              label="الحمل الميكانيكي"
              value={comp.motorLoadPct ?? 30}
              min={0}
              max={150}
              step={5}
              suffix="%"
              onChange={(v) => onUpdate(comp.uid, { motorLoadPct: v })}
            />
          )}
        </div>
      );

    case 'servo':
      return (
        <div className="space-y-2.5">
          <SliderLine
            label="زاوية السيرفو (PWM)"
            value={comp.servoAngle ?? 90}
            min={0}
            max={180}
            step={1}
            suffix="°"
            onChange={(v) => onUpdate(comp.uid, { servoAngle: v })}
          />
          <div className="flex items-center justify-between gap-1.5" dir="ltr">
            {[0, 45, 90, 135, 180].map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => onUpdate(comp.uid, { servoAngle: a })}
                className={`flex-1 h-7 rounded-lg text-[10.5px] font-mono font-bold border ${
                  (comp.servoAngle ?? 90) === a
                    ? 'bg-[#C2521D] text-white border-[#C2521D]'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                {a}°
              </button>
            ))}
          </div>
        </div>
      );

    case 'stepper':
      return (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
              الخطوة الحالية: <span className="font-mono text-[#C2521D]">{comp.stepCount ?? 0}</span>
            </span>
            <div className="flex items-center gap-1.5" dir="ltr">
              <button
                type="button"
                onClick={() => onUpdate(comp.uid, { stepCount: (comp.stepCount ?? 0) - 10 })}
                className="px-2.5 h-8 rounded-lg bg-slate-200 dark:bg-slate-700 text-xs font-bold"
              >
                −10
              </button>
              <button
                type="button"
                onClick={() => onUpdate(comp.uid, { stepCount: (comp.stepCount ?? 0) + 10 })}
                className="px-2.5 h-8 rounded-lg bg-[#C2521D] text-white text-xs font-bold"
              >
                +10
              </button>
              <button
                type="button"
                onClick={() => onUpdate(comp.uid, { stepCount: 0 })}
                className="px-2 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold"
              >
                تصفير
              </button>
            </div>
          </div>
          <SliderLine
            label="أقصى تيار للملف"
            value={comp.currentRating ?? 1.2}
            min={0.3}
            max={4}
            step={0.1}
            suffix="A"
            onChange={(v) => onUpdate(comp.uid, { currentRating: v })}
          />
        </div>
      );

    case 'tp4056':
      return (
        <SliderLine
          label="تيار الشحن المضبوط"
          value={(comp.currentRating ?? 1) * 1000}
          min={100}
          max={1200}
          step={50}
          suffix="mA"
          onChange={(v) =>
            onUpdate(comp.uid, {
              currentRating: v / 1000,
              valueLabel: `4.2V ${v}mA`,
            })
          }
        />
      );

    case 'bms':
      return (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
              عدد الخلايا (Series)
            </span>
            <div className="inline-flex gap-1" dir="ltr">
              {([1, 2, 3] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() =>
                    onUpdate(comp.uid, {
                      bmsSeries: s,
                      voltageRating: Number((s * 4.2).toFixed(1)),
                      valueLabel: `${s}S (${(s * 4.2).toFixed(1)}V)`,
                    })
                  }
                  className={`px-3 h-8 rounded-lg text-xs font-mono font-bold border ${
                    (comp.bmsSeries ?? 1) === s
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {s}S
                </button>
              ))}
            </div>
          </div>
          <SliderLine
            label="تيار الفصل"
            value={comp.currentRating ?? 4}
            min={1}
            max={20}
            step={1}
            suffix="A"
            onChange={(v) => onUpdate(comp.uid, { currentRating: v })}
          />
        </div>
      );

    case 'buck_boost':
      return (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">نوع المبدل</span>
            <div className="inline-flex p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => onUpdate(comp.uid, { buckMode: 'buck', code: 'LM2596' })}
                className={`px-2.5 h-7 rounded-lg text-[11px] font-bold ${
                  (comp.buckMode ?? 'buck') === 'buck' ? 'bg-white dark:bg-[#161B22] text-[#C2521D] shadow-sm' : 'text-slate-500'
                }`}
              >
                Buck خافض
              </button>
              <button
                type="button"
                onClick={() => onUpdate(comp.uid, { buckMode: 'boost', code: 'MT3608' })}
                className={`px-2.5 h-7 rounded-lg text-[11px] font-bold ${
                  comp.buckMode === 'boost' ? 'bg-white dark:bg-[#161B22] text-[#C2521D] shadow-sm' : 'text-slate-500'
                }`}
              >
                Boost رافع
              </button>
            </div>
          </div>
          <SliderLine
            label="مسمار ضبط الجهد (Trimmer)"
            value={comp.vOut ?? comp.value ?? 5}
            min={1.5}
            max={28}
            step={0.1}
            suffix="V"
            onChange={(v) =>
              onUpdate(comp.uid, {
                vOut: v,
                value: v,
                valueLabel: `${v.toFixed(1)}V`,
              })
            }
          />
        </div>
      );

    case 'supercap':
      return (
        <div className="space-y-2.5">
          <SliderLine
            label="السعة الفائقة"
            value={comp.value}
            min={0.5}
            max={100}
            step={0.5}
            suffix="F"
            onChange={(v) => onUpdate(comp.uid, { value: v, valueLabel: `${v} F` })}
          />
          <SliderLine
            label="أقصى جهد مسموح"
            value={comp.voltageRating ?? 5.5}
            min={2.5}
            max={16}
            step={0.1}
            suffix="V"
            onChange={(v) => onUpdate(comp.uid, { voltageRating: v })}
          />
        </div>
      );

    case 'toroid':
      return (
        <div className="space-y-2.5">
          <SliderLine
            label="الحث الذاتي"
            value={comp.value * 1e6}
            min={10}
            max={2200}
            step={10}
            suffix="µH"
            onChange={(v) =>
              onUpdate(comp.uid, {
                value: v * 1e-6,
                valueLabel: v >= 1000 ? `${+(v / 1000).toFixed(2)} mH` : `${v} µH`,
              })
            }
          />
          <SliderLine
            label="أقصى تيار"
            value={comp.currentRating ?? 3}
            min={0.5}
            max={15}
            step={0.5}
            suffix="A"
            onChange={(v) => onUpdate(comp.uid, { currentRating: v })}
          />
        </div>
      );

    case 'ssr':
    case 'optotriac':
      return (
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => onUpdate(comp.uid, { triggerActive: !comp.triggerActive })}
            className={`w-full h-9 rounded-xl text-xs font-bold transition-colors ${
              comp.triggerActive
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-100'
            }`}
          >
            {comp.triggerActive ? 'إشارة التفعيل: ON (موصّل)' : 'إشارة التفعيل: OFF (معزول)'}
          </button>
          <SliderLine
            label="تيار الحمل المقنن"
            value={comp.currentRating ?? 25}
            min={1}
            max={40}
            step={1}
            suffix="A"
            onChange={(v) => onUpdate(comp.uid, { currentRating: v })}
          />
        </div>
      );

    case 'thermal_timer':
      return (
        <div className="space-y-2.5">
          <SliderLine
            label="درجة حرارة الفصل"
            value={comp.tripTempC ?? 65}
            min={35}
            max={120}
            step={5}
            suffix="°C"
            onChange={(v) =>
              onUpdate(comp.uid, {
                tripTempC: v,
                valueLabel: `${v}°C / ${comp.delaySec ?? 5}s`,
              })
            }
          />
          <SliderLine
            label="زمن التأخير"
            value={comp.delaySec ?? 5}
            min={1}
            max={60}
            step={1}
            suffix="s"
            onChange={(v) =>
              onUpdate(comp.uid, {
                delaySec: v,
                valueLabel: `${comp.tripTempC ?? 65}°C / ${v}s`,
              })
            }
          />
        </div>
      );

    case 'led_bar':
    case 'oled_display':
    case 'tft_display':
      return (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
              جهد التشغيل المقنن
            </span>
            <div className="inline-flex gap-1" dir="ltr">
              {[3.3, 5].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() =>
                    onUpdate(comp.uid, {
                      voltageRating: v,
                      valueLabel: `${v}V`,
                    })
                  }
                  className={`px-3 h-7 rounded-lg text-[11px] font-mono font-bold border ${
                    (comp.voltageRating ?? 5) === v
                      ? 'bg-[#C2521D] text-white border-[#C2521D]'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {v}V
                </button>
              ))}
            </div>
          </div>
          <SliderLine
            label="أقصى تيار"
            value={(comp.currentRating ?? (comp.category === 'led_bar' ? 0.2 : 0.08)) * 1000}
            min={20}
            max={400}
            step={10}
            suffix="mA"
            onChange={(v) => onUpdate(comp.uid, { currentRating: v / 1000 })}
          />
        </div>
      );

    case 'led_matrix':
      return (
        <div className="flex flex-wrap gap-1.5">
          {MATRIX_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onUpdate(comp.uid, { matrixPattern: m.id })}
              className={`px-3 h-8 rounded-lg text-xs font-bold border ${
                (comp.matrixPattern ?? 'heart') === m.id
                  ? 'bg-[#C2521D] text-white border-[#C2521D]'
                  : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      );

    case 'keypad_4x4':
      return (
        <div className="grid grid-cols-4 gap-1.5" dir="ltr">
          {KEYPAD_KEYS.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => onUpdate(comp.uid, { keyPressed: k })}
              className={`h-8 rounded-lg text-xs font-mono font-bold border transition-colors ${
                comp.keyPressed === k
                  ? 'bg-[#C2521D] text-white border-[#C2521D]'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border-slate-200 dark:border-slate-700'
              }`}
            >
              {k}
            </button>
          ))}
        </div>
      );

    case 'joystick':
      return (
        <div className="space-y-2">
          <SliderLine
            label="محور X (أفقي)"
            value={comp.joystickX ?? 0}
            min={-100}
            max={100}
            step={5}
            suffix="%"
            onChange={(v) => onUpdate(comp.uid, { joystickX: v })}
          />
          <SliderLine
            label="محور Y (عمودي)"
            value={comp.joystickY ?? 0}
            min={-100}
            max={100}
            step={5}
            suffix="%"
            onChange={(v) => onUpdate(comp.uid, { joystickY: v })}
          />
          <button
            type="button"
            onClick={() => onUpdate(comp.uid, { joystickX: 0, joystickY: 0 })}
            className="w-full h-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-bold"
          >
            توسيط العصا (0, 0)
          </button>
        </div>
      );

    case 'rotary_encoder':
      return (
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
            العداد: <span className="font-mono text-[#C2521D]">{comp.encoderCount ?? 0}</span>
          </span>
          <div className="flex items-center gap-1.5" dir="ltr">
            <button
              type="button"
              onClick={() => onUpdate(comp.uid, { encoderCount: (comp.encoderCount ?? 0) - 1 })}
              className="px-3 h-8 rounded-lg bg-slate-200 dark:bg-slate-700 text-xs font-bold"
            >
              −1
            </button>
            <button
              type="button"
              onClick={() => onUpdate(comp.uid, { encoderCount: (comp.encoderCount ?? 0) + 1 })}
              className="px-3 h-8 rounded-lg bg-[#C2521D] text-white text-xs font-bold"
            >
              +1
            </button>
            <button
              type="button"
              onClick={() => onUpdate(comp.uid, { encoderCount: 0 })}
              className="px-2.5 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold"
            >
              Reset
            </button>
          </div>
        </div>
      );

    case 'ir_receiver':
      return (
        <div className="flex flex-wrap gap-1.5" dir="ltr">
          {IR_CODES.map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => onUpdate(comp.uid, { irCode: code })}
              className={`px-2.5 h-8 rounded-lg text-[11px] font-mono font-bold border ${
                comp.irCode === code
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
              }`}
            >
              {code}
            </button>
          ))}
        </div>
      );

    case 'laser_diode':
      return (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">لون الشعاع</span>
            <div className="flex items-center gap-1.5">
              {LASER_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => onUpdate(comp.uid, { colorVariant: hex })}
                  className={`w-6 h-6 rounded-full border-2 ${
                    (comp.colorVariant ?? '#EF4444') === hex ? 'border-[#C2521D] scale-110' : 'border-slate-300'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>
          <SliderLine
            label="أقصى تيار"
            value={(comp.currentRating ?? 0.05) * 1000}
            min={10}
            max={200}
            step={5}
            suffix="mA"
            onChange={(v) => onUpdate(comp.uid, { currentRating: v / 1000 })}
          />
        </div>
      );

    case 'h_bridge':
      return (
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5" dir="ltr">
            {(['FWD', 'BRAKE', 'REV'] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => onUpdate(comp.uid, { hBridgeDir: d })}
                className={`flex-1 h-8 rounded-lg text-xs font-mono font-bold border ${
                  (comp.hBridgeDir ?? 'FWD') === d
                    ? 'bg-[#C2521D] text-white border-[#C2521D]'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
          <SliderLine
            label="سرعة PWM"
            value={comp.pwmDuty ?? 75}
            min={0}
            max={100}
            step={5}
            suffix="%"
            onChange={(v) => onUpdate(comp.uid, { pwmDuty: v })}
          />
        </div>
      );

    case 'stepper_driver':
      return (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">التجزئة Microstep</span>
            <div className="flex gap-1" dir="ltr">
              {([1, 2, 4, 8, 16] as const).map((ms) => (
                <button
                  key={ms}
                  type="button"
                  onClick={() => onUpdate(comp.uid, { microStep: ms })}
                  className={`px-2 h-7 rounded-md text-[10.5px] font-mono font-bold border ${
                    (comp.microStep ?? 16) === ms
                      ? 'bg-[#C2521D] text-white border-[#C2521D]'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  1/{ms}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onUpdate(comp.uid, { stepCount: (comp.stepCount ?? 0) + 1 })}
            className="w-full h-8 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold"
          >
            إرسال نبضة STEP (+1)
          </button>
        </div>
      );

    case 'cc_source':
      return (
        <SliderLine
          label="التيار الثابت المطلوب"
          value={(comp.targetCurrentA ?? comp.currentRating ?? 0.35) * 1000}
          min={20}
          max={1500}
          step={10}
          suffix="mA"
          onChange={(v) =>
            onUpdate(comp.uid, {
              targetCurrentA: v / 1000,
              currentRating: v / 1000,
              valueLabel: `${v} mA`,
            })
          }
        />
      );

    case 'emi_filter':
      return (
        <div className="space-y-2">
          <SliderLine
            label="تخميد الضوضاء"
            value={comp.value}
            min={10}
            max={80}
            step={5}
            suffix="dB"
            onChange={(v) =>
              onUpdate(comp.uid, {
                value: v,
                valueLabel: `${v}dB / ${comp.currentRating ?? 3}A`,
              })
            }
          />
          <SliderLine
            label="أقصى تيار"
            value={comp.currentRating ?? 3}
            min={0.5}
            max={15}
            step={0.5}
            suffix="A"
            onChange={(v) =>
              onUpdate(comp.uid, {
                currentRating: v,
                valueLabel: `${comp.value}dB / ${v}A`,
              })
            }
          />
        </div>
      );

    case 'crystal':
    case 'resonator':
      return (
        <SliderLine
          label="التردد"
          value={(comp.frequencyHz ?? 16e6) / 1e6}
          min={0.5}
          max={48}
          step={0.5}
          suffix="MHz"
          onChange={(v) =>
            onUpdate(comp.uid, {
              frequencyHz: v * 1e6,
              value: v * 1e6,
              valueLabel: `${v} MHz`,
            })
          }
        />
      );

    default:
      return null;
  }
}
