import type { BoardComponent, ComponentCategory } from '../types';

export interface ComponentQuickGuide {
  whatIsIt: string;
  howToRun: string;
  neededWith: string;
}

export interface MissingPartSuggestion {
  id: string;
  catalogId: string;
  labelAr: string;
  reasonAr: string;
  severity: 'critical' | 'warning' | 'tip';
}

const GUIDE_BY_CAT: Partial<Record<ComponentCategory, ComponentQuickGuide>> = {
  source: {
    whatIsIt: 'ده مصدر الكهرباء الأساسي (تيار مستمر DC) اللي بيغذي الدائرة كلها.',
    howToRun: 'وصّل الطرف الموجب (+) ببداية الدائرة والسالب (−) بنهايتها أو بالأرضي GND.',
    neededWith: 'مقاومة وحمل (زي LED أو محرك) ومفتاح للتحكم.',
  },
  li_ion_cell: {
    whatIsIt: 'بطارية ليثيوم قابلة للشحن (3.7V–4.2V) تيارها قوي للمشاريع المحمولة.',
    howToRun: 'وصّل (+) بالدائرة و(−) بالأرضي، وتأكد من وجود حماية أو شاحن TP4056.',
    neededWith: 'لوحة حماية BMS أو وحدة شحن TP4056.',
  },
  ac_mains: {
    whatIsIt: 'كهرباء مترددة عالية (220V~) — خطر لو وصلت مباشرة لمكونات صغيرة.',
    howToRun: 'لازم تعدّي الأول على فيوز حماية ومحول خافض أو ريلاي عازل.',
    neededWith: 'فيوز زجاجي + محول خافض + أرضي حماية PE.',
  },
  resistor: {
    whatIsIt: 'بتقلل التيار وبتحمي الليدات والرقائق الحساسة من الاحتراق.',
    howToRun: 'ركّبها على التوالي قبل الـ LED أو الحمل، وعدّل قيمتها بالسلايدر.',
    neededWith: 'مصدر تغذية وحمل (زي LED أو ترانزستور).',
  },
  potentiometer: {
    whatIsIt: 'مقاومة متغيرة بتلفها بإيدك عشان تتحكم في الإضاءة أو الجهد أو الصوت.',
    howToRun: 'وصّل الطرفين الجانبيين بالتغذية والأرضي، وخد الخرج من الطرف الأوسط.',
    neededWith: 'بطارية وحمل أو شاشة قياس.',
  },
  capacitor: {
    whatIsIt: 'بيخزن شحنة كهربائية وبينعّم الجهد ويشيل التموجات والضوضاء.',
    howToRun: 'وصّله بالتوازي مع التغذية وانتبه للقطبية (+ و −) في المكثف الإلكتروني.',
    neededWith: 'مصدر تغذية أو منظم جهد.',
  },
  led: {
    whatIsIt: 'لمبة صغيرة بتنوّر لما يعدّي فيها تيار في الاتجاه الصح (+ للأنود).',
    howToRun: 'وصّلها على التوالي مع مقاومة عشان متتحرقش من الجهد الزائد.',
    neededWith: 'مقاومة ثابتة + بطارية.',
  },
  led_rgb: {
    whatIsIt: 'ليد بيطلّع أي لون تختاره (أحمر/أخضر/أزرق/مختلط).',
    howToRun: 'وصّل التغذية والأرضي واختار اللون من شريط الخصائص تحت.',
    neededWith: 'مصدر 5V أو مقاومة حماية.',
  },
  diode: {
    whatIsIt: 'بيعدّي التيار في اتجاه واحد بس وبيحمي الدائرة من عكس القطبية والارتداد.',
    howToRun: 'وصّل الأنود بالموجب والكاثود (عنده الخط الفضي) ناحية الحمل.',
    neededWith: 'مصدر تغذية أو بالتوازي عكسي مع محرك/ريلاي.',
  },
  zener: {
    whatIsIt: 'بيثبّت الجهد عند قيمة معينة (زي 3.3V أو 5.1V) لحماية الدوائر.',
    howToRun: 'وصّله معكوس بالتوازي مع الحمل بعد مقاومة حادة للتيار.',
    neededWith: 'مقاومة ثابتة على التوالي + مصدر تغذية.',
  },
  regulator: {
    whatIsIt: 'منظم بيحوّل أي جهد أعلى لخرج ثابت وآمن (مثلاً 5V أو 12V أو 3.3V).',
    howToRun: 'وصّل IN بالموجب العالي وGND بالأرضي وخد الخرج الثابت من OUT.',
    neededWith: 'مصدر تغذية + أرضي GND + مكثف تنعيم.',
  },
  buck_boost: {
    whatIsIt: 'محول كفاءته عالية لخفض (Buck) أو رفع (Boost) الجهد المستمر.',
    howToRun: 'وصّل IN+ وIN− بالمصدر واضبط جهد الخرج Vout من السلايدر.',
    neededWith: 'مصدر طاقة DC + أرضي GND + مكثف تنعيم.',
  },
  dc_motor: {
    whatIsIt: 'محرك كهربائي بيلف لما توصّله بجهد مستمر وبتعكس اتجاهه بعكس القطبين.',
    howToRun: 'وصّل (+) و(−) بمصدر مناسب، وركّب دايود حماية أو H-Bridge للتحكم.',
    neededWith: 'دايود 1N4007 + مصدر طاقة.',
  },
  water_pump: {
    whatIsIt: 'مضخة مياه صغيرة بتنقل الميّه من الخزان السفلي للعلوي.',
    howToRun: 'لازم تجهّز «خزان المياه والأنابيب» من شريط البيئة الأول عشان متتحرقش جافة!',
    neededWith: 'خزان مياه (بيئة) + مصدر 12V + دايود حماية.',
  },
  servo: {
    whatIsIt: 'محرك دقيق بيلف بزاوية محددة من 0° لـ 180° بإشارة PWM.',
    howToRun: 'وصّله بتغذية 5V وأرضي وحرّك سلايدر الزاوية لتشوف الذراع بيلف.',
    neededWith: 'منظم 7805 (5V) + أرضي GND.',
  },
  stepper: {
    whatIsIt: 'محرك خطوي دقيق جداً للروبوتات والطابعات ثلاثية الأبعاد.',
    howToRun: 'وصّله بمشغل A4988 أو ULN2003 وحرّك الخطوات من شريط الضبط.',
    neededWith: 'مشغل A4988 + تغذية DC.',
  },
  relay: {
    whatIsIt: 'مفتاح كهربائي معزول بيسمحلك تشغّل حمل قوي بإشارة ضعيفة آمنة.',
    howToRun: 'غذّي طرفي الملف (COIL) لتقفيل تلامس الحمل (COM ↔ NO).',
    neededWith: 'دايود حماية 1N4007 + مصدر تحكم.',
  },
  fuse: {
    whatIsIt: 'عنصر أمان بينقطع فوراً لو التيار زاد عشان يحمي باقي الدائرة من الحريق.',
    howToRun: 'ركّبه على التوالي في خط الموجب أو اللايف (L) بعد المصدر مباشرة.',
    neededWith: 'مصدر تغذية وحمل.',
  },
  ground: {
    whatIsIt: 'نقطة المرجع الصفرية (0V) اللي بتقفل الدائرة وبتقيس كل الجهود بالنسبة لها.',
    howToRun: 'وصّل بيها الطرف السالب لكل المصادر وأرجل GND في الشرائح.',
    neededWith: 'كل الدوائر التي فيها شرائح أو منظمات.',
  },
  switch: {
    whatIsIt: 'مفتاح تشغيل/إيقاف لفتح أو غلق مرور التيار في الدائرة.',
    howToRun: 'ركّبه على التوالي مع الحمل واضغط عليه عشان تفتح أو تقفل.',
    neededWith: 'مصدر تغذية وحمل.',
  },
  push_button: {
    whatIsIt: 'زرار ضاغط لحظي (NO مفتوح طبيعياً / NC مغلق طبيعياً).',
    howToRun: 'ركّبه على التوالي واضغطه من شريط الخصائص لاختبار الإشارة.',
    neededWith: 'مصدر تغذية وحمل أو مدخل شريحة.',
  },
  transformer: {
    whatIsIt: 'محول بيخفض أو يرفع جهد الـ AC وبيعزل الدائرة أمانياً.',
    howToRun: 'وصّل الدخل بالـ AC والخرج بقنطرة توحيد لو عايز DC.',
    neededWith: 'مصدر AC + فيوز + قنطرة توحيد.',
  },
  bridge: {
    whatIsIt: 'بتحوّل التيار المتردد AC لتيار مستمر DC نابض.',
    howToRun: 'وصّل طرفي (~) بالمحول أو الـ AC، وخد الـ DC من (+) و(−).',
    neededWith: 'مكثف إلكتروليتي للتنعيم.',
  },
  multimeter: {
    whatIsIt: 'جهاز قياس رقمي بيقرأ الجهد (V) والتيار (A) والمقاومة (Ω).',
    howToRun: 'وصّل طرفيه على النقطتين اللي عايز تقيسهم وشغّل المحاكاة.',
    neededWith: 'دائرة شغالة لقياسها.',
  },
  oscilloscope: {
    whatIsIt: 'بيعرض شكل الموجة الكهربائية حي وترددها وسعتها.',
    howToRun: 'وصّل طرف (1) بالإشارة و(2) بالأرضي GND وشغّل الدائرة.',
    neededWith: 'مصدر AC أو مولد إشارات/نبضات.',
  },
  solar_cell: {
    whatIsIt: 'بتحوّل ضوء الشمس لكهرباء مستمرة حسب شدة الإضاءة وزاوية السقوط.',
    howToRun: 'فعّل «الضوء والشمس» من زر البيئة واضبط Lux والزاوية.',
    neededWith: 'وسط الضوء (بيئة) + حمل أو شاحن MPPT.',
  },
  load_cell: {
    whatIsIt: 'حساس وزن دقيق بيقيس الكتلة بالجرام والكيلو جرام.',
    howToRun: 'فعّل «الحركة والوزن» من زر البيئة وحرّك سلايدر الوزن.',
    neededWith: 'تغذية 5V + وسط الوزن.',
  },
  pulse_sensor: {
    whatIsIt: 'حساس نبض القلب (BPM) لقياس النبض في حالات الراحة والمجهود والاضطراب.',
    howToRun: 'فعّل «النبض والجهد الحيوي» من زر البيئة عشان تظهر القراءة الحية.',
    neededWith: 'شاشة OLED + تغذية + أرضي GND.',
  },
  mb102_psu: {
    whatIsIt: 'وحدة تغذية لوحة تجارب بتديك جهد جاهز وثابت 3.3V أو 5V.',
    howToRun: 'اختار الجهد من السلايدر ووصّل (+) و(−) باللوحة أو الدائرة.',
    neededWith: 'لوحة تجارب أو دوائر منطقية 3.3V/5V.',
  },
  breadboard_full: {
    whatIsIt: 'لوحة تجارب كاملة (830 نقطة) لترتيب الدائرة وتجربتها بدون لحام.',
    howToRun: 'وصّل خطوط التغذية (+) و(−) من وحدة MB102 أو بطارية.',
    neededWith: 'وحدة تغذية MB102 وأسلاك جامبر.',
  },
  incandescent_bulb: {
    whatIsIt: 'لمبة فتيلة اختبار (6V أو 12V) بتنوّر دافي وبتتحرق لو الجهد زاد.',
    howToRun: 'وصّل طرفيها بمصدر الجهد المناسب أو عبر مفتاح/ريلاي.',
    neededWith: 'بطارية 9V/12V ومفتاح.',
  },
  lamp_220v: {
    whatIsIt: 'مصباح قدرة 220V مخصص لتجارب العزل مع الريلاي والترياك.',
    howToRun: 'وصّله دايماً عن طريق ريلاي أو كونتاكتور + فيوز حماية.',
    neededWith: 'فيوز + ريلاي + مصدر AC.',
  },
  heater_load: {
    whatIsIt: 'سخان مقاوم خزفي لاختبار القدرة والحرارة بالدرجات المئوية.',
    howToRun: 'وصّله بمصدر قدرة واضبط مقاومته (Ω) وقدرته (W) من التونر.',
    neededWith: 'مصدر قدرة ومؤشر حرارة أو مروحة تبريد.',
  },
};

export function getComponentQuickGuide(
  comp: Pick<BoardComponent, 'category' | 'nameAr'> & { descriptionAr?: string; keySpec?: string }
): ComponentQuickGuide {
  const found = GUIDE_BY_CAT[comp.category];
  if (found) return found;
  return {
    whatIsIt: comp.descriptionAr || `${comp.nameAr} — مكوّن إلكتروني جاهز للتوصيل والمحاكاة.`,
    howToRun: 'وصّل أطرافه في الدائرة من وضع «الأسلاك»، وعدّل قيمته يدوياً بعد تحديده.',
    neededWith: comp.keySpec || 'مصدر تغذية مناسب وأرضي GND عند الحاجة.',
  };
}

const DC_SOURCE_CATS: ComponentCategory[] = [
  'source',
  'li_ion_cell',
  'mb102_psu',
  'solar_cell',
  'teg_gen',
  'pulse_gen',
  'usb_c',
  'func_gen',
];

const GROUND_CATS: ComponentCategory[] = ['ground', 'pe_earth', 'pe_cable'];
const RESISTOR_CATS: ComponentCategory[] = ['resistor', 'potentiometer', 'cc_source', 'rheostat'];
const FUSE_CATS: ComponentCategory[] = ['fuse', 'thermal_breaker', 'fuse_holder'];
const DIODE_CATS: ComponentCategory[] = ['diode', 'schottky', 'tvs_diode'];
const CAP_CATS: ComponentCategory[] = ['capacitor', 'cap_film', 'supercap'];
const REGULATOR_CATS: ComponentCategory[] = ['regulator', 'buck_boost', 'mb102_psu'];

const NEED_GND_CATS = new Set<ComponentCategory>([
  'regulator',
  'buck_boost',
  'mcu',
  'logic',
  'timer',
  'opamp',
  'comparator',
  'oled_display',
  'tft_display',
  'lcd_16x2',
  'sensor',
  'ds18b20',
  'dht_sensor',
  'pulse_sensor',
  'emg_ecg_sensor',
  'servo',
]);

const NEED_DC_SOURCE_CATS = new Set<ComponentCategory>([
  'led',
  'led_rgb',
  'led_bicolor',
  'laser_diode',
  'zener',
  'regulator',
  'buck_boost',
  'dc_motor',
  'water_pump',
  'solenoid',
  'relay',
  'electric_bell',
  'stepper',
  'incandescent_bulb',
  'heater_load',
  'mcu',
  'logic',
  'timer',
  'opamp',
  'comparator',
  'oled_display',
  'tft_display',
  'lcd_16x2',
  'sensor',
  'ds18b20',
  'dht_sensor',
  'pulse_sensor',
  'emg_ecg_sensor',
  'load_cell',
  'led_strip',
]);

const INDUCTIVE_LOAD_CATS = new Set<ComponentCategory>([
  'dc_motor',
  'water_pump',
  'solenoid',
  'relay',
  'electric_bell',
]);

const LED_PROTECT_CATS = new Set<ComponentCategory>(['led', 'led_rgb', 'led_bicolor', 'laser_diode']);

/**
 * Returns ONLY the missing companion parts required by THIS specific newly-placed component.
 * Excludes any part family already present on the board or already clicked/dismissed once.
 */
export function getMissingPartsForComponent(
  comp: BoardComponent,
  allComponents: BoardComponent[],
  addedOrDismissedIds: Set<string>
): MissingPartSuggestion[] {
  const hasAny = (cats: ComponentCategory[]) =>
    allComponents.some((c) => c.uid !== comp.uid && cats.includes(c.category));

  const suggestions: MissingPartSuggestion[] = [];
  const push = (item: MissingPartSuggestion, alreadyPresent: boolean) => {
    if (alreadyPresent) return;
    if (addedOrDismissedIds.has(item.id) || addedOrDismissedIds.has(item.catalogId)) return;
    suggestions.push(item);
  };

  const cat = comp.category;

  // AC mains & high voltage
  if (cat === 'ac_mains') {
    push(
      {
        id: 'need-fuse',
        catalogId: 'type-fuse',
        labelAr: 'فيوز زجاجي',
        reasonAr: 'حماية أساسية من القصر وزيادة التيار.',
        severity: 'critical',
      },
      hasAny(FUSE_CATS)
    );
    push(
      {
        id: 'need-pe',
        catalogId: 'type-pe-earth',
        labelAr: 'تأريض حماية (PE)',
        reasonAr: 'يأمّن الدائرة عند تشغيل مصدر 220V.',
        severity: 'warning',
      },
      hasAny(['pe_earth', 'pe_cable'])
    );
  }

  // Step-down / Step-up AC Transformer
  if (cat === 'transformer') {
    push(
      {
        id: 'need-ac',
        catalogId: 'type-source-ac',
        labelAr: 'مصدر AC',
        reasonAr: 'لتغذية الملف الابتدائي للمحول.',
        severity: 'critical',
      },
      hasAny(['ac_mains'])
    );
    push(
      {
        id: 'need-fuse',
        catalogId: 'type-fuse',
        labelAr: 'فيوز زجاجي',
        reasonAr: 'لحماية المحول من التيار الزائد.',
        severity: 'critical',
      },
      hasAny(FUSE_CATS)
    );
    push(
      {
        id: 'need-bridge',
        catalogId: 'type-bridge',
        labelAr: 'قنطرة توحيد',
        reasonAr: 'لتحويل خرج المحول (AC) إلى (DC).',
        severity: 'warning',
      },
      hasAny(['bridge', 'half_rectifier'])
    );
  }

  // Bridge rectifier (NO reverse loop back to transformer)
  if (cat === 'bridge' || cat === 'half_rectifier') {
    push(
      {
        id: 'need-cap',
        catalogId: 'type-capacitor-electrolytic',
        labelAr: 'مكثف إلكتروليتي',
        reasonAr: 'لتنعيم خرج الـ DC وتقليل التموج.',
        severity: 'warning',
      },
      hasAny(CAP_CATS)
    );
  }

  // Regulators & Buck/Boost converters (مخفض/رافع كهربا)
  if (cat === 'regulator' || cat === 'buck_boost') {
    push(
      {
        id: 'need-dc',
        catalogId: 'type-source-dc',
        labelAr: 'بطارية DC',
        reasonAr: 'مصدر تغذية دخل للمنظم/المحول.',
        severity: 'critical',
      },
      hasAny(DC_SOURCE_CATS)
    );
    push(
      {
        id: 'need-gnd',
        catalogId: 'type-ground',
        labelAr: 'أرضي GND',
        reasonAr: 'مرجع صفري (0V) لتنظيم الخرج صح.',
        severity: 'warning',
      },
      hasAny(GROUND_CATS)
    );
    push(
      {
        id: 'need-cap',
        catalogId: 'type-capacitor-electrolytic',
        labelAr: 'مكثف إلكتروليتي',
        reasonAr: 'لتثبيت وتنعيم جهد الخرج.',
        severity: 'tip',
      },
      hasAny(CAP_CATS)
    );
  }

  // Li-Ion battery
  if (cat === 'li_ion_cell') {
    push(
      {
        id: 'need-bms',
        catalogId: 'type-bms',
        labelAr: 'لوحة حماية BMS',
        reasonAr: 'لحماية خلية الليثيوم من القصر والتفريغ الزائد.',
        severity: 'warning',
      },
      hasAny(['bms'])
    );
    push(
      {
        id: 'need-tp4056',
        catalogId: 'type-tp4056',
        labelAr: 'شاحن TP4056',
        reasonAr: 'لشحن الخلية بأمان من مصدر 5V.',
        severity: 'tip',
      },
      hasAny(['tp4056'])
    );
  }

  // LEDs & Lasers
  if (LED_PROTECT_CATS.has(cat)) {
    push(
      {
        id: 'need-resistor',
        catalogId: 'type-resistor',
        labelAr: 'مقاومة ثابتة',
        reasonAr: 'ضرورية على التوالي عشان الليد ميتحرقش!',
        severity: 'critical',
      },
      hasAny(RESISTOR_CATS)
    );
  }

  // Zener diode
  if (cat === 'zener') {
    push(
      {
        id: 'need-resistor',
        catalogId: 'type-resistor',
        labelAr: 'مقاومة ثابتة',
        reasonAr: 'تحد التيار المار في دايود الزينر.',
        severity: 'critical',
      },
      hasAny(RESISTOR_CATS)
    );
  }

  // 220V Lamp
  if (cat === 'lamp_220v') {
    push(
      {
        id: 'need-relay',
        catalogId: 'type-relay',
        labelAr: 'ريلاي 5V',
        reasonAr: 'لعزل والتحكم الآمن في حمل 220V.',
        severity: 'warning',
      },
      hasAny(['relay', 'ssr'])
    );
    push(
      {
        id: 'need-fuse',
        catalogId: 'type-fuse',
        labelAr: 'فيوز زجاجي',
        reasonAr: 'حماية إلزامية على خط الـ 220V.',
        severity: 'critical',
      },
      hasAny(FUSE_CATS)
    );
    push(
      {
        id: 'need-ac',
        catalogId: 'type-source-ac',
        labelAr: 'مصدر AC',
        reasonAr: 'لتشغيل مصباح الـ 220V.',
        severity: 'critical',
      },
      hasAny(['ac_mains'])
    );
  }

  // Stepper motor
  if (cat === 'stepper') {
    push(
      {
        id: 'need-stepper-drv',
        catalogId: 'type-stepper-driver',
        labelAr: 'مشغل A4988',
        reasonAr: 'للتحكم في خطوات واتجاه المحرك الخطوي.',
        severity: 'warning',
      },
      hasAny(['stepper_driver', 'darlington_array'])
    );
  }

  // Servo motor
  if (cat === 'servo') {
    push(
      {
        id: 'need-reg-5v',
        catalogId: 'type-regulator',
        labelAr: 'منظم 7805',
        reasonAr: 'لتوفير تغذية 5V ثابتة وآمنة للسيرفو.',
        severity: 'warning',
      },
      hasAny(REGULATOR_CATS)
    );
  }

  // Inductive loads
  if (INDUCTIVE_LOAD_CATS.has(cat)) {
    push(
      {
        id: 'need-diode',
        catalogId: 'type-diode',
        labelAr: 'دايود 1N4007',
        reasonAr: 'حماية Flyback من الجهد العكسي عند الفصل.',
        severity: 'warning',
      },
      hasAny(DIODE_CATS)
    );
  }

  // Pulse sensor
  if (cat === 'pulse_sensor') {
    push(
      {
        id: 'need-oled',
        catalogId: 'type-oled',
        labelAr: 'شاشة OLED',
        reasonAr: 'لعرض نبضات القلب (BPM) مباشرة.',
        severity: 'tip',
      },
      hasAny(['oled_display', 'tft_display', 'lcd_16x2'])
    );
  }

  // Breadboard
  if (cat === 'breadboard_full') {
    push(
      {
        id: 'need-mb102',
        catalogId: 'bench-mb102-psu',
        labelAr: 'وحدة MB102',
        reasonAr: 'تغذية جاهزة 3.3V/5V لخطوط لوحة التجارب.',
        severity: 'tip',
      },
      hasAny(['mb102_psu'])
    );
  }

  // Generic DC source check for components that need DC power
  if (NEED_DC_SOURCE_CATS.has(cat)) {
    push(
      {
        id: 'need-dc',
        catalogId: 'type-source-dc',
        labelAr: 'بطارية DC',
        reasonAr: 'لتشغيل هذا المكوّن على اللوحة.',
        severity: 'critical',
      },
      hasAny(DC_SOURCE_CATS)
    );
  }

  // Generic ground check for ICs/sensors/displays
  if (NEED_GND_CATS.has(cat)) {
    push(
      {
        id: 'need-gnd',
        catalogId: 'type-ground',
        labelAr: 'أرضي GND',
        reasonAr: 'مرجع صفري (0V) لتشغيل الطرف الأرضي.',
        severity: 'warning',
      },
      hasAny(GROUND_CATS)
    );
  }

  // If passive resistor/capacitor was placed alone with no source at all, keep it quiet (no nagging).
  // Filter duplicates by catalogId just in case.
  const seen = new Set<string>();
  return suggestions.filter((s) => {
    if (seen.has(s.catalogId)) return false;
    seen.add(s.catalogId);
    return true;
  }).slice(0, 4);
}
