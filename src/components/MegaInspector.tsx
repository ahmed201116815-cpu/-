import type { BoardComponent } from '../types';
import { getSensorDisplayText } from '../engine/megaPhysics';

interface Props {
  comp: BoardComponent;
  onUpdate: (uid: string, patch: Partial<BoardComponent>) => void;
}

const RGB_SWATCHES = ['#EF4444', '#22C55E', '#3B82F6', '#FACC15', '#A855F7', '#06B6D4', '#FFFFFF'];

function RangeRow({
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
          {Number(value.toFixed(step < 1 ? 2 : 0))} {suffix}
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

function SegmentedButtons({
  label,
  options,
  active,
  onSelect,
}: {
  label?: string;
  options: string[];
  active: string;
  onSelect: (v: string) => void;
}) {
  return (
    <div className="space-y-1">
      {label && <div className="text-[11px] font-bold text-slate-700 dark:text-slate-200">{label}</div>}
      <div className="flex flex-wrap gap-1" dir="ltr">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onSelect(opt)}
            className={`flex-1 min-w-[44px] px-2 h-8 rounded-lg text-[10.5px] font-mono font-bold border ${
              active === opt
                ? 'bg-[#C2521D] text-white border-[#C2521D]'
                : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
            }`}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

export function renderMegaInspector({ comp, onUpdate }: Props) {
  switch (comp.category) {
    // === A. Sources ===
    case 'li_ion_cell':
      return (
        <div className="space-y-2.5">
          <RangeRow
            label="جهد الخلية (SOC)"
            value={comp.value}
            min={3.0}
            max={4.2}
            step={0.1}
            suffix="V"
            onChange={(v) => onUpdate(comp.uid, { value: v, valueLabel: `${v.toFixed(1)}V` })}
          />
          <RangeRow
            label="أقصى تيار تفريغ"
            value={comp.currentRating ?? 2.6}
            min={0.5}
            max={10}
            step={0.1}
            suffix="A"
            onChange={(v) => onUpdate(comp.uid, { currentRating: v })}
          />
        </div>
      );

    case 'solar_cell':
      return (
        <div className="space-y-2.5">
          <RangeRow
            label="شدة الإشعاع الشمسي"
            value={comp.irradiancePct ?? 80}
            min={0}
            max={100}
            step={5}
            suffix="%"
            onChange={(v) => onUpdate(comp.uid, { irradiancePct: v })}
          />
          <RangeRow
            label="الجهد الاسمي"
            value={comp.value}
            min={3}
            max={24}
            step={1}
            suffix="V"
            onChange={(v) => onUpdate(comp.uid, { value: v, voltageRating: v, valueLabel: `${v}V PV` })}
          />
        </div>
      );

    case 'teg_gen':
      return (
        <RangeRow
          label="فرق الحرارة (ΔT)"
          value={comp.deltaT ?? 60}
          min={0}
          max={120}
          step={5}
          suffix="°C"
          onChange={(v) => onUpdate(comp.uid, { deltaT: v, valueLabel: `ΔT ${v}°C` })}
        />
      );

    case 'pulse_gen':
      return (
        <div className="space-y-2.5">
          <RangeRow
            label="جهد النبضة"
            value={comp.value}
            min={1}
            max={15}
            step={0.5}
            suffix="V"
            onChange={(v) => onUpdate(comp.uid, { value: v, voltageRating: v })}
          />
          <RangeRow
            label="التردد"
            value={comp.frequencyHz ?? 1000}
            min={1}
            max={50000}
            step={50}
            suffix="Hz"
            onChange={(v) => onUpdate(comp.uid, { frequencyHz: v, valueLabel: `${v}Hz ${comp.pwmDuty ?? 50}%` })}
          />
          <RangeRow
            label="نسبة التشغيل (Duty)"
            value={comp.pwmDuty ?? 50}
            min={5}
            max={95}
            step={5}
            suffix="%"
            onChange={(v) => onUpdate(comp.uid, { pwmDuty: v, valueLabel: `${comp.frequencyHz ?? 1000}Hz ${v}%` })}
          />
        </div>
      );

    case 'usb_c':
      return (
        <SegmentedButtons
          label="ملف طاقة USB-C PD"
          options={['5V', '9V', '12V', '20V']}
          active={`${comp.value}V`}
          onSelect={(opt) => {
            const v = parseInt(opt, 10);
            onUpdate(comp.uid, { value: v, voltageRating: v, valueLabel: `${v}V PD` });
          }}
        />
      );

    // === Power Conversion ===
    case 'solar_charger':
      return (
        <div className="space-y-2.5">
          <SegmentedButtons
            label="تقنية الشحن"
            options={['MPPT', 'PWM']}
            active={comp.variant ?? 'MPPT'}
            onSelect={(v) => onUpdate(comp.uid, { variant: v, code: v, valueLabel: `${v} ${comp.value}V` })}
          />
          <RangeRow
            label="جهد الخرج"
            value={comp.vOut ?? 12.6}
            min={4.2}
            max={28.8}
            step={0.2}
            suffix="V"
            onChange={(v) => onUpdate(comp.uid, { vOut: v, value: v, valueLabel: `${comp.variant ?? 'MPPT'} ${v.toFixed(1)}V` })}
          />
        </div>
      );

    case 'wireless_charger':
      return (
        <RangeRow
          label="جودة الاقتران بين الملفين"
          value={comp.couplingPct ?? 85}
          min={0}
          max={100}
          step={5}
          suffix="%"
          onChange={(v) => onUpdate(comp.uid, { couplingPct: v })}
        />
      );

    case 'dc_ac_inverter':
      return (
        <div className="space-y-2.5">
          <SegmentedButtons
            label="جهد الخرج AC"
            options={['110V', '220V']}
            active={`${comp.vOut ?? 220}V`}
            onSelect={(opt) => {
              const v = parseInt(opt, 10);
              onUpdate(comp.uid, { vOut: v, value: v, valueLabel: `12→${v}V~` });
            }}
          />
          <SegmentedButtons
            label="التردد"
            options={['50Hz', '60Hz']}
            active={`${comp.frequencyHz ?? 50}Hz`}
            onSelect={(opt) => onUpdate(comp.uid, { frequencyHz: parseInt(opt, 10) })}
          />
        </div>
      );

    case 'ac_dimmer':
      return (
        <RangeRow
          label="زاوية التوصيل / الشدة"
          value={comp.acAnglePct ?? 75}
          min={0}
          max={100}
          step={5}
          suffix="%"
          onChange={(v) => onUpdate(comp.uid, { acAnglePct: v, valueLabel: `${v}%` })}
        />
      );

    case 'ac_line_filter':
      return (
        <RangeRow
          label="تخميد الضوضاء EMI"
          value={comp.value}
          min={20}
          max={80}
          step={5}
          suffix="dB"
          onChange={(v) => onUpdate(comp.uid, { value: v, valueLabel: `${v}dB ${comp.currentRating ?? 10}A` })}
        />
      );

    // === Basic & Passive ===
    case 'trimmer':
    case 'rheostat':
    case 'voltage_divider':
      return (
        <div className="space-y-2.5">
          <RangeRow
            label={comp.category === 'voltage_divider' ? 'نسبة التقسيم' : 'موضع المسّاح'}
            value={Math.round((comp.potRatio ?? 0.5) * 100)}
            min={5}
            max={95}
            step={5}
            suffix="%"
            onChange={(v) => onUpdate(comp.uid, { potRatio: v / 100 })}
          />
          <RangeRow
            label="المقاومة الكلية"
            value={comp.value}
            min={10}
            max={50000}
            step={10}
            suffix="Ω"
            onChange={(v) => onUpdate(comp.uid, { value: v, valueLabel: v >= 1000 ? `${+(v / 1000).toFixed(1)}kΩ` : `${v}Ω` })}
          />
        </div>
      );

    case 'cap_film':
      return (
        <div className="space-y-2.5">
          <RangeRow
            label="السعة (nF)"
            value={comp.value * 1e9}
            min={10}
            max={4700}
            step={10}
            suffix="nF"
            onChange={(v) => onUpdate(comp.uid, { value: v * 1e-9, valueLabel: v >= 1000 ? `${+(v / 1000).toFixed(2)}µF` : `${v} nF` })}
          />
          <RangeRow
            label="أقصى جهد"
            value={comp.voltageRating ?? 250}
            min={50}
            max={630}
            step={10}
            suffix="V"
            onChange={(v) => onUpdate(comp.uid, { voltageRating: v })}
          />
        </div>
      );

    case 'cap_var':
      return (
        <RangeRow
          label="سعة الموالفة"
          value={comp.value * 1e12}
          min={5}
          max={1000}
          step={5}
          suffix="pF"
          onChange={(v) => onUpdate(comp.uid, { value: v * 1e-12, valueLabel: `${v} pF` })}
        />
      );

    case 'inductor_var':
      return (
        <RangeRow
          label="الحث الذاتي"
          value={comp.value * 1e6}
          min={1}
          max={1000}
          step={5}
          suffix="µH"
          onChange={(v) => onUpdate(comp.uid, { value: v * 1e-6, valueLabel: `${v} µH` })}
        />
      );

    // === Semiconductors ===
    case 'schottky':
    case 'varactor':
    case 'tvs_diode':
    case 'diac':
      return (
        <RangeRow
          label={comp.category === 'varactor' ? 'السعة الاسمية (pF)' : 'الجهد المميز (V)'}
          value={comp.category === 'varactor' ? comp.value * 1e12 : comp.voltageRating ?? comp.value}
          min={comp.category === 'varactor' ? 5 : 0.2}
          max={comp.category === 'varactor' ? 200 : 60}
          step={comp.category === 'varactor' ? 1 : 0.1}
          suffix={comp.category === 'varactor' ? 'pF' : 'V'}
          onChange={(v) =>
            comp.category === 'varactor'
              ? onUpdate(comp.uid, { value: v * 1e-12, valueLabel: `${v} pF` })
              : onUpdate(comp.uid, { voltageRating: v, forwardVoltage: comp.category === 'schottky' ? v : comp.forwardVoltage, value: v, valueLabel: `${v.toFixed(1)}V` })
          }
        />
      );

    case 'half_rectifier':
      return (
        <SegmentedButtons
          label="نوع التقويم"
          options={['half', 'full']}
          active={comp.variant ?? 'half'}
          onSelect={(v) => onUpdate(comp.uid, { variant: v, valueLabel: v === 'full' ? 'Full Wave' : 'Half Wave' })}
        />
      );

    case 'igbt':
    case 'scr':
    case 'triac':
    case 'optocoupler':
    case 'digital_isolator':
    case 'level_shifter':
      return (
        <button
          type="button"
          onClick={() => onUpdate(comp.uid, { triggerActive: !comp.triggerActive })}
          className={`w-full h-9 rounded-xl text-xs font-bold ${
            comp.triggerActive ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
          }`}
        >
          {comp.triggerActive ? 'الحالة: مفعّل / موصّل ON' : 'الحالة: مقطوع / معزول OFF'}
        </button>
      );

    // === Displays & LEDs ===
    case 'led_bicolor':
      return (
        <SegmentedButtons
          label="لون الإضاءة"
          options={['red', 'green', 'amber']}
          active={comp.variant ?? 'red'}
          onSelect={(v) => onUpdate(comp.uid, { variant: v })}
        />
      );

    case 'led_rgb':
    case 'color_sensor':
      return (
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
            {comp.category === 'color_sensor' ? 'اللون المُقاس' : 'لون الإضاءة RGB'}
          </div>
          <div className="flex items-center gap-2">
            {RGB_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => onUpdate(comp.uid, { rgbColor: hex })}
                className={`w-7 h-7 rounded-full border-2 ${
                  (comp.rgbColor ?? '#3B82F6') === hex ? 'border-[#C2521D] scale-110' : 'border-slate-300'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        </div>
      );

    case 'seven_seg':
      return (
        <div className="space-y-2">
          <div className="grid grid-cols-5 gap-1" dir="ltr">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => onUpdate(comp.uid, { digitValue: d, valueLabel: `DIGIT ${d}` })}
                className={`h-8 rounded-lg font-mono font-bold text-xs border ${
                  (comp.digitValue ?? 8) === d
                    ? 'bg-[#C2521D] text-white border-[#C2521D]'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            {['#EF4444', '#22C55E', '#3B82F6', '#FACC15'].map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => onUpdate(comp.uid, { colorVariant: hex })}
                className={`w-6 h-6 rounded-full border-2 ${
                  (comp.colorVariant ?? '#EF4444') === hex ? 'border-[#C2521D]' : 'border-slate-300'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        </div>
      );

    case 'lcd_16x2':
    case 'eink_display':
      return (
        <div className="space-y-1">
          <label className="text-[11px] font-bold text-slate-700 dark:text-slate-200">النص المعروض على الشاشة</label>
          <input
            type="text"
            maxLength={16}
            value={comp.displayText ?? ''}
            onChange={(e) => onUpdate(comp.uid, { displayText: e.target.value })}
            placeholder="ELECTRO LAB"
            dir="ltr"
            className="w-full h-9 px-3 rounded-lg bg-slate-100 dark:bg-[#0D1015] border border-slate-200 dark:border-slate-700 text-xs font-mono"
          />
        </div>
      );

    // === Audio & Filters ===
    case 'buzzer_active':
    case 'buzzer_passive':
    case 'speaker':
      return (
        <div className="space-y-2.5">
          {comp.category === 'buzzer_passive' ? (
            <RangeRow
              label="تردد النغمة"
              value={comp.frequencyHz ?? 2000}
              min={200}
              max={8000}
              step={100}
              suffix="Hz"
              onChange={(v) => onUpdate(comp.uid, { frequencyHz: v, valueLabel: `${v}Hz` })}
            />
          ) : comp.category === 'speaker' ? (
            <SegmentedButtons
              label="معاوقة السماعة"
              options={['4Ω', '8Ω', '16Ω']}
              active={`${comp.resistanceOhm ?? 8}Ω`}
              onSelect={(opt) => {
                const r = parseInt(opt, 10);
                onUpdate(comp.uid, { resistanceOhm: r, value: r, valueLabel: `${r}Ω ${comp.powerRating ?? 3}W` });
              }}
            />
          ) : (
            <RangeRow
              label="جهد التشغيل"
              value={comp.voltageRating ?? 5}
              min={3}
              max={12}
              step={1}
              suffix="V"
              onChange={(v) => onUpdate(comp.uid, { voltageRating: v, value: v, valueLabel: `${v}V BEEP` })}
            />
          )}
        </div>
      );

    case 'audio_amp':
      return (
        <div className="space-y-2.5">
          <SegmentedButtons
            label="طراز المضخم"
            options={['LM386', 'PAM8403', 'TDA2030']}
            active={comp.variant ?? 'LM386'}
            onSelect={(v) => onUpdate(comp.uid, { variant: v, code: v, valueLabel: v })}
          />
          <RangeRow
            label="مستوى الكسب (Gain)"
            value={comp.pwmDuty ?? 60}
            min={0}
            max={100}
            step={5}
            suffix="%"
            onChange={(v) => onUpdate(comp.uid, { pwmDuty: v })}
          />
        </div>
      );

    case 'rc_lc_filter':
      return (
        <div className="space-y-2.5">
          <SegmentedButtons
            label="نوع المرشح"
            options={['LP-RC', 'HP-RC', 'LP-LC']}
            active={comp.variant ?? 'LP-RC'}
            onSelect={(v) => onUpdate(comp.uid, { variant: v, valueLabel: `${v} ${comp.frequencyHz ?? 1000}Hz` })}
          />
          <RangeRow
            label="تردد القطع fc"
            value={comp.frequencyHz ?? 1000}
            min={50}
            max={20000}
            step={50}
            suffix="Hz"
            onChange={(v) => onUpdate(comp.uid, { frequencyHz: v, value: v, valueLabel: `${comp.variant ?? 'LP-RC'} ${v}Hz` })}
          />
        </div>
      );

    // === Switches & Protection ===
    case 'push_button':
      return (
        <div className="space-y-2">
          <SegmentedButtons
            label="الوضع الطبيعي"
            options={['NO', 'NC']}
            active={comp.variant ?? 'NO'}
            onSelect={(v) => onUpdate(comp.uid, { variant: v, code: `BTN-${v}`, valueLabel: v })}
          />
          <button
            type="button"
            onClick={() => onUpdate(comp.uid, { switchClosed: !comp.switchClosed })}
            className={`w-full h-9 rounded-xl text-xs font-bold ${comp.switchClosed ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-800'}`}
          >
            {comp.switchClosed ? 'مضغوط (Active)' : 'محرر (Released)'}
          </button>
        </div>
      );

    case 'limit_switch':
    case 'estop_switch':
    case 'reed_switch':
    case 'tilt_sensor':
      return (
        <button
          type="button"
          onClick={() => onUpdate(comp.uid, { switchClosed: comp.category === 'estop_switch' ? comp.switchClosed === false : !comp.switchClosed })}
          className={`w-full h-10 rounded-xl text-xs font-bold ${
            comp.category === 'estop_switch'
              ? comp.switchClosed === false ? 'bg-red-600 text-white' : 'bg-emerald-600 text-white'
              : comp.switchClosed ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-800'
          }`}
        >
          {comp.category === 'estop_switch'
            ? comp.switchClosed === false ? 'إعادة ضبط الطوارئ (Reset)' : 'ضغط إيقاف الطوارئ E-STOP'
            : comp.category === 'reed_switch'
            ? comp.switchClosed ? 'المغناطيس قريب (مغلق)' : 'تقريب مغناطيس'
            : comp.switchClosed ? 'مفعّل ON' : 'غير مفعّل OFF'}
        </button>
      );

    case 'slide_switch':
    case 'rotary_switch':
      return (
        <SegmentedButtons
          label="الموضع"
          options={comp.category === 'rotary_switch' ? ['1', '2', '3', '4'] : ['1', '2']}
          active={String(comp.switchPos ?? 1)}
          onSelect={(v) => onUpdate(comp.uid, { switchPos: parseInt(v, 10), valueLabel: `POS ${v}` })}
        />
      );

    case 'thermal_breaker':
      return (
        <div className="space-y-2">
          <RangeRow
            label="تيار الفصل"
            value={comp.currentRating ?? 5}
            min={1}
            max={30}
            step={1}
            suffix="A"
            onChange={(v) => onUpdate(comp.uid, { currentRating: v, value: v, valueLabel: `${v}A BRK` })}
          />
          <button
            type="button"
            onClick={() => onUpdate(comp.uid, { switchClosed: comp.switchClosed === false })}
            className="w-full h-8 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold"
          >
            {comp.switchClosed === false ? 'إعادة تشغيل القاطع' : 'فصل القاطع يدوياً'}
          </button>
        </div>
      );

    case 'mov_varistor':
      return (
        <RangeRow
          label="جهد الانهيار (Clamp)"
          value={comp.voltageRating ?? 275}
          min={30}
          max={420}
          step={5}
          suffix="V"
          onChange={(v) => onUpdate(comp.uid, { voltageRating: v, value: v, valueLabel: `${v}V MOV` })}
        />
      );

    case 'contactor':
      return (
        <div className="space-y-2">
          <SegmentedButtons
            label="جهد الملف"
            options={['12V', '24V', '220V']}
            active={`${comp.voltageRating ?? 24}V`}
            onSelect={(opt) => onUpdate(comp.uid, { voltageRating: parseInt(opt, 10), valueLabel: `${opt} ${comp.currentRating ?? 40}A` })}
          />
          <button
            type="button"
            onClick={() => onUpdate(comp.uid, { triggerActive: !comp.triggerActive })}
            className={`w-full h-8 rounded-lg text-xs font-bold ${comp.triggerActive ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-800'}`}
          >
            {comp.triggerActive ? 'تشغيل يدوي: ON' : 'تشغيل يدوي: OFF'}
          </button>
        </div>
      );

    // === Motors & Drivers ===
    case 'bldc_motor':
    case 'esc_driver':
      return (
        <RangeRow
          label="نسبة الخانق (PWM Throttle)"
          value={comp.pwmDuty ?? 45}
          min={0}
          max={100}
          step={5}
          suffix="%"
          onChange={(v) => onUpdate(comp.uid, { pwmDuty: v })}
        />
      );

    case 'darlington_array':
      return (
        <SegmentedButtons
          label="طراز المصفوفة"
          options={['ULN2803', 'ULN2003']}
          active={comp.variant ?? 'ULN2803'}
          onSelect={(v) => onUpdate(comp.uid, { variant: v, code: v, valueLabel: v === 'ULN2803' ? '8×500mA' : '7×500mA' })}
        />
      );

    // === Sensors ===
    case 'gas_sensor':
      return (
        <div className="space-y-2">
          <SegmentedButtons
            label="نوع حساس الغاز"
            options={['MQ-2', 'MQ-3', 'MQ-7', 'MQ-135']}
            active={comp.variant ?? 'MQ-2'}
            onSelect={(v) => onUpdate(comp.uid, { variant: v, code: v })}
          />
          <RangeRow
            label={`التركيز (${getSensorDisplayText(comp)})`}
            value={comp.sensorLevel ?? 18}
            min={0}
            max={100}
            step={2}
            suffix="%"
            onChange={(v) => onUpdate(comp.uid, { sensorLevel: v, valueLabel: `${Math.round(v * 10)} ppm` })}
          />
        </div>
      );

    case 'dht_sensor':
      return (
        <div className="space-y-2">
          <SegmentedButtons
            label="الطراز"
            options={['DHT11', 'DHT22']}
            active={comp.variant ?? 'DHT22'}
            onSelect={(v) => onUpdate(comp.uid, { variant: v, code: v })}
          />
          <RangeRow
            label="الرطوبة النسبية"
            value={comp.sensorLevel ?? 55}
            min={0}
            max={100}
            step={1}
            suffix="% RH"
            onChange={(v) => onUpdate(comp.uid, { sensorLevel: v, valueLabel: `${v}% RH` })}
          />
        </div>
      );

    case 'current_sensor':
      return (
        <SegmentedButtons
          label="مدى القياس"
          options={['5A', '20A', '30A']}
          active={`${comp.currentRating ?? 20}A`}
          onSelect={(opt) => onUpdate(comp.uid, { currentRating: parseInt(opt, 10), valueLabel: opt })}
        />
      );

    case 'touch_keypad':
      return (
        <div className="grid grid-cols-4 gap-1" dir="ltr">
          {['0','1','2','3','4','5','6','7','8','9','A','B'].map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => onUpdate(comp.uid, { keyPressed: k })}
              className={`h-7 rounded-md font-mono text-xs font-bold border ${
                comp.keyPressed === k ? 'bg-[#C2521D] text-white border-[#C2521D]' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
              }`}
            >
              {k}
            </button>
          ))}
        </div>
      );

    case 'ldr':
    case 'ntc':
    case 'ptc':
    case 'ds18b20':
    case 'mlx90614':
    case 'pir_sensor':
    case 'ultrasonic':
    case 'us_transducer':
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
    case 'hall_sensor':
    case 'pulse_sensor':
    case 'emg_ecg_sensor':
    case 'touch_sensor':
    case 'electret_mic':
      return (
        <RangeRow
          label={`القراءة الحية: ${getSensorDisplayText(comp)}`}
          value={comp.sensorLevel ?? 50}
          min={comp.category === 'ntc' || comp.category === 'ptc' || comp.category === 'ds18b20' ? -10 : 0}
          max={comp.category === 'ntc' || comp.category === 'ptc' || comp.category === 'ds18b20' ? 120 : 100}
          step={1}
          suffix="%"
          onChange={(v) => onUpdate(comp.uid, { sensorLevel: v })}
        />
      );

    // === Logic, Mixed-Signal, Wireless & Memory ===
    case 'digital_delay':
      return (
        <RangeRow
          label="زمن التأخير"
          value={comp.delaySec ?? 5}
          min={0.5}
          max={60}
          step={0.5}
          suffix="s"
          onChange={(v) => onUpdate(comp.uid, { delaySec: v, value: v, valueLabel: `${v}s DLY` })}
        />
      );

    case 'opamp':
      return (
        <RangeRow
          label="معامل التكبير (Gain)"
          value={comp.value}
          min={1}
          max={100}
          step={1}
          suffix="×"
          onChange={(v) => onUpdate(comp.uid, { value: v, valueLabel: `Gain ${v}×` })}
        />
      );

    case 'comparator':
    case 'volt_supervisor':
      return (
        <RangeRow
          label="الجهد المرجعي Vref"
          value={comp.value}
          min={0.5}
          max={12}
          step={0.1}
          suffix="V"
          onChange={(v) => onUpdate(comp.uid, { value: v, valueLabel: `Vref ${v.toFixed(1)}V` })}
        />
      );

    case 'flip_flop':
      return (
        <div className="space-y-2">
          <SegmentedButtons
            label="النوع"
            options={['D', 'JK']}
            active={comp.variant ?? 'D'}
            onSelect={(v) => onUpdate(comp.uid, { variant: v, valueLabel: `${v}-FF Q=${comp.switchClosed ? 1 : 0}` })}
          />
          <button
            type="button"
            onClick={() => onUpdate(comp.uid, { switchClosed: !comp.switchClosed })}
            className="w-full h-9 rounded-xl bg-[#C2521D] text-white text-xs font-bold"
          >
            إرسال نبضة CLK — Q = {comp.switchClosed ? 1 : 0}
          </button>
        </div>
      );

    case 'counter_ic':
    case 'shift_reg':
    case 'analog_mux':
      return (
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold">
            {comp.category === 'analog_mux' ? 'القناة' : 'القيمة'}: <span className="font-mono text-[#C2521D]">{comp.digitValue ?? 0}</span>
          </span>
          <div className="flex gap-1.5" dir="ltr">
            <button
              type="button"
              onClick={() => onUpdate(comp.uid, { digitValue: ((comp.digitValue ?? 0) + 1) % (comp.category === 'analog_mux' ? 8 : 10) })}
              className="px-3 h-8 rounded-lg bg-[#C2521D] text-white text-xs font-bold"
            >
              +1
            </button>
            <button
              type="button"
              onClick={() => onUpdate(comp.uid, { digitValue: 0 })}
              className="px-3 h-8 rounded-lg bg-slate-200 dark:bg-slate-700 text-xs font-bold"
            >
              Reset
            </button>
          </div>
        </div>
      );

    case 'dac_ic':
      return (
        <RangeRow
          label={`الخرج: ${(((comp.sensorLevel ?? 50) / 100) * 5).toFixed(2)}V`}
          value={Math.round(((comp.sensorLevel ?? 50) / 100) * 4095)}
          min={0}
          max={4095}
          step={15}
          suffix="LSB"
          onChange={(v) => onUpdate(comp.uid, { sensorLevel: (v / 4095) * 100 })}
        />
      );

    case 'bt_hc05':
    case 'rf_module':
      return (
        <div className="space-y-2">
          {comp.category === 'rf_module' && (
            <SegmentedButtons
              label="تردد الوحدة"
              options={['NRF24L01', 'RF 433MHz']}
              active={comp.variant ?? 'NRF24L01'}
              onSelect={(v) => onUpdate(comp.uid, { variant: v, code: v === 'NRF24L01' ? 'NRF24L01' : 'RF433', valueLabel: v === 'NRF24L01' ? '2.4 GHz' : '433 MHz' })}
            />
          )}
          <button
            type="button"
            onClick={() => onUpdate(comp.uid, { wirelessConnected: !comp.wirelessConnected })}
            className={`w-full h-9 rounded-xl text-xs font-bold ${comp.wirelessConnected ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-800'}`}
          >
            {comp.wirelessConnected ? 'متصل لاسلكياً ✓ (اضغط للفصل)' : 'بدء الاقتران / الإرسال'}
          </button>
        </div>
      );

    case 'eeprom_ic':
    case 'microsd_module':
      return (
        <button
          type="button"
          onClick={() => onUpdate(comp.uid, { digitValue: (comp.digitValue ?? 0) + 1 })}
          className="w-full h-9 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold"
        >
          تسجيل سجل جديد (المسجل: {comp.digitValue ?? 0})
        </button>
      );

    // === Lab Instruments ===
    case 'multimeter':
      return (
        <SegmentedButtons
          label="وضع القياس"
          options={['V', 'I', 'R']}
          active={comp.meterMode ?? 'V'}
          onSelect={(v) => onUpdate(comp.uid, { meterMode: v as 'V' | 'I' | 'R', valueLabel: `MODE: ${v}` })}
        />
      );

    default:
      return null;
  }
}
