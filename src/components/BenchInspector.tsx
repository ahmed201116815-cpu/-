import type { ReactNode } from 'react';
import { Flame, Power } from 'lucide-react';
import type { BoardComponent } from '../types';

interface BenchInspectorProps {
  comp: BoardComponent;
  onUpdate: (uid: string, patch: Partial<BoardComponent>) => void;
}

function Segmented({
  label,
  options,
  active,
  onSelect,
}: {
  label: string;
  options: string[];
  active: string;
  onSelect: (v: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 block">{label}</span>
      <div className="flex flex-wrap gap-1">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onSelect(opt)}
            className={`px-2.5 py-1.5 rounded-lg text-[10.5px] font-bold font-mono transition-colors ${
              active === opt
                ? 'bg-[#C2521D] text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

function SliderField({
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
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">{label}</span>
        <span className="text-[11px] font-mono tabular-nums font-bold text-[#C2521D]" dir="ltr">
          {Number.isInteger(step) ? value : value.toFixed(1)} {suffix}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={Math.max(min, Math.min(max, value))}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full h-2 accent-[#C2521D] cursor-pointer"
      />
    </div>
  );
}

export function renderBenchInspector({ comp, onUpdate }: BenchInspectorProps): ReactNode {
  switch (comp.category) {
    case 'perfboard':
      return (
        <Segmented
          label="نمط اللوحة المثقبة"
          options={['Perfboard', 'Stripboard']}
          active={comp.variant ?? 'Perfboard'}
          onSelect={(v) => onUpdate(comp.uid, { variant: v, valueLabel: v })}
        />
      );
    case 'ic_socket':
      return (
        <Segmented
          label="عدد أطراف القاعدة (DIP)"
          options={['8 Pin', '14 Pin', '16 Pin', '28 Pin']}
          active={comp.variant ?? `${comp.pinCount ?? 8} Pin`}
          onSelect={(v) => {
            const n = parseInt(v, 10) || 8;
            onUpdate(comp.uid, { variant: v, pinCount: n, value: n, valueLabel: `DIP-${n}` });
          }}
        />
      );
    case 'fuse_holder': {
      const closed = comp.switchClosed !== false;
      return (
        <button
          type="button"
          onClick={() => onUpdate(comp.uid, { switchClosed: !closed })}
          className={`w-full h-10 rounded-xl text-xs font-bold flex items-center justify-center gap-2 ${
            closed ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
          }`}
        >
          <Power className="w-4 h-4" />
          {closed ? 'الفيوز سليم (مغلق) — اضغط للفتح' : 'الفيوز مقطوع / منزوع — اضغط للتركيب'}
        </button>
      );
    }
    case 'battery_holder':
      return (
        <Segmented
          label="مقاس حامل البطاريات"
          options={['9V Clip', 'AA', 'AAA', '18650']}
          active={comp.variant ?? '9V Clip'}
          onSelect={(v) => onUpdate(comp.uid, { variant: v, valueLabel: v })}
        />
      );
    case 'jumper_bundle':
      return (
        <Segmented
          label="نوع أطراف الجامبر"
          options={['M-M', 'M-F', 'F-F']}
          active={comp.variant ?? 'M-M'}
          onSelect={(v) => onUpdate(comp.uid, { variant: v, valueLabel: v })}
        />
      );
    case 'usb_cable':
      return (
        <Segmented
          label="نوع موصل USB"
          options={['Type-A', 'Type-C', 'Micro-USB']}
          active={comp.variant ?? 'Type-C'}
          onSelect={(v) => onUpdate(comp.uid, { variant: v, valueLabel: `${v} 3A` })}
        />
      );
    case 'pin_header':
      return (
        <SliderField
          label="عدد البنات (2.54mm)"
          value={comp.pinCount ?? 8}
          min={2}
          max={40}
          step={1}
          suffix="Pin"
          onChange={(v) => onUpdate(comp.uid, { pinCount: v, value: v, valueLabel: `${v}-Pin` })}
        />
      );
    case 'heatsink':
      return (
        <Segmented
          label="مقاس المشتت الحراري"
          options={['TO-220', 'TO-92']}
          active={comp.variant ?? 'TO-220'}
          onSelect={(v) => onUpdate(comp.uid, { variant: v, valueLabel: v })}
        />
      );
    case 'thermal_pad':
      return (
        <Segmented
          label="نوع الوسيط الحراري"
          options={['Thermal Pad', 'Thermal Paste', 'Mica Sheet']}
          active={comp.variant ?? 'Thermal Pad'}
          onSelect={(v) => onUpdate(comp.uid, { variant: v, valueLabel: v })}
        />
      );
    case 'enclosure_box':
      return (
        <Segmented
          label="نوع علبة الحماية"
          options={['ABS IP65', 'Transparent', 'Aluminum']}
          active={comp.variant ?? 'ABS IP65'}
          onSelect={(v) => onUpdate(comp.uid, { variant: v, valueLabel: v })}
        />
      );
    case 'jumper_wire':
      if (comp.code === 'TB-2P') {
        return (
          <Segmented
            label="عدد أطراف البلوك (Terminal Block)"
            options={['2 Pin', '3 Pin', '4 Pin']}
            active={comp.variant ?? '2 Pin'}
            onSelect={(v) => {
              const n = parseInt(v, 10) || 2;
              onUpdate(comp.uid, { variant: v, pinCount: n, valueLabel: `${n}P 300V` });
            }}
          />
        );
      }
      return null;
    case 'mb102_psu':
      return (
        <Segmented
          label="جهد مسار التغذية (Rail)"
          options={['3.3V', '5V']}
          active={comp.variant === '3.3V' ? '3.3V' : '5V'}
          onSelect={(v) => {
            const val = v === '3.3V' ? 3.3 : 5;
            onUpdate(comp.uid, { variant: v, vOut: val, value: val, valueLabel: `${v} Rail` });
          }}
        />
      );
    case 'func_gen':
      return (
        <div className="space-y-3">
          <Segmented
            label="شكل الموجة"
            options={['sine', 'square', 'triangle']}
            active={comp.waveform ?? 'sine'}
            onSelect={(v) =>
              onUpdate(comp.uid, {
                waveform: v as 'sine' | 'square' | 'triangle',
                valueLabel: `${comp.frequencyHz ?? 1000}Hz ${v}`,
              })
            }
          />
          <SliderField
            label="التردد (Hz)"
            value={comp.frequencyHz ?? 1000}
            min={10}
            max={50000}
            step={10}
            suffix="Hz"
            onChange={(v) => onUpdate(comp.uid, { frequencyHz: v, valueLabel: `${v}Hz` })}
          />
          <SliderField
            label="السعة (Vpp)"
            value={comp.value || 5}
            min={0.5}
            max={20}
            step={0.5}
            suffix="V"
            onChange={(v) => onUpdate(comp.uid, { value: v })}
          />
        </div>
      );
    case 'soldering_kit': {
      const hot = Boolean(comp.solderingActive);
      return (
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => onUpdate(comp.uid, { solderingActive: !hot })}
            className={`w-full h-10 rounded-xl text-xs font-bold flex items-center justify-center gap-2 ${
              hot ? 'bg-orange-600 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-100'
            }`}
          >
            <Flame className="w-4 h-4" />
            {hot ? 'إيقاف تسخين الكاوية' : 'تشغيل تسخين الكاوية'}
          </button>
          <SliderField
            label="درجة حرارة السن"
            value={comp.solderTempC ?? 350}
            min={180}
            max={450}
            step={10}
            suffix="°C"
            onChange={(v) => onUpdate(comp.uid, { solderTempC: v, value: v, valueLabel: `60W ${v}°C` })}
          />
        </div>
      );
    }
    case 'incandescent_bulb':
      return (
        <Segmented
          label="جهد اللمبة الاسمي"
          options={['6V', '12V']}
          active={comp.variant === '6V' ? '6V' : '12V'}
          onSelect={(v) => {
            const vr = v === '6V' ? 6 : 12;
            onUpdate(comp.uid, {
              variant: v,
              value: vr,
              voltageRating: vr,
              resistanceOhm: vr === 6 ? 24 : 60,
              valueLabel: `${v} Bulb`,
            });
          }}
        />
      );
    case 'led_strip':
      return (
        <div className="space-y-2">
          <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 block">لون شريط الليدات</span>
          <div className="flex gap-2">
            {['#FDE047', '#FFFFFF', '#3B82F6', '#22C55E', '#EF4444', '#A855F7'].map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => onUpdate(comp.uid, { colorVariant: hex })}
                className={`w-7 h-7 rounded-full border-2 ${
                  (comp.colorVariant ?? '#FDE047') === hex ? 'border-[#C2521D] scale-110' : 'border-slate-300'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        </div>
      );
    case 'heater_load':
      return (
        <div className="space-y-2.5">
          <SliderField
            label="مقاومة ملف التسخين"
            value={comp.resistanceOhm ?? 10}
            min={2}
            max={100}
            step={1}
            suffix="Ω"
            onChange={(v) => onUpdate(comp.uid, { resistanceOhm: v, value: v, valueLabel: `${v}Ω ${comp.powerRating ?? 25}W` })}
          />
          <SliderField
            label="القدرة القصوى"
            value={comp.powerRating ?? 25}
            min={5}
            max={100}
            step={5}
            suffix="W"
            onChange={(v) => onUpdate(comp.uid, { powerRating: v, valueLabel: `${comp.resistanceOhm ?? 10}Ω ${v}W` })}
          />
        </div>
      );
    default:
      return null;
  }
}
