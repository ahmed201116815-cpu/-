import {
  Droplets,
  Sun,
  Volume2,
  Thermometer,
  Wind,
  Compass,
  HeartPulse,
  X,
  Flame,
} from 'lucide-react';
import type { EnvironmentState, MediaDomain } from '../engine/environment';
import { enableMediumState } from '../engine/environment';

interface Props {
  open: boolean;
  env: EnvironmentState;
  onChange: (next: EnvironmentState) => void;
  onClose: () => void;
}

function ToggleRow({
  icon,
  title,
  enabled,
  onToggle,
}: {
  icon: React.ReactNode;
  title: string;
  enabled: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-slate-100">
        {icon}
        <span>{title}</span>
      </div>
      <button
        type="button"
        onClick={onToggle}
        className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold transition-colors ${
          enabled
            ? 'bg-emerald-600 text-white'
            : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
        }`}
      >
        {enabled ? 'مفعّل' : 'متوقف'}
      </button>
    </div>
  );
}

function MiniSlider({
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
    <div className="space-y-0.5">
      <div className="flex justify-between text-[10.5px]">
        <span className="text-slate-600 dark:text-slate-300 font-semibold">{label}</span>
        <span className="font-mono font-bold text-[#C2521D] tabular-nums" dir="ltr">
          {value} {suffix}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={Math.max(min, Math.min(max, value))}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full h-1.5 accent-[#C2521D] cursor-pointer"
      />
    </div>
  );
}

export function EnvironmentPanel({ open, env, onChange, onClose }: Props) {
  if (!open) return null;

  const toggleDomain = (d: MediaDomain) => {
    if (env[d].enabled) {
      onChange({ ...env, [d]: { ...env[d], enabled: false } });
    } else {
      onChange(enableMediumState(env, d));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-sm">
      <div className="w-full sm:w-[92vw] sm:max-w-lg max-h-[86vh] bg-[#FAF8F4] dark:bg-[#14181E] rounded-t-3xl sm:rounded-3xl border border-stone-200 dark:border-slate-700 shadow-2xl flex flex-col overflow-hidden">
        <div className="px-4 py-3 flex items-center justify-between border-b border-stone-200 dark:border-slate-800">
          <div>
            <h2 className="text-base font-extrabold text-stone-900 dark:text-slate-100">
              البيئة والوسائط المادية
            </h2>
            <p className="text-[11px] text-stone-500 dark:text-slate-400">
              تحكم يدوي حي في المياه، الضوء، الصوت، الحرارة، الغاز، الحركة والنبض
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-stone-200/70 dark:bg-slate-800 flex items-center justify-center text-stone-700 dark:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
          {/* 1. Water */}
          <div className="p-3 rounded-2xl bg-white dark:bg-[#1B222C] border border-stone-200 dark:border-slate-700 space-y-2">
            <ToggleRow
              icon={<Droplets className="w-4 h-4 text-sky-500" />}
              title="1. المياه والسوائل والخزان"
              enabled={env.water.enabled}
              onToggle={() => toggleDomain('water')}
            />
            {env.water.enabled && (
              <div className="space-y-2 pt-1">
                <MiniSlider
                  label="منسوب الخزان"
                  value={env.water.levelPct}
                  min={0}
                  max={100}
                  step={1}
                  suffix="%"
                  onChange={(v) => onChange({ ...env, water: { ...env.water, levelPct: v } })}
                />
                <MiniSlider
                  label="معدل التدفق"
                  value={env.water.flowRateLpm}
                  min={0.5}
                  max={8}
                  step={0.5}
                  suffix="L/m"
                  onChange={(v) => onChange({ ...env, water: { ...env.water, flowRateLpm: v } })}
                />
                <button
                  type="button"
                  onClick={() => onChange({ ...env, water: { ...env.water, levelPct: 0 } })}
                  className="px-2.5 py-1 rounded-lg bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-[10.5px] font-bold"
                >
                  تفريغ الخزان لاختبار التشغيل الجاف (Dry Run)
                </button>
              </div>
            )}
          </div>

          {/* 2. Light */}
          <div className="p-3 rounded-2xl bg-white dark:bg-[#1B222C] border border-stone-200 dark:border-slate-700 space-y-2">
            <ToggleRow
              icon={<Sun className="w-4 h-4 text-amber-500" />}
              title="2. الضوء والشمس والليزر"
              enabled={env.light.enabled}
              onToggle={() => toggleDomain('light')}
            />
            {env.light.enabled && (
              <div className="space-y-2 pt-1">
                <MiniSlider
                  label="شدة الإضاءة"
                  value={env.light.lux}
                  min={0}
                  max={100000}
                  step={1000}
                  suffix="Lux"
                  onChange={(v) => onChange({ ...env, light: { ...env.light, lux: v } })}
                />
                <MiniSlider
                  label="زاوية سقوط الضوء"
                  value={env.light.angleDeg}
                  min={-75}
                  max={75}
                  step={5}
                  suffix="°"
                  onChange={(v) => onChange({ ...env, light: { ...env.light, angleDeg: v } })}
                />
              </div>
            )}
          </div>

          {/* 3. Sound */}
          <div className="p-3 rounded-2xl bg-white dark:bg-[#1B222C] border border-stone-200 dark:border-slate-700 space-y-2">
            <ToggleRow
              icon={<Volume2 className="w-4 h-4 text-violet-500" />}
              title="3. الصوت والاهتزاز"
              enabled={env.sound.enabled}
              onToggle={() => toggleDomain('sound')}
            />
            {env.sound.enabled && (
              <div className="space-y-2 pt-1">
                <MiniSlider
                  label="التردد"
                  value={env.sound.freqHz}
                  min={50}
                  max={10000}
                  step={50}
                  suffix="Hz"
                  onChange={(v) => onChange({ ...env, sound: { ...env.sound, freqHz: v } })}
                />
                <MiniSlider
                  label="مستوى الصوت"
                  value={env.sound.dbLevel}
                  min={20}
                  max={120}
                  step={1}
                  suffix="dB"
                  onChange={(v) => onChange({ ...env, sound: { ...env.sound, dbLevel: v } })}
                />
                <MiniSlider
                  label="الاهتزاز الميكانيكي"
                  value={env.sound.vibrationPct}
                  min={0}
                  max={100}
                  step={5}
                  suffix="%"
                  onChange={(v) => onChange({ ...env, sound: { ...env.sound, vibrationPct: v } })}
                />
              </div>
            )}
          </div>

          {/* 4. Thermal */}
          <div className="p-3 rounded-2xl bg-white dark:bg-[#1B222C] border border-stone-200 dark:border-slate-700 space-y-2">
            <ToggleRow
              icon={<Thermometer className="w-4 h-4 text-orange-500" />}
              title="4. الحرارة والبرودة والهواء"
              enabled={env.thermal.enabled}
              onToggle={() => toggleDomain('thermal')}
            />
            {env.thermal.enabled && (
              <div className="space-y-2 pt-1">
                <MiniSlider
                  label="درجة الحرارة المحيطية"
                  value={env.thermal.ambientC}
                  min={-10}
                  max={120}
                  step={1}
                  suffix="°C"
                  onChange={(v) => onChange({ ...env, thermal: { ...env.thermal, ambientC: v } })}
                />
                <MiniSlider
                  label="تدفق الهواء للتبريد"
                  value={env.thermal.airflowCfm}
                  min={0}
                  max={120}
                  step={5}
                  suffix="CFM"
                  onChange={(v) => onChange({ ...env, thermal: { ...env.thermal, airflowCfm: v } })}
                />
              </div>
            )}
          </div>

          {/* 5. Gas & Smoke */}
          <div className="p-3 rounded-2xl bg-white dark:bg-[#1B222C] border border-stone-200 dark:border-slate-700 space-y-2">
            <ToggleRow
              icon={<Wind className="w-4 h-4 text-slate-500" />}
              title="5. الغازات والدخان والغبار"
              enabled={env.gas.enabled}
              onToggle={() => toggleDomain('gas')}
            />
            {env.gas.enabled && (
              <div className="space-y-2 pt-1">
                <MiniSlider
                  label="تركيز الغاز"
                  value={env.gas.ppm}
                  min={0}
                  max={2000}
                  step={20}
                  suffix="PPM"
                  onChange={(v) => onChange({ ...env, gas: { ...env.gas, ppm: v } })}
                />
                <MiniSlider
                  label="تركيز الغبار"
                  value={env.gas.dustUgM3}
                  min={0}
                  max={500}
                  step={5}
                  suffix="µg/m³"
                  onChange={(v) => onChange({ ...env, gas: { ...env.gas, dustUgM3: v } })}
                />
                <button
                  type="button"
                  onClick={() => onChange({ ...env, gas: { ...env.gas, smokeActive: !env.gas.smokeActive, ppm: !env.gas.smokeActive ? 900 : 40 } })}
                  className={`w-full py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 ${
                    env.gas.smokeActive ? 'bg-rose-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100'
                  }`}
                >
                  <Flame className="w-3.5 h-3.5" />
                  {env.gas.smokeActive ? 'إيقاف إطلاق الدخان / الغاز' : 'إطلاق دخان / غاز لاختبار الإنذار'}
                </button>
              </div>
            )}
          </div>

          {/* 6. Motion / Weight / Magnet */}
          <div className="p-3 rounded-2xl bg-white dark:bg-[#1B222C] border border-stone-200 dark:border-slate-700 space-y-2">
            <ToggleRow
              icon={<Compass className="w-4 h-4 text-indigo-500" />}
              title="6. الحركة والوزن والمغناطيس"
              enabled={env.motion.enabled}
              onToggle={() => toggleDomain('motion')}
            />
            {env.motion.enabled && (
              <div className="space-y-2 pt-1">
                <MiniSlider
                  label="مسافة الجسم"
                  value={env.motion.distanceCm}
                  min={2}
                  max={400}
                  step={2}
                  suffix="cm"
                  onChange={(v) => onChange({ ...env, motion: { ...env.motion, distanceCm: v } })}
                />
                <MiniSlider
                  label="وزن الاختبار"
                  value={env.motion.weightG}
                  min={0}
                  max={5000}
                  step={50}
                  suffix="g"
                  onChange={(v) => onChange({ ...env, motion: { ...env.motion, weightG: v } })}
                />
                <MiniSlider
                  label="زاوية الميل X"
                  value={env.motion.tiltX}
                  min={-90}
                  max={90}
                  step={5}
                  suffix="°"
                  onChange={(v) => onChange({ ...env, motion: { ...env.motion, tiltX: v } })}
                />
                <MiniSlider
                  label="شدة المغناطيس"
                  value={env.motion.magnetGauss}
                  min={0}
                  max={1000}
                  step={20}
                  suffix="G"
                  onChange={(v) => onChange({ ...env, motion: { ...env.motion, magnetGauss: v } })}
                />
                <div className="flex gap-1.5">
                  {(['N', 'S'] as const).map((pole) => (
                    <button
                      key={pole}
                      type="button"
                      onClick={() => onChange({ ...env, motion: { ...env.motion, magnetPole: pole } })}
                      className={`flex-1 py-1 rounded-lg text-[11px] font-bold ${
                        env.motion.magnetPole === pole
                          ? pole === 'N' ? 'bg-rose-600 text-white' : 'bg-blue-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      قطب {pole === 'N' ? 'شمالي N' : 'جنوبي S'}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 7. Bio */}
          <div className="p-3 rounded-2xl bg-white dark:bg-[#1B222C] border border-stone-200 dark:border-slate-700 space-y-2">
            <ToggleRow
              icon={<HeartPulse className="w-4 h-4 text-rose-500" />}
              title="7. النبض والجهد الحيوي (ECG)"
              enabled={env.bio.enabled}
              onToggle={() => toggleDomain('bio')}
            />
            {env.bio.enabled && (
              <div className="space-y-2 pt-1">
                <MiniSlider
                  label="معدل النبض"
                  value={env.bio.bpm}
                  min={40}
                  max={190}
                  step={1}
                  suffix="BPM"
                  onChange={(v) => onChange({ ...env, bio: { ...env.bio, bpm: v } })}
                />
                <div className="grid grid-cols-3 gap-1">
                  {([
                    { id: 'rest', label: 'راحة', bpm: 72 },
                    { id: 'exercise', label: 'مجهود', bpm: 138 },
                    { id: 'arrhythmia', label: 'اضطراب', bpm: 168 },
                  ] as const).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onChange({ ...env, bio: { ...env.bio, mode: m.id, bpm: m.bpm } })}
                      className={`py-1.5 rounded-lg text-[10.5px] font-bold ${
                        env.bio.mode === m.id
                          ? 'bg-rose-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
