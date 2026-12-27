import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { CatalogEntry, ComponentCategory } from '../types';
import { PartThumbnail } from './RealisticPartSVG';
import { MEGA_CATALOG_ENTRIES } from '../data/megaCatalog';
import { STATIC_NAMED_CATALOG_ENTRIES } from '../data/staticVariantsCatalog';
import { BENCH_CATALOG_ENTRIES } from '../data/benchCatalog';
import { ToolHelpButton } from './ToolHelpTip';

interface Props {
  open: boolean;
  onClose: () => void;
  onAddComponent: (entry: CatalogEntry) => void;
}

interface SidebarGroup {
  id: string;
  labelAr: string;
  subtitleAr: string;
  categories: ComponentCategory[];
  includeIds?: string[];
}

const SIDEBAR_GROUPS: SidebarGroup[] = [
  {
    id: 'sources',
    labelAr: 'المصادر',
    subtitleAr: 'بطاريات DC/Li-Ion، AC، مولد نبضات، خلية شمسية، TEG، USB-C، أرضي PE/GND، وسلك جامبر.',
    categories: ['source', 'li_ion_cell', 'mb102_psu', 'ac_mains', 'pulse_gen', 'solar_cell', 'teg_gen', 'transformer', 'regulator', 'usb_c', 'ground', 'pe_earth', 'jumper_wire'],
  },
  {
    id: 'adv_power',
    labelAr: 'طاقة متقدمة',
    subtitleAr: 'شواحن TP4056/شمسية/لاسلكية، BMS، Buck/Boost، عاكس DC→AC، ديمر AC، ومرشحات طاقة.',
    categories: ['tp4056', 'bms', 'solar_charger', 'wireless_charger', 'buck_boost', 'cc_source', 'dc_ac_inverter', 'ac_dimmer', 'ac_line_filter', 'supercap', 'toroid', 'ssr', 'thermal_timer'],
  },
  {
    id: 'basic',
    labelAr: 'أساسية',
    subtitleAr: 'مقاومات، بوتنشيوميتر، تريمر، ريوستات، مكثفات إلكتروليتي/سيراميك/فيلم/متغير، وملفات.',
    categories: ['resistor', 'potentiometer', 'trimmer', 'rheostat', 'capacitor', 'cap_film', 'cap_var', 'inductor', 'inductor_var'],
  },
  {
    id: 'semi',
    labelAr: 'أشباه الموصلات',
    subtitleAr: 'دايودات، شوتكي، زينر، فاركتور، TVS، قنطرة ومقوم، BJT، MOSFET، IGBT، SCR، ترياك، داياك وعوازل.',
    categories: ['diode', 'schottky', 'zener', 'varactor', 'tvs_diode', 'bridge', 'half_rectifier', 'bjt', 'mosfet', 'igbt', 'scr', 'triac', 'diac', 'optocoupler', 'optotriac', 'digital_isolator'],
  },
  {
    id: 'io_display',
    labelAr: 'شاشات وصوت',
    subtitleAr: 'LED عادي/ثنائي/RGB/بار/مصفوفة، شاشات 7-Seg/LCD/OLED/TFT/E-Ink، بازر، سماعة، مايك ومضخم.',
    categories: ['led', 'led_bicolor', 'led_rgb', 'led_bar', 'led_matrix', 'led_strip', 'incandescent_bulb', 'lamp_220v', 'seven_seg', 'lcd_16x2', 'oled_display', 'tft_display', 'eink_display', 'buzzer_active', 'buzzer_passive', 'speaker', 'electret_mic', 'audio_amp', 'rc_lc_filter', 'voltage_divider', 'laser_diode', 'keypad_4x4', 'touch_keypad', 'joystick', 'rotary_encoder'],
  },
  {
    id: 'sensors',
    labelAr: 'حساسات',
    subtitleAr: 'ضوء، حرارة، رطوبة، حركة، مسافة، غاز، دخان، لهب، مياه، ضغط، وزن، جيروسكوب، لون، تيار، نبض ولمس.',
    categories: ['ldr', 'ntc', 'ptc', 'sensor', 'ds18b20', 'dht_sensor', 'mlx90614', 'pir_sensor', 'ultrasonic', 'us_transducer', 'ir_receiver', 'gas_sensor', 'smoke_sensor', 'flame_sensor', 'dust_sensor', 'soil_moisture', 'water_level', 'water_flow', 'pressure_sensor', 'load_cell', 'tilt_sensor', 'mpu6050', 'angle_sensor', 'piezo_vib', 'color_sensor', 'hall_sensor', 'current_sensor', 'pulse_sensor', 'emg_ecg_sensor', 'touch_sensor'],
  },
  {
    id: 'protection',
    labelAr: 'مفاتيح وحماية',
    subtitleAr: 'أزرار ومفاتيح ضاغطة/منزلقة/قلابة/دوّارة/حدية/طوارئ/مغناطيسية، فيوز، قاطع، MOV، ريلاي وكونتاكتور.',
    categories: ['push_button', 'slide_switch', 'switch', 'rotary_switch', 'limit_switch', 'estop_switch', 'reed_switch', 'fuse', 'thermal_breaker', 'mov_varistor', 'relay', 'contactor'],
  },
  {
    id: 'motors',
    labelAr: 'محركات وحركة',
    subtitleAr: 'محرك DC، سيرفو، ستيبر، BLDC، ESC، سولينويد، مضخة مياه، مروحة تبريد وخلية بلتيير.',
    categories: ['dc_motor', 'servo', 'stepper', 'bldc_motor', 'esc_driver', 'solenoid', 'water_pump', 'dc_fan', 'peltier', 'heater_load', 'electric_bell'],
  },
  {
    id: 'logic',
    labelAr: 'تحكم ومنطق',
    subtitleAr: 'H-Bridge، A4988، دارلينجتون، NE555، تأخير رقمي، Op-Amp، مقارن، بوابات منطقية، عدادات، DAC/ADC، كريستال وEMI.',
    categories: ['h_bridge', 'stepper_driver', 'darlington_array', 'timer', 'digital_delay', 'opamp', 'comparator', 'logic', 'flip_flop', 'counter_ic', 'shift_reg', 'analog_mux', 'level_shifter', 'volt_supervisor', 'dac_ic', 'adc_ic', 'emi_filter', 'crystal', 'resonator'],
  },
  {
    id: 'wireless',
    labelAr: 'اتصالات وذاكرة',
    subtitleAr: 'متحكمات Arduino/ESP، ساعة RTC، ذاكرة EEPROM، قارئ MicroSD، بلوتوث HC-05 وراديو NRF24/433MHz.',
    categories: ['mcu', 'rtc_ds3231', 'eeprom_ic', 'microsd_module', 'bt_hc05', 'rf_module'],
  },
  {
    id: 'instruments',
    labelAr: 'أجهزة قياس',
    subtitleAr: 'فولتميتر، أميتر، أوميتر، ملتيميتر رقمي، أوسيلوسكوب ومحلل منطقي حي.',
    categories: ['voltmeter', 'ammeter', 'ohmmeter', 'multimeter', 'oscilloscope', 'logic_analyzer', 'func_gen'],
  },
  {
    id: 'bench',
    labelAr: 'لوحات وملحقات',
    subtitleAr: 'اللوحات وقواعد التركيب، أسلاك الجامبر والكابلات والموصلات، وسائط التبريد، وعدة اللحام والأحمال.',
    categories: [
      'breadboard_full',
      'breadboard_half',
      'breadboard_mini',
      'perfboard',
      'pcb_board',
      'ic_socket',
      'relay_socket',
      'fuse_holder',
      'battery_holder',
      'jumper_bundle',
      'alligator_clip',
      'usb_cable',
      'pin_header',
      'pe_cable',
      'heatsink',
      'thermal_pad',
      'enclosure_box',
      'mb102_psu',
      'func_gen',
      'soldering_kit',
      'incandescent_bulb',
      'led_strip',
      'lamp_220v',
      'heater_load',
      'electric_bell',
    ],
    includeIds: [
      'static-dc-jack',
      'static-terminal-block',
      'static-source-dc-psu',
      'type-oscilloscope',
      'type-multimeter',
      'type-dc-fan',
      'type-solar-cell',
    ],
  },
  {
    id: 'all',
    labelAr: 'الكل',
    subtitleAr: 'مكتبة ثابتة شاملة لجميع المكونات والرقائق المطلوبة — كل عنصر مربوط بمحرك المحاكاة والضبط اليدوي.',
    categories: [],
  },
];

/**
 * Strict rule: EXACTLY ONE card per real component type.
 * Users tune values, units, ratings, and interactive states manually via ComponentInspector.
 */
export const UNIQUE_COMPONENT_CATALOG: CatalogEntry[] = [
  // === المصادر ===
  {
    id: 'type-source-dc',
    code: 'BAT-9V',
    nameAr: 'بطارية 9V',
    nameEn: '9V Alkaline Battery',
    category: 'source',
    categoryAr: 'المصادر',
    packageType: 'Module',
    value: 9,
    unit: 'V',
    valueLabel: '9V',
    voltageRating: 9,
    currentRating: 1,
    resistanceOhm: 0.4,
    polarized: true,
    descriptionAr: 'مصدر جهد مستمر قابل لضبط الجهد (V) وأقصى تيار (mA / A).',
    keySpec: 'ضبط يدوي: الجهد (V) · التيار (mA/A)',
  },
  {
    id: 'type-source-ac',
    code: 'AC-SRC',
    nameAr: 'مصدر متردد AC',
    nameEn: 'AC Mains Source',
    category: 'ac_mains',
    categoryAr: 'المصادر',
    packageType: 'Module',
    value: 220,
    unit: 'VAC',
    valueLabel: '220V~',
    voltageRating: 220,
    currentRating: 10,
    frequencyHz: 50,
    descriptionAr: 'مصدر تيار متردد قابل لضبط الجهد (V) والتيار (A) والتردد (Hz).',
    keySpec: 'ضبط يدوي: الجهد (V) · التردد (Hz) · التيار (A)',
  },
  {
    id: 'type-transformer',
    code: 'TR-220/12',
    nameAr: 'محول خافض',
    nameEn: 'Step-Down Transformer',
    category: 'transformer',
    categoryAr: 'المصادر',
    packageType: 'THT',
    value: 12,
    unit: 'VAC',
    valueLabel: '220→12V',
    voltageRating: 12,
    currentRating: 2,
    turnsRatio: 220 / 12,
    descriptionAr: 'محول عازل لخفض الجهد المتردد — قابل لضبط جهد الخرج والتيار.',
    keySpec: 'ضبط يدوي: جهد الثانوي (V) · التيار (A)',
  },
  {
    id: 'type-regulator',
    code: 'L7805',
    nameAr: 'منظم 7805',
    nameEn: 'L7805 +5V Linear Regulator',
    category: 'regulator',
    categoryAr: 'المصادر',
    packageType: 'TO-220',
    value: 5,
    unit: 'V',
    valueLabel: '5.0V',
    voltageRating: 35,
    currentRating: 1.5,
    vOut: 5,
    dropoutV: 2,
    descriptionAr: 'يثبّت جهد الخرج المستمر — قابل لضبط جهد الخرج والتيار.',
    keySpec: 'ضبط يدوي: جهد الخرج (V) · التيار (A)',
  },
  {
    id: 'type-ground',
    code: 'GND',
    nameAr: 'أرضي (مرجع 0V)',
    nameEn: 'Ground Reference',
    category: 'ground',
    categoryAr: 'المصادر',
    packageType: 'THT',
    value: 0,
    unit: 'V',
    valueLabel: '0V',
    descriptionAr: 'نقطة المرجع الكهربائي الصفري والحماية الأرضية.',
    keySpec: 'مرجع الجهد 0V / PE',
  },

  // === أساسية ===
  {
    id: 'type-resistor',
    code: 'R',
    nameAr: 'مقاومة ثابتة (ضبط يدوي)',
    nameEn: 'Fixed Resistor',
    category: 'resistor',
    categoryAr: 'أساسية',
    packageType: 'Axial',
    value: 470,
    unit: 'Ω',
    valueLabel: '470 Ω',
    powerRating: 0.25,
    tolerance: '±5%',
    descriptionAr: 'تتغير حلقات الألوان تلقائياً لحظة تعديل قيمتها يدوياً.',
    keySpec: 'ضبط يدوي: Ω / kΩ / MΩ · القدرة (W)',
  },
  {
    id: 'type-potentiometer',
    code: 'POT',
    nameAr: 'مقاومة متغيرة (بوتنشيوميتر)',
    nameEn: 'Potentiometer',
    category: 'potentiometer',
    categoryAr: 'أساسية',
    packageType: 'THT',
    value: 10000,
    unit: 'Ω',
    valueLabel: '10 kΩ',
    powerRating: 0.5,
    descriptionAr: 'مقبض تحكم تفاعلي يمكنك تدويره أثناء تشغيل الدائرة مباشرة.',
    keySpec: 'ضبط يدوي: Ω / kΩ / MΩ · مقبض مباشر %',
  },
  {
    id: 'type-capacitor-electrolytic',
    code: 'C-EL',
    nameAr: 'مكثف إلكتروليتي',
    nameEn: 'Electrolytic Capacitor',
    category: 'capacitor',
    categoryAr: 'أساسية',
    packageType: 'Radial',
    value: 100e-6,
    unit: 'F',
    valueLabel: '100 µF',
    voltageRating: 25,
    polarized: true,
    isElectrolytic: true,
    descriptionAr: 'مكثف مستقطب (+ / −) للتنعيم والتخزين — قابل لتعديل السعة والجهد.',
    keySpec: 'مستقطب · pF / nF / µF · أقصى جهد (V)',
  },
  {
    id: 'type-capacitor-ceramic',
    code: 'C-CER',
    nameAr: 'مكثف سيراميك',
    nameEn: 'Ceramic Capacitor',
    category: 'capacitor',
    categoryAr: 'أساسية',
    packageType: 'Radial',
    value: 100e-9,
    unit: 'F',
    valueLabel: '100 nF',
    voltageRating: 50,
    polarized: false,
    isElectrolytic: false,
    descriptionAr: 'مكثف غير مستقطب للمرشحات وفصل الضوضاء عالية التردد.',
    keySpec: 'غير مستقطب · pF / nF / µF · أقصى جهد (V)',
  },
  {
    id: 'type-inductor',
    code: 'L',
    nameAr: 'ملف خانق',
    nameEn: 'Inductor / Choke Coil',
    category: 'inductor',
    categoryAr: 'أساسية',
    packageType: 'Axial',
    value: 10e-3,
    unit: 'H',
    valueLabel: '10 mH',
    currentRating: 1,
    resistanceOhm: 0.5,
    descriptionAr: 'ملف نحاسي لتخزين الطاقة المغناطيسية ومرشحات التردد.',
    keySpec: 'ضبط يدوي: µH / mH / H · التيار (A)',
  },

  // === أشباه الموصلات ===
  {
    id: 'type-led',
    code: 'LED-R',
    nameAr: 'LED أحمر',
    nameEn: 'Red 5mm LED',
    category: 'led',
    categoryAr: 'أشباه الموصلات',
    packageType: 'Radial',
    value: 2,
    unit: 'V',
    valueLabel: '2.0V',
    voltageRating: 5,
    currentRating: 0.02,
    forwardVoltage: 2.0,
    colorVariant: '#EF4444',
    polarized: true,
    descriptionAr: 'يضيء عند الانحياز الأمامي — قابل لضبط جهد التشغيل والتيار واللون.',
    keySpec: 'ضبط يدوي: Vf (V) · التيار (mA) · اللون',
  },
  {
    id: 'type-diode',
    code: '1N4007',
    nameAr: 'دايود 1N4007',
    nameEn: '1N4007 Rectifier Diode',
    category: 'diode',
    categoryAr: 'أشباه الموصلات',
    packageType: 'Axial',
    value: 0.7,
    unit: 'V',
    valueLabel: '0.7V / 1A',
    voltageRating: 1000,
    currentRating: 1,
    forwardVoltage: 0.7,
    polarized: true,
    descriptionAr: 'يسمح بمرور التيار في اتجاه واحد ويمنع العكسي.',
    keySpec: 'ضبط يدوي: Vf (V) · التيار (A)',
  },
  {
    id: 'type-zener',
    code: 'ZENER',
    nameAr: 'دايود زينر',
    nameEn: 'Zener Diode',
    category: 'zener',
    categoryAr: 'أشباه الموصلات',
    packageType: 'Axial',
    value: 5.1,
    unit: 'V',
    valueLabel: '5.1V',
    voltageRating: 5.1,
    zenerVoltage: 5.1,
    forwardVoltage: 0.7,
    currentRating: 0.1,
    powerRating: 0.5,
    polarized: true,
    descriptionAr: 'يثبّت الجهد عند جهد الانهيار العكسي (Vz).',
    keySpec: 'ضبط يدوي: جهد الانهيار (V) · التيار (mA)',
  },
  {
    id: 'type-bridge',
    code: 'KBPC3510',
    nameAr: 'قنطرة توحيد كاملة',
    nameEn: 'Bridge Rectifier',
    category: 'bridge',
    categoryAr: 'أشباه الموصلات',
    packageType: 'THT',
    value: 1000,
    unit: 'V',
    valueLabel: '1.4V drop',
    voltageRating: 1000,
    currentRating: 10,
    forwardVoltage: 1.4,
    descriptionAr: 'تحوّل التيار المتردد AC إلى تيار مستمر نابض DC.',
    keySpec: 'توحيد موجة كاملة · ضبط التيار (A)',
  },
  {
    id: 'type-bjt',
    code: '2N2222A',
    nameAr: 'ترانزستور 2N2222',
    nameEn: '2N2222A NPN BJT',
    category: 'bjt',
    categoryAr: 'أشباه الموصلات',
    packageType: 'TO-92',
    value: 200,
    unit: 'hFE',
    valueLabel: 'NPN',
    voltageRating: 40,
    currentRating: 0.8,
    descriptionAr: 'ترانزستور ثنائي القطبية للتكبير والتبديل الإلكتروني.',
    keySpec: 'أطراف B / C / E · جهد القاعدة 0.65V',
  },
  {
    id: 'type-mosfet',
    code: 'IRFZ44N',
    nameAr: 'MOSFET IRFZ44N',
    nameEn: 'IRFZ44N N-Channel MOSFET',
    category: 'mosfet',
    categoryAr: 'أشباه الموصلات',
    packageType: 'TO-220',
    value: 55,
    unit: 'V',
    valueLabel: '55V',
    voltageRating: 55,
    currentRating: 49,
    resistanceOhm: 0.05,
    descriptionAr: 'مفتاح قدرة عالي الكفاءة يعمل بالجهد على البوابة (Gate).',
    keySpec: 'أطراف G / D / S · مقاومة تشغيل منخفضة',
  },

  // === مفاتيح وحماية ===
  {
    id: 'type-fuse',
    code: 'FUSE',
    nameAr: 'فيوز زجاجي',
    nameEn: 'Glass Cartridge Fuse',
    category: 'fuse',
    categoryAr: 'مفاتيح وحماية',
    packageType: 'Axial',
    value: 1,
    unit: 'A',
    valueLabel: '1A',
    currentRating: 1,
    resistanceOhm: 0.1,
    descriptionAr: 'ينصهر لحماية الدائرة إذا تجاوز التيار القيمة المضبوطة.',
    keySpec: 'ضبط يدوي: تيار القطع (mA / A)',
  },
  {
    id: 'type-switch',
    code: 'SW-SPST',
    nameAr: 'مفتاح قلاب (Toggle SPST)',
    nameEn: 'Toggle Switch',
    category: 'switch',
    categoryAr: 'مفاتيح وحماية',
    packageType: 'THT',
    value: 1,
    unit: 'state',
    valueLabel: 'ON / OFF',
    descriptionAr: 'اضغط عليه على اللوحة أو من المحرر لفتح أو إغلاق الدائرة.',
    keySpec: 'تحكم مباشر: مغلق ON / مفتوح OFF',
  },

  // === منطق ومتحكمات ===
  {
    id: 'type-logic',
    code: '74HC08',
    nameAr: 'بوابة 74HC08 (AND)',
    nameEn: '74HC08 Quad AND Gate',
    category: 'logic',
    categoryAr: 'منطق ومتحكمات',
    packageType: 'DIP-14',
    value: 5,
    unit: 'V',
    valueLabel: '5V AND',
    voltageRating: 5.5,
    isIC: true,
    descriptionAr: 'دائرة منطقية رقمية — تحذير فوري عند تجاوز جهد التغذية.',
    keySpec: 'مدخل A / B · مخرج Y · تغذية 5V',
  },
  {
    id: 'type-timer',
    code: 'NE555P',
    nameAr: 'مؤقت NE555',
    nameEn: 'NE555 Precision Timer',
    category: 'timer',
    categoryAr: 'منطق ومتحكمات',
    packageType: 'DIP-8',
    value: 15,
    unit: 'V',
    valueLabel: '5-15V',
    voltageRating: 15,
    isIC: true,
    descriptionAr: 'شريحة توليد نبضات ومؤقتات قياسية.',
    keySpec: 'توليد نبضات HIGH / LOW',
  },
  {
    id: 'type-mcu',
    code: 'ATmega328P',
    nameAr: 'متحكم دقيق (Arduino/ESP8266/ESP32)',
    nameEn: 'Microcontroller IC',
    category: 'mcu',
    categoryAr: 'منطق ومتحكمات',
    packageType: 'Module',
    value: 5.5,
    unit: 'V',
    valueLabel: '5V MCU',
    voltageRating: 5.5,
    isIC: true,
    descriptionAr: 'متحكم دقيق مع حماية فورية ضد عكس القطبية أو الجهد الزائد.',
    keySpec: 'تغذية قصوى 5.5V',
  },

  // === حساسات ومرحلات ===
  {
    id: 'type-sensor',
    code: 'LM35DZ',
    nameAr: 'حساس حرارة LM35',
    nameEn: 'Temperature Sensor LM35',
    category: 'sensor',
    categoryAr: 'حساسات ومرحلات',
    packageType: 'TO-92',
    value: 30,
    unit: 'V',
    valueLabel: '10mV/°C',
    voltageRating: 30,
    descriptionAr: 'حساس قياس حرارة خطي يخرج 10mV لكل درجة مئوية.',
    keySpec: 'تغذية 4–30V DC',
  },
  {
    id: 'type-relay',
    code: 'SRD-05V',
    nameAr: 'ريلاي 5V',
    nameEn: '5V Electromagnetic Relay',
    category: 'relay',
    categoryAr: 'حساسات ومرحلات',
    packageType: 'THT',
    value: 5,
    unit: 'V',
    valueLabel: '5V 10A',
    voltageRating: 5,
    currentRating: 10,
    resistanceOhm: 70,
    descriptionAr: 'مفتاح كهرومغناطيسي معزول للتحكم بأحمال عالية عبر ملف منخفض الجهد.',
    keySpec: 'ضبط يدوي: جهد الملف (V) · تيار التلامس (A)',
  },

  // === 1. محركات وحركة (Motors & Actuators) ===
  {
    id: 'type-dc-motor',
    code: 'M-DC',
    nameAr: 'محرك DC عادي',
    nameEn: 'DC Brushed Motor',
    category: 'dc_motor',
    categoryAr: 'محركات وحركة',
    packageType: 'Module',
    value: 12,
    unit: 'V',
    valueLabel: '12V',
    voltageRating: 12,
    currentRating: 1.5,
    resistanceOhm: 12,
    descriptionAr: 'يحسب السرعة (RPM) واتجاه الدوران (CW/CCW) وتيار الحمل/الاحتراق.',
    keySpec: 'ضبط يدوي: الجهد · التيار · الحمل الميكانيكي %',
  },
  {
    id: 'type-servo',
    code: 'SG90',
    nameAr: 'محرك سيرفو SG90',
    nameEn: 'SG90 Micro Servo Motor',
    category: 'servo',
    categoryAr: 'محركات وحركة',
    packageType: 'Module',
    value: 5,
    unit: 'V',
    valueLabel: '5V PWM',
    voltageRating: 6,
    currentRating: 0.6,
    servoAngle: 90,
    descriptionAr: 'يستجيب لإشارة PWM مع دوران حي للذراع من 0° حتى 180°.',
    keySpec: 'ضبط يدوي: زاوية الدوران 0–180° · حماية >6V',
  },
  {
    id: 'type-stepper',
    code: 'NEMA17',
    nameAr: 'محرك خطوي (Stepper)',
    nameEn: 'Bipolar Stepper Motor',
    category: 'stepper',
    categoryAr: 'محركات وحركة',
    packageType: 'Module',
    value: 12,
    unit: 'V',
    valueLabel: '1.8°/step',
    voltageRating: 12,
    currentRating: 1.2,
    resistanceOhm: 22,
    descriptionAr: 'مؤشر خطوات دوّار حي مع تحكم يدوي بالخطوة واتجاه الدوران.',
    keySpec: 'ضبط يدوي: عدد الخطوات · تيار الملف',
  },
  {
    id: 'type-solenoid',
    code: 'SOL-12V',
    nameAr: 'ملف سولينويد (Solenoid)',
    nameEn: 'Linear Solenoid Actuator',
    category: 'solenoid',
    categoryAr: 'محركات وحركة',
    packageType: 'Module',
    value: 12,
    unit: 'V',
    valueLabel: '12V',
    voltageRating: 12,
    currentRating: 1.2,
    resistanceOhm: 14,
    descriptionAr: 'ينجذب الذراع المعدني للداخل لحظة تغذية الملف بالجهد الكافي.',
    keySpec: 'ضبط يدوي: الجهد · مقاومة الملف',
  },
  {
    id: 'type-water-pump',
    code: 'PUMP',
    nameAr: 'مضخة مياه صغيرة',
    nameEn: 'Mini DC Water Pump',
    category: 'water_pump',
    categoryAr: 'محركات وحركة',
    packageType: 'Module',
    value: 12,
    unit: 'V',
    valueLabel: '2.4 L/min',
    voltageRating: 12,
    currentRating: 1.0,
    resistanceOhm: 18,
    descriptionAr: 'يحسب معدل التدفق (L/min) مع حركة دافعة دوّارة حية.',
    keySpec: 'ضبط يدوي: الجهد · التيار · الحمل %',
  },
  {
    id: 'type-peltier',
    code: 'TEC1-12706',
    nameAr: 'خلية بلتيير (Peltier)',
    nameEn: 'Thermoelectric Peltier Module',
    category: 'peltier',
    categoryAr: 'محركات وحركة',
    packageType: 'Module',
    value: 12,
    unit: 'V',
    valueLabel: 'ΔT ±28°C',
    voltageRating: 12,
    currentRating: 4.5,
    resistanceOhm: 2.8,
    descriptionAr: 'تبريد وتسخين كهروحراري يتغير اتجاهه فوراً بعكس القطبية.',
    keySpec: 'ضبط يدوي: الجهد · التيار · ΔT°C',
  },
  {
    id: 'type-dc-fan',
    code: 'FAN-12V',
    nameAr: 'مروحة تبريد (DC Fan)',
    nameEn: 'Brushless DC Cooling Fan',
    category: 'dc_fan',
    categoryAr: 'محركات وحركة',
    packageType: 'Module',
    value: 12,
    unit: 'V',
    valueLabel: '3200 RPM',
    voltageRating: 12,
    currentRating: 0.4,
    resistanceOhm: 45,
    descriptionAr: 'مروحة تبريد بريش متحركة تحسب RPM حسب الجهد المطبق.',
    keySpec: 'ضبط يدوي: الجهد · السرعة · التيار',
  },

  // === 2. طاقة متقدمة (Advanced Power & Battery) ===
  {
    id: 'type-tp4056',
    code: 'TP4056',
    nameAr: 'وحدة شحن Li-Ion (TP4056)',
    nameEn: 'TP4056 Li-Ion Charger',
    category: 'tp4056',
    categoryAr: 'طاقة متقدمة',
    packageType: 'Module',
    value: 5,
    unit: 'V',
    valueLabel: '4.2V 1A',
    voltageRating: 5.5,
    currentRating: 1.0,
    descriptionAr: 'مؤشرا LED أحمر (شحن) وأخضر (اكتمال) مع حماية ضد دخل >6V.',
    keySpec: 'ضبط يدوي: تيار الشحن (mA) · خرج 4.2V',
  },
  {
    id: 'type-bms',
    code: 'BMS-1S',
    nameAr: 'لوحة حماية BMS 1S',
    nameEn: 'BMS 1S 3.7V Protection Board',
    category: 'bms',
    categoryAr: 'طاقة متقدمة',
    packageType: 'Module',
    value: 3.7,
    unit: 'V',
    valueLabel: '1S/2S/3S',
    voltageRating: 12.6,
    currentRating: 4.0,
    bmsSeries: 1,
    descriptionAr: 'تقطع الدائرة تلقائياً عند تجاوز الجهد أو حدوث قصر/تيار زائد.',
    keySpec: 'اختيار 1S / 2S / 3S · تيار الفصل (A)',
  },
  {
    id: 'type-buck-boost',
    code: 'LM2596',
    nameAr: 'محول Buck LM2596',
    nameEn: 'LM2596 Step-Down Buck Converter',
    category: 'buck_boost',
    categoryAr: 'طاقة متقدمة',
    packageType: 'Module',
    value: 5,
    unit: 'V',
    valueLabel: '5.0V',
    vOut: 5,
    voltageRating: 35,
    currentRating: 3.0,
    buckMode: 'buck',
    descriptionAr: 'مبدل LM2596 / MT3608 مع مسمار Trimmer لضبط جهد الخرج يدوياً.',
    keySpec: 'تبديل Buck/Boost · ضبط Vout · تيار (A)',
  },
  {
    id: 'type-supercap',
    code: 'SCAP',
    nameAr: 'مكثف فائق (Supercapacitor)',
    nameEn: 'EDLC Supercapacitor',
    category: 'supercap',
    categoryAr: 'طاقة متقدمة',
    packageType: 'Radial',
    value: 1,
    unit: 'F',
    valueLabel: '1 F',
    voltageRating: 5.5,
    polarized: true,
    isElectrolytic: true,
    descriptionAr: 'سعة ضخمة بالفاراد مع حماية صارمة من عكس القطبية أو تجاوز الجهد.',
    keySpec: 'ضبط يدوي: السعة (F) · أقصى جهد (V)',
  },
  {
    id: 'type-toroid',
    code: 'TOR-L',
    nameAr: 'ملف حلقي (Toroid Inductor)',
    nameEn: 'Toroidal Ferrite Inductor',
    category: 'toroid',
    categoryAr: 'طاقة متقدمة',
    packageType: 'THT',
    value: 100e-6,
    unit: 'H',
    valueLabel: '100 µH',
    currentRating: 3.0,
    resistanceOhm: 0.25,
    descriptionAr: 'ملف حلقي بقلب فيرايت للترشيح العالي وتقليل التداخل الكهرومغناطيسي.',
    keySpec: 'ضبط يدوي: µH / mH · التيار (A)',
  },
  {
    id: 'type-ssr',
    code: 'SSR-25A',
    nameAr: 'ريلاي الحالة الصلبة (SSR)',
    nameEn: 'Solid State Relay',
    category: 'ssr',
    categoryAr: 'طاقة متقدمة',
    packageType: 'Module',
    value: 25,
    unit: 'A',
    valueLabel: '25A AC/DC',
    voltageRating: 240,
    currentRating: 25,
    descriptionAr: 'مفتاح معزول ضوئياً يتحكم بأحمال عالية بدون أجزاء ميكانيكية.',
    keySpec: 'تشغيل يدوي/إشارة · ضبط تيار الحمل (A)',
  },
  {
    id: 'type-thermal-timer',
    code: 'TH-TMR',
    nameAr: 'مؤقت حراري (Thermal Timer)',
    nameEn: 'Thermal Cutoff & Timer',
    category: 'thermal_timer',
    categoryAr: 'طاقة متقدمة',
    packageType: 'Module',
    value: 65,
    unit: '°C',
    valueLabel: '65°C / 5s',
    tripTempC: 65,
    delaySec: 5,
    descriptionAr: 'يفصل الخرج تلقائياً عند تجاوز درجة الحرارة المضبوطة بعد زمن تأخير.',
    keySpec: 'ضبط يدوي: حرارة الفصل (°C) · التأخير (s)',
  },

  // === 3. شاشات وواجهات (Displays, IO & Wireless) ===
  {
    id: 'type-led-matrix',
    code: 'MAX7219',
    nameAr: 'مصفوفة LED (8×8 Matrix)',
    nameEn: '8x8 LED Dot Matrix',
    category: 'led_matrix',
    categoryAr: 'شاشات وواجهات',
    packageType: 'Module',
    value: 5,
    unit: 'V',
    valueLabel: '8x8 LED',
    voltageRating: 5.5,
    currentRating: 0.3,
    descriptionAr: 'عرض أشكال ورموز ضوئية حية مع سطوع يتناسب مع جهد التغذية.',
    keySpec: 'اختيار الشكل (قلب/ابتسامة/سهم/كامل)',
  },
  {
    id: 'type-led-bar',
    code: 'BAR-10',
    nameAr: 'شريط LED (Bar Graph)',
    nameEn: '10-Segment LED Bar Graph',
    category: 'led_bar',
    categoryAr: 'شاشات وواجهات',
    packageType: 'DIP-16',
    value: 5,
    unit: 'V',
    valueLabel: '10-SEG',
    voltageRating: 5.5,
    currentRating: 0.2,
    descriptionAr: 'مؤشر مستوى من 10 شرائح خضراء/صفراء/حمراء تعكس مستوى الجهد.',
    keySpec: 'ضبط جهد المدى الكامل (V)',
  },
  {
    id: 'type-oled',
    code: 'SSD1306',
    nameAr: 'شاشة OLED (SSD1306)',
    nameEn: 'OLED I2C Display',
    category: 'oled_display',
    categoryAr: 'شاشات وواجهات',
    packageType: 'Module',
    value: 3.3,
    unit: 'V',
    valueLabel: '128×64',
    voltageRating: 5,
    currentRating: 0.05,
    descriptionAr: 'تعرض الجهد والتيار الحقيقيين للدائرة مباشرة عند التغذية.',
    keySpec: 'قراءة حية V / mA · أقصى جهد 5V',
  },
  {
    id: 'type-tft',
    code: 'ST7735',
    nameAr: 'شاشة TFT ملونة',
    nameEn: 'Color TFT LCD Display',
    category: 'tft_display',
    categoryAr: 'شاشات وواجهات',
    packageType: 'Module',
    value: 3.3,
    unit: 'V',
    valueLabel: 'RGB TFT',
    voltageRating: 5,
    currentRating: 0.1,
    descriptionAr: 'شاشة ملونة مبسطة تعرض أشرطة قياس عند تشغيل الدائرة.',
    keySpec: 'حماية جهد >5V · تغذية 3.3/5V',
  },
  {
    id: 'type-keypad',
    code: 'KEY-4x4',
    nameAr: 'لوحة مفاتيح (4×4 Keypad)',
    nameEn: '4x4 Matrix Keypad',
    category: 'keypad_4x4',
    categoryAr: 'شاشات وواجهات',
    packageType: 'Module',
    value: 5,
    unit: 'V',
    valueLabel: '16 KEYS',
    voltageRating: 5.5,
    descriptionAr: 'مفاتيح تفاعلية يمكنك الضغط عليها مباشرة من محرر الخصائص.',
    keySpec: 'أزرار حية 0–9 و A–D و * #',
  },
  {
    id: 'type-joystick',
    code: 'KY-023',
    nameAr: 'جويستيك (Analog Joystick)',
    nameEn: 'Dual-Axis Analog Joystick',
    category: 'joystick',
    categoryAr: 'شاشات وواجهات',
    packageType: 'Module',
    value: 5,
    unit: 'V',
    valueLabel: 'X / Y',
    voltageRating: 5.5,
    descriptionAr: 'عصا تحكم تناظرية ثنائية المحور مع ضبط يدوي للمحورين X و Y.',
    keySpec: 'تحكم مباشر X / Y (−100 إلى +100)',
  },
  {
    id: 'type-encoder',
    code: 'KY-040',
    nameAr: 'روتاري إنكودر (Rotary Encoder)',
    nameEn: 'Incremental Rotary Encoder',
    category: 'rotary_encoder',
    categoryAr: 'شاشات وواجهات',
    packageType: 'Module',
    value: 5,
    unit: 'V',
    valueLabel: 'CLK/DT',
    voltageRating: 5.5,
    descriptionAr: 'قرص دوّار يولّد نبضات عدّ تصاعدية وتنازلية حية.',
    keySpec: 'تدوير يدوي ± خطوة · تصفير العداد',
  },
  {
    id: 'type-ir',
    code: 'VS1838B',
    nameAr: 'مستقبل أشعة تحت الحمراء (IR)',
    nameEn: 'IR 38kHz Receiver',
    category: 'ir_receiver',
    categoryAr: 'شاشات وواجهات',
    packageType: 'THT',
    value: 5,
    unit: 'V',
    valueLabel: '38 kHz',
    voltageRating: 5.5,
    descriptionAr: 'مستقبل إشارات ريموت مع أزرار اختبار لأوامر التشغيل والصوت.',
    keySpec: 'إرسال أوامر IR اختبارية حية',
  },
  {
    id: 'type-laser',
    code: 'KY-008',
    nameAr: 'باعث ليزر صغير',
    nameEn: 'Laser Diode Module',
    category: 'laser_diode',
    categoryAr: 'شاشات وواجهات',
    packageType: 'Module',
    value: 2.2,
    unit: 'V',
    valueLabel: '5mW',
    forwardVoltage: 2.2,
    currentRating: 0.05,
    colorVariant: '#EF4444',
    descriptionAr: 'يطلق شعاع ليزر متماسك على اللوحة مع حماية احتراق التيار الزائد.',
    keySpec: 'ضبط يدوي: التيار (mA) · لون الشعاع',
  },

  // === 4. تحكم وتكبير وحماية (Driver & Control ICs) ===
  {
    id: 'type-h-bridge',
    code: 'L298N',
    nameAr: 'دارة H-Bridge (L298N/DRV8833)',
    nameEn: 'Dual H-Bridge Motor Driver',
    category: 'h_bridge',
    categoryAr: 'تحكم وحماية',
    packageType: 'Module',
    value: 12,
    unit: 'V',
    valueLabel: '2A PWM',
    voltageRating: 35,
    currentRating: 2.0,
    pwmDuty: 75,
    descriptionAr: 'تحكم كامل في اتجاه (FWD/REV/BRAKE) وسرعة (PWM %) المحركات.',
    keySpec: 'اتجاه FWD/REV/BRAKE · PWM 0–100%',
  },
  {
    id: 'type-stepper-driver',
    code: 'A4988',
    nameAr: 'مشغل ستيبر (A4988)',
    nameEn: 'Stepper Motor Driver',
    category: 'stepper_driver',
    categoryAr: 'تحكم وحماية',
    packageType: 'Module',
    value: 12,
    unit: 'V',
    valueLabel: '1/16 STEP',
    voltageRating: 35,
    currentRating: 2.0,
    descriptionAr: 'تجزئة خطوات Microstepping وإرسال نبضات Step يدوياً.',
    keySpec: 'تجزئة 1/1 حتى 1/16 · إرسال خطوات',
  },
  {
    id: 'type-cc-source',
    code: 'LM317-CC',
    nameAr: 'منظم تيار ثابت (LM317 CC)',
    nameEn: 'Constant Current Source',
    category: 'cc_source',
    categoryAr: 'تحكم وحماية',
    packageType: 'TO-220',
    value: 0.35,
    unit: 'A',
    valueLabel: '350 mA',
    voltageRating: 35,
    currentRating: 1.5,
    descriptionAr: 'يحافظ على تيار ثابت لليدات القدرة والليزر رغم تغير جهد الدخل.',
    keySpec: 'ضبط يدوي: التيار الثابت (mA / A)',
  },
  {
    id: 'type-optotriac',
    code: 'MOC3021',
    nameAr: 'عازل ضوئي ترياك (MOC3021)',
    nameEn: 'Opto-Isolated Triac Driver',
    category: 'optotriac',
    categoryAr: 'تحكم وحماية',
    packageType: 'DIP-6',
    value: 400,
    unit: 'V',
    valueLabel: 'ISO 400V',
    voltageRating: 400,
    currentRating: 1.0,
    descriptionAr: 'يعزل دائرة التحكم ذات الجهد المنخفض تماماً عن حمل الـ AC.',
    keySpec: 'زر تفعيل بوابة الترياك · عزل ضوئي',
  },
  {
    id: 'type-emi',
    code: 'EMI-FB',
    nameAr: 'فيرايت بيد (Ferrite Bead)',
    nameEn: 'EMI Ferrite Bead Filter',
    category: 'emi_filter',
    categoryAr: 'تحكم وحماية',
    packageType: 'Axial',
    value: 40,
    unit: 'dB',
    valueLabel: '40dB / 3A',
    currentRating: 3.0,
    resistanceOhm: 0.15,
    descriptionAr: 'يخمد الضوضاء عالية التردد (EMI/RFI) على خطوط التغذية.',
    keySpec: 'ضبط يدوي: التخميد (dB) · التيار (A)',
  },
  {
    id: 'type-crystal',
    code: 'XTAL',
    nameAr: 'كريستال تذبذب (Crystal)',
    nameEn: 'Quartz Crystal Oscillator',
    category: 'crystal',
    categoryAr: 'تحكم وحماية',
    packageType: 'THT',
    value: 16e6,
    unit: 'Hz',
    valueLabel: '16 MHz',
    frequencyHz: 16e6,
    descriptionAr: 'مرجع ترددي فائق الدقة للمتحكمات والدوائر الرقمية.',
    keySpec: 'ضبط يدوي: التردد (kHz / MHz)',
  },
  {
    id: 'type-resonator',
    code: 'CER-RES',
    nameAr: 'رنان سيراميكي (Resonator)',
    nameEn: 'Ceramic Resonator',
    category: 'resonator',
    categoryAr: 'تحكم وحماية',
    packageType: 'THT',
    value: 8e6,
    unit: 'Hz',
    valueLabel: '8 MHz',
    frequencyHz: 8e6,
    descriptionAr: 'عنصر توقيت مدمج منخفض التكلفة للمتحكمات.',
    keySpec: 'ضبط يدوي: التردد (MHz)',
  },
  ...MEGA_CATALOG_ENTRIES,
  ...STATIC_NAMED_CATALOG_ENTRIES,
  ...BENCH_CATALOG_ENTRIES,
];

export function CatalogDrawer({ open, onClose, onAddComponent }: Props) {
  const [query, setQuery] = useState('');
  const [groupId, setGroupId] = useState<string>('all');

  const activeGroup = SIDEBAR_GROUPS.find((g) => g.id === groupId) ?? SIDEBAR_GROUPS[0];
  const q = query.trim().toLowerCase();

  const items = useMemo(() => {
    return UNIQUE_COMPONENT_CATALOG.filter((entry) => {
      if (q) {
        return (
          entry.nameAr.toLowerCase().includes(q) ||
          entry.nameEn.toLowerCase().includes(q) ||
          entry.code.toLowerCase().includes(q) ||
          entry.keySpec.toLowerCase().includes(q) ||
          entry.descriptionAr.toLowerCase().includes(q)
        );
      }
      if (groupId === 'all') return true;
      return (
        activeGroup.categories.includes(entry.category) ||
        Boolean(activeGroup.includeIds?.includes(entry.id))
      );
    });
  }, [q, groupId, activeGroup]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-sm">
      <div className="w-full sm:w-[92vw] sm:max-w-3xl h-[88vh] sm:h-[82vh] bg-[#FAF8F4] dark:bg-[#14181E] rounded-t-3xl sm:rounded-3xl border border-stone-200 dark:border-slate-700 shadow-2xl flex flex-col overflow-hidden">
        {/* Top Search Bar */}
        <div className="flex items-center gap-2.5 px-3.5 sm:px-5 py-3 bg-[#FAF8F4] dark:bg-[#14181E] border-b border-stone-200/80 dark:border-slate-800">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 dark:text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="بحث عن نوع المكوّن (مقاومة، مكثف، بطارية، LED، زينر...)"
              className="w-full h-11 pr-10 pl-3 rounded-2xl bg-white dark:bg-[#0D1015] border border-stone-200 dark:border-slate-700 text-sm text-stone-900 dark:text-slate-100 placeholder:text-stone-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#C2521D]/35"
            />
          </div>
          <ToolHelpButton toolId="search_filter" placement="bottom" />
          <button
            onClick={onClose}
            aria-label="إغلاق"
            className="w-11 h-11 rounded-2xl bg-stone-200/60 dark:bg-slate-800 flex items-center justify-center text-stone-700 dark:text-slate-200 hover:bg-stone-200 dark:hover:bg-slate-700 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Two-Pane RTL Body */}
        <div className="flex-1 min-h-0 flex">
          {/* Right Category Rail */}
          <aside className="w-[104px] sm:w-[144px] shrink-0 bg-[#F3EFE9] dark:bg-[#0F1318] border-l border-stone-200/80 dark:border-slate-800 overflow-y-auto p-2 space-y-1">
            {SIDEBAR_GROUPS.map((g) => {
              const active = !q && groupId === g.id;
              return (
                <button
                  key={g.id}
                  onClick={() => {
                    setQuery('');
                    setGroupId(g.id);
                  }}
                  className={`w-full px-2.5 py-2.5 rounded-2xl text-xs sm:text-sm font-bold text-center transition-all leading-snug ${
                    active
                      ? 'bg-white dark:bg-[#1B222C] text-[#15803D] dark:text-emerald-400 shadow-sm border border-stone-200/70 dark:border-slate-700'
                      : 'text-stone-600 dark:text-slate-400 hover:text-stone-900 dark:hover:text-slate-100 hover:bg-white/60 dark:hover:bg-slate-800/50'
                  }`}
                >
                  {g.labelAr}
                </button>
              );
            })}
          </aside>

          {/* Left Stacked Component List (one card per unique type, no Add button, no pagination) */}
          <div className="flex-1 min-w-0 overflow-y-auto px-3.5 sm:px-5 py-4 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold font-display text-stone-900 dark:text-slate-100">
                  {q ? 'نتائج البحث' : activeGroup.labelAr}
                </h2>
                <p className="text-xs text-stone-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                  {q ? `عرض الأنواع المطابقة لـ "${query.trim()}"` : activeGroup.subtitleAr}
                </p>
              </div>
              <span className="text-[11px] font-mono tabular-nums text-stone-400 dark:text-slate-500 shrink-0 pt-1">
                {items.length} نوع
              </span>
            </div>

            {items.length === 0 ? (
              <div className="py-12 text-center text-stone-500 dark:text-slate-400 text-xs space-y-2">
                <p className="font-semibold">لا يوجد مكوّن مطابق لبحثك</p>
                <button
                  onClick={() => {
                    setQuery('');
                    setGroupId('all');
                  }}
                  className="px-4 py-2 rounded-xl bg-stone-900 dark:bg-white text-white dark:text-slate-900 font-semibold"
                >
                  عرض جميع الأنواع
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5 pb-4">
                {items.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => {
                      onAddComponent(entry);
                      onClose();
                    }}
                    className="w-full p-3 rounded-2xl bg-white dark:bg-[#1B222C] border border-stone-200/90 dark:border-slate-700/80 hover:border-[#C2521D] active:scale-[0.985] transition-all flex items-center gap-3.5 text-right cursor-pointer"
                  >
                    <div className="w-20 h-16 rounded-xl bg-[#FAF8F4] dark:bg-[#0D1015] border border-stone-200/70 dark:border-slate-800 flex items-center justify-center shrink-0">
                      <PartThumbnail entry={entry} sizeClass="w-18 h-14" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-bold text-stone-900 dark:text-slate-100 leading-snug">
                        {entry.nameAr}
                      </div>
                      <div className="text-[11px] font-mono text-stone-500 dark:text-slate-400 tabular-nums mt-0.5 truncate">
                        {entry.keySpec}
                      </div>
                      <div className="text-[11px] text-stone-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                        {entry.descriptionAr}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
