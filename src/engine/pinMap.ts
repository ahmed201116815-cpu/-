import type { BoardComponent, ComponentCategory, PinDef, SolverFamily } from '../types';

export function getSolverFamily(category: ComponentCategory): SolverFamily {
  switch (category) {
    case 'source':
    case 'ac_mains':
    case 'ground':
    case 'transformer':
    case 'bridge':
      return 'source_node';
    case 'resistor':
    case 'potentiometer':
    case 'capacitor':
    case 'inductor':
    case 'fuse':
    case 'switch':
      return 'passive_linear';
    case 'diode':
    case 'zener':
    case 'led':
    case 'bjt':
    case 'mosfet':
      return 'nonlinear_semi';
    case 'logic':
    case 'timer':
    case 'mcu':
    case 'sensor':
    case 'relay':
      return 'digital_ic';
    case 'dc_motor':
    case 'solenoid':
    case 'water_pump':
    case 'peltier':
    case 'dc_fan':
      return 'resistive_actuator';
    case 'servo':
    case 'stepper':
      return 'pwm_actuator';
    case 'regulator':
    case 'tp4056':
    case 'bms':
    case 'buck_boost':
    case 'cc_source':
      return 'power_module';
    case 'supercap':
    case 'toroid':
    case 'emi_filter':
      return 'energy_storage';
    case 'ssr':
    case 'thermal_timer':
    case 'optotriac':
      return 'isolated_switch';
    case 'led_matrix':
    case 'led_bar':
    case 'oled_display':
    case 'tft_display':
    case 'laser_diode':
      return 'display_io';
    case 'keypad_4x4':
    case 'joystick':
    case 'rotary_encoder':
    case 'ir_receiver':
      return 'input_sensor';
    case 'h_bridge':
    case 'stepper_driver':
      return 'driver_ic';
    case 'crystal':
    case 'resonator':
      return 'timing_freq';
    // === Mega Expansion ===
    case 'li_ion_cell':
    case 'pulse_gen':
    case 'solar_cell':
    case 'teg_gen':
    case 'usb_c':
    case 'pe_earth':
      return 'source_node';
    case 'solar_charger':
    case 'wireless_charger':
    case 'dc_ac_inverter':
    case 'ac_dimmer':
      return 'power_module';
    case 'ac_line_filter':
    case 'cap_film':
    case 'cap_var':
    case 'inductor_var':
      return 'energy_storage';
    case 'jumper_wire':
    case 'trimmer':
    case 'rheostat':
    case 'push_button':
    case 'slide_switch':
    case 'rotary_switch':
    case 'limit_switch':
    case 'estop_switch':
    case 'reed_switch':
    case 'thermal_breaker':
    case 'mov_varistor':
    case 'voltage_divider':
      return 'passive_linear';
    case 'schottky':
    case 'varactor':
    case 'tvs_diode':
    case 'half_rectifier':
    case 'igbt':
    case 'scr':
    case 'triac':
    case 'diac':
      return 'nonlinear_semi';
    case 'optocoupler':
    case 'digital_isolator':
    case 'contactor':
      return 'isolated_switch';
    case 'led_bicolor':
    case 'led_rgb':
    case 'seven_seg':
    case 'lcd_16x2':
    case 'eink_display':
      return 'display_io';
    case 'buzzer_active':
    case 'buzzer_passive':
    case 'speaker':
    case 'electret_mic':
    case 'audio_amp':
    case 'rc_lc_filter':
      return 'audio_ac';
    case 'ldr':
    case 'ntc':
    case 'ptc':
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
    case 'tilt_sensor':
    case 'mpu6050':
    case 'angle_sensor':
    case 'piezo_vib':
    case 'color_sensor':
    case 'hall_sensor':
    case 'current_sensor':
    case 'pulse_sensor':
    case 'emg_ecg_sensor':
    case 'touch_sensor':
    case 'touch_keypad':
      return 'input_sensor';
    case 'bldc_motor':
      return 'pwm_actuator';
    case 'esc_driver':
    case 'darlington_array':
      return 'driver_ic';
    case 'digital_delay':
    case 'opamp':
    case 'comparator':
    case 'flip_flop':
    case 'counter_ic':
    case 'shift_reg':
    case 'analog_mux':
    case 'level_shifter':
    case 'volt_supervisor':
    case 'dac_ic':
    case 'adc_ic':
      return 'digital_ic';
    case 'rtc_ds3231':
    case 'eeprom_ic':
    case 'microsd_module':
    case 'bt_hc05':
    case 'rf_module':
      return 'wireless_mem';
    case 'voltmeter':
    case 'ammeter':
    case 'ohmmeter':
    case 'multimeter':
    case 'oscilloscope':
    case 'logic_analyzer':
      return 'measurement';
    case 'breadboard_full':
    case 'breadboard_half':
    case 'breadboard_mini':
    case 'perfboard':
    case 'pcb_board':
    case 'ic_socket':
    case 'heatsink':
    case 'thermal_pad':
    case 'enclosure_box':
    case 'soldering_kit':
      return 'bench_hardware';
    case 'battery_holder':
    case 'pe_cable':
    case 'mb102_psu':
      return 'source_node';
    case 'func_gen':
      return 'timing_freq';
    case 'relay_socket':
    case 'fuse_holder':
      return 'isolated_switch';
    case 'jumper_bundle':
    case 'alligator_clip':
    case 'usb_cable':
    case 'pin_header':
      return 'passive_linear';
    case 'led_strip':
      return 'display_io';
    case 'incandescent_bulb':
    case 'lamp_220v':
    case 'heater_load':
    case 'electric_bell':
      return 'resistive_actuator';
    default:
      return 'passive_linear';
  }
}

export const SOLVER_FAMILY_LABELS_AR: Record<SolverFamily, string> = {
  source_node: 'عقدة مصدر طاقة (MNA)',
  passive_linear: 'عناصر خطية (Ohm/Kirchhoff)',
  nonlinear_semi: 'أشباه موصلات لاخطية',
  digital_ic: 'شرائح منطق وتناظري وتحكم',
  resistive_actuator: 'محركات ومشغلات كهروميكانيكية',
  pwm_actuator: 'مشغلات PWM / BLDC / خطوية',
  power_module: 'وحدات طاقة وتنظيم وتحويل',
  energy_storage: 'تخزين طاقة ومرشحات',
  isolated_switch: 'مفاتيح معزولة وحماية صناعية',
  display_io: 'شاشات ومؤشرات ضوئية',
  input_sensor: 'حساسات ووحدات إدخال حية',
  driver_ic: 'سواقات محركات وقدرة',
  timing_freq: 'تذبذب وتوقيت ترددي',
  audio_ac: 'صوتيات ومرشحات ترددية',
  wireless_mem: 'اتصالات لاسلكية وذاكرة',
  measurement: 'أجهزة قياس وتحليل حية',
  bench_hardware: 'لوحات وقواعد ومبردات وملحقات',
};

/**
 * Exact local-space pin layout for every component category.
 * Both SVG rendering and canvas wire anchoring use these identical coordinates.
 */
export function getComponentSize(category: ComponentCategory): { w: number; h: number } {
  switch (category) {
    case 'resistor':
    case 'inductor':
    case 'diode':
    case 'zener':
    case 'fuse':
      return { w: 120, h: 52 };
    case 'capacitor':
      return { w: 80, h: 86 };
    case 'led':
      return { w: 76, h: 90 };
    case 'source':
      return { w: 96, h: 112 };
    case 'ac_mains':
      return { w: 100, h: 100 };
    case 'ground':
      return { w: 60, h: 64 };
    case 'switch':
      return { w: 108, h: 58 };
    case 'potentiometer':
      return { w: 104, h: 82 };
    case 'bjt':
    case 'mosfet':
      return { w: 94, h: 92 };
    case 'regulator':
      return { w: 104, h: 104 };
    case 'bridge':
      return { w: 116, h: 108 };
    case 'transformer':
      return { w: 132, h: 110 };
    case 'logic':
    case 'timer':
    case 'mcu':
    case 'sensor':
      return { w: 124, h: 94 };
    case 'relay':
      return { w: 124, h: 92 };
    case 'dc_motor':
    case 'water_pump':
    case 'dc_fan':
    case 'stepper':
      return { w: 112, h: 100 };
    case 'servo':
    case 'solenoid':
    case 'peltier':
      return { w: 120, h: 92 };
    case 'tp4056':
    case 'bms':
    case 'buck_boost':
    case 'cc_source':
    case 'ssr':
    case 'thermal_timer':
      return { w: 126, h: 92 };
    case 'supercap':
      return { w: 88, h: 92 };
    case 'toroid':
    case 'emi_filter':
      return { w: 116, h: 78 };
    case 'led_matrix':
    case 'oled_display':
    case 'tft_display':
    case 'keypad_4x4':
      return { w: 126, h: 110 };
    case 'led_bar':
      return { w: 128, h: 74 };
    case 'joystick':
    case 'rotary_encoder':
      return { w: 108, h: 100 };
    case 'ir_receiver':
    case 'laser_diode':
    case 'optotriac':
      return { w: 110, h: 78 };
    case 'h_bridge':
    case 'stepper_driver':
      return { w: 132, h: 104 };
    case 'crystal':
    case 'resonator':
      return { w: 108, h: 66 };
    // === Mega Expansion Sizes ===
    case 'pe_earth':
      return { w: 62, h: 64 };
    case 'jumper_wire':
    case 'schottky':
    case 'varactor':
    case 'tvs_diode':
    case 'diac':
    case 'reed_switch':
      return { w: 116, h: 54 };
    case 'cap_film':
    case 'cap_var':
    case 'mov_varistor':
    case 'ldr':
    case 'ntc':
    case 'ptc':
    case 'piezo_vib':
    case 'buzzer_active':
    case 'buzzer_passive':
    case 'electret_mic':
    case 'led_bicolor':
    case 'led_rgb':
      return { w: 86, h: 88 };
    case 'li_ion_cell':
    case 'solar_cell':
    case 'teg_gen':
    case 'pulse_gen':
    case 'usb_c':
      return { w: 118, h: 94 };
    case 'speaker':
    case 'bldc_motor':
    case 'rotary_switch':
    case 'estop_switch':
      return { w: 112, h: 104 };
    case 'lcd_16x2':
    case 'eink_display':
    case 'oscilloscope':
    case 'logic_analyzer':
      return { w: 144, h: 102 };
    case 'seven_seg':
    case 'multimeter':
      return { w: 102, h: 112 };
    case 'voltmeter':
    case 'ammeter':
    case 'ohmmeter':
      return { w: 112, h: 96 };
    // === Bench, Wiring, Cooling, Lab & Loads ===
    case 'breadboard_full':
      return { w: 228, h: 120 };
    case 'breadboard_half':
      return { w: 184, h: 112 };
    case 'breadboard_mini':
      return { w: 132, h: 92 };
    case 'perfboard':
    case 'pcb_board':
      return { w: 164, h: 112 };
    case 'ic_socket':
      return { w: 124, h: 86 };
    case 'relay_socket':
    case 'mb102_psu':
    case 'func_gen':
      return { w: 136, h: 96 };
    case 'fuse_holder':
    case 'jumper_bundle':
    case 'alligator_clip':
    case 'usb_cable':
    case 'pin_header':
      return { w: 122, h: 62 };
    case 'pe_cable':
      return { w: 96, h: 64 };
    case 'battery_holder':
      return { w: 128, h: 84 };
    case 'heatsink':
    case 'thermal_pad':
    case 'enclosure_box':
    case 'soldering_kit':
      return { w: 130, h: 94 };
    case 'led_strip':
      return { w: 168, h: 52 };
    case 'incandescent_bulb':
    case 'lamp_220v':
      return { w: 96, h: 110 };
    case 'heater_load':
      return { w: 138, h: 74 };
    case 'electric_bell':
      return { w: 112, h: 108 };
    default:
      return { w: 122, h: 94 };
  }
}

export function getLocalPins(category: ComponentCategory): PinDef[] {
  switch (category) {
    case 'resistor':
    case 'inductor':
    case 'fuse':
      return [
        { id: '1', label: 'A', x: -56, y: 0 },
        { id: '2', label: 'B', x: 56, y: 0 },
      ];
    case 'diode':
    case 'zener':
      return [
        { id: 'anode', label: 'A+', x: -56, y: 0, polarity: '+' },
        { id: 'cathode', label: 'K-', x: 56, y: 0, polarity: '-' },
      ];
    case 'capacitor':
      return [
        { id: 'pos', label: '+', x: -16, y: 38, polarity: '+' },
        { id: 'neg', label: '-', x: 16, y: 38, polarity: '-' },
      ];
    case 'led':
      return [
        { id: 'anode', label: '+', x: -14, y: 40, polarity: '+' },
        { id: 'cathode', label: '-', x: 14, y: 40, polarity: '-' },
      ];
    case 'source':
      return [
        { id: 'pos', label: '+', x: -20, y: -50, polarity: '+' },
        { id: 'neg', label: '-', x: 20, y: -50, polarity: '-' },
      ];
    case 'ac_mains':
      return [
        { id: 'L', label: 'L', x: 44, y: -22, polarity: 'AC1' },
        { id: 'N', label: 'N', x: 44, y: 12, polarity: 'AC2' },
        { id: 'PE', label: 'PE', x: 44, y: 36, polarity: 'PE' },
      ];
    case 'ground':
      return [{ id: 'gnd', label: 'GND', x: 0, y: -26, polarity: 'GND' }];
    case 'switch':
      return [
        { id: '1', label: '1', x: -50, y: 4 },
        { id: '2', label: '2', x: 50, y: 4 },
      ];
    case 'potentiometer':
      return [
        { id: '1', label: '1', x: -26, y: 36 },
        { id: 'wiper', label: 'W', x: 0, y: 36, polarity: 'OUT' },
        { id: '3', label: '3', x: 26, y: 36 },
      ];
    case 'bjt':
      return [
        { id: 'B', label: 'B', x: -24, y: 40, polarity: 'CTL' },
        { id: 'C', label: 'C', x: 0, y: 40, polarity: 'IN' },
        { id: 'E', label: 'E', x: 24, y: 40, polarity: 'OUT' },
      ];
    case 'mosfet':
      return [
        { id: 'G', label: 'G', x: -24, y: 40, polarity: 'CTL' },
        { id: 'D', label: 'D', x: 0, y: 40, polarity: 'IN' },
        { id: 'S', label: 'S', x: 24, y: 40, polarity: 'OUT' },
      ];
    case 'regulator':
      return [
        { id: 'IN', label: 'IN', x: -26, y: 46, polarity: 'IN' },
        { id: 'GND', label: 'GND', x: 0, y: 46, polarity: 'GND' },
        { id: 'OUT', label: 'OUT', x: 26, y: 46, polarity: 'OUT' },
      ];
    case 'bridge':
      return [
        { id: 'AC1', label: 'AC~', x: -52, y: -20, polarity: 'AC1' },
        { id: 'AC2', label: 'AC~', x: -52, y: 20, polarity: 'AC2' },
        { id: 'pos', label: '+', x: 52, y: -20, polarity: '+' },
        { id: 'neg', label: '-', x: 52, y: 20, polarity: '-' },
      ];
    case 'transformer':
      return [
        { id: 'P1', label: 'P1', x: -60, y: -22, polarity: 'AC1' },
        { id: 'P2', label: 'P2', x: -60, y: 22, polarity: 'AC2' },
        { id: 'S1', label: 'S1', x: 60, y: -22, polarity: 'AC1' },
        { id: 'S2', label: 'S2', x: 60, y: 22, polarity: 'AC2' },
      ];
    case 'logic':
      return [
        { id: 'VCC', label: 'VCC', x: -34, y: -42, polarity: '+' },
        { id: 'A', label: 'A', x: -56, y: -8, polarity: 'IN' },
        { id: 'B', label: 'B', x: -56, y: 16, polarity: 'IN' },
        { id: 'Y', label: 'Y', x: 56, y: 4, polarity: 'OUT' },
        { id: 'GND', label: 'GND', x: 34, y: 42, polarity: 'GND' },
      ];
    case 'timer':
    case 'mcu':
    case 'sensor':
      return [
        { id: 'VCC', label: 'VCC', x: -30, y: -42, polarity: '+' },
        { id: 'IN', label: 'IN', x: -56, y: 4, polarity: 'IN' },
        { id: 'OUT', label: 'OUT', x: 56, y: 4, polarity: 'OUT' },
        { id: 'GND', label: 'GND', x: 30, y: 42, polarity: 'GND' },
      ];
    case 'relay':
      return [
        { id: 'COIL1', label: 'C+', x: -56, y: -20, polarity: '+' },
        { id: 'COIL2', label: 'C-', x: -56, y: 20, polarity: '-' },
        { id: 'COM', label: 'COM', x: 56, y: -20 },
        { id: 'NO', label: 'NO', x: 56, y: 20 },
      ];
    // 1. Motors & Actuators
    case 'dc_motor':
    case 'water_pump':
    case 'dc_fan':
    case 'solenoid':
    case 'peltier':
      return [
        { id: 'pos', label: '+', x: -54, y: 0, polarity: '+' },
        { id: 'neg', label: '-', x: 54, y: 0, polarity: '-' },
      ];
    case 'servo':
      return [
        { id: 'VCC', label: 'V+', x: -24, y: 44, polarity: '+' },
        { id: 'GND', label: 'G', x: 0, y: 44, polarity: 'GND' },
        { id: 'SIG', label: 'PWM', x: 24, y: 44, polarity: 'CTL' },
      ];
    case 'stepper':
      return [
        { id: 'A1', label: 'A+', x: -54, y: -18 },
        { id: 'A2', label: 'A-', x: -54, y: 18 },
        { id: 'B1', label: 'B+', x: 54, y: -18 },
        { id: 'B2', label: 'B-', x: 54, y: 18 },
      ];
    // 2. Advanced Power & Battery Modules
    case 'tp4056':
    case 'bms':
    case 'buck_boost':
    case 'cc_source':
      return [
        { id: 'IN+', label: 'IN+', x: -60, y: -18, polarity: '+' },
        { id: 'IN-', label: 'IN-', x: -60, y: 18, polarity: '-' },
        { id: 'OUT+', label: 'OUT+', x: 60, y: -18, polarity: 'OUT' },
        { id: 'OUT-', label: 'OUT-', x: 60, y: 18, polarity: 'GND' },
      ];
    case 'supercap':
      return [
        { id: 'pos', label: '+', x: -18, y: 40, polarity: '+' },
        { id: 'neg', label: '-', x: 18, y: 40, polarity: '-' },
      ];
    case 'toroid':
    case 'emi_filter':
    case 'crystal':
    case 'resonator':
      return [
        { id: '1', label: '1', x: -54, y: 0 },
        { id: '2', label: '2', x: 54, y: 0 },
      ];
    case 'ssr':
    case 'optotriac':
      return [
        { id: 'IN+', label: 'CTL+', x: -56, y: -18, polarity: '+' },
        { id: 'IN-', label: 'CTL-', x: -56, y: 18, polarity: '-' },
        { id: 'L1', label: 'L1', x: 56, y: -18 },
        { id: 'L2', label: 'L2', x: 56, y: 18 },
      ];
    case 'thermal_timer':
      return [
        { id: 'VCC', label: 'IN', x: -58, y: -18, polarity: '+' },
        { id: 'GND', label: 'GND', x: -58, y: 18, polarity: 'GND' },
        { id: 'OUT', label: 'OUT', x: 58, y: 0, polarity: 'OUT' },
      ];
    // 3. Displays, IO & Wireless
    case 'led_matrix':
    case 'led_bar':
    case 'oled_display':
    case 'tft_display':
      return [
        { id: 'VCC', label: 'VCC', x: -24, y: 48, polarity: '+' },
        { id: 'GND', label: 'GND', x: 0, y: 48, polarity: 'GND' },
        { id: 'SIG', label: 'SIG', x: 24, y: 48, polarity: 'IN' },
      ];
    case 'keypad_4x4':
    case 'ir_receiver':
      return [
        { id: 'VCC', label: 'VCC', x: -24, y: 46, polarity: '+' },
        { id: 'GND', label: 'GND', x: 0, y: 46, polarity: 'GND' },
        { id: 'OUT', label: 'OUT', x: 24, y: 46, polarity: 'OUT' },
      ];
    case 'joystick':
      return [
        { id: 'VCC', label: 'VCC', x: -30, y: 44, polarity: '+' },
        { id: 'VRX', label: 'X', x: -10, y: 44, polarity: 'OUT' },
        { id: 'VRY', label: 'Y', x: 10, y: 44, polarity: 'OUT' },
        { id: 'GND', label: 'GND', x: 30, y: 44, polarity: 'GND' },
      ];
    case 'rotary_encoder':
      return [
        { id: 'VCC', label: 'V+', x: -30, y: 44, polarity: '+' },
        { id: 'CLK', label: 'A', x: -10, y: 44, polarity: 'OUT' },
        { id: 'DT', label: 'B', x: 10, y: 44, polarity: 'OUT' },
        { id: 'GND', label: 'G', x: 30, y: 44, polarity: 'GND' },
      ];
    case 'laser_diode':
      return [
        { id: 'pos', label: '+', x: -50, y: 0, polarity: '+' },
        { id: 'neg', label: '-', x: 50, y: 0, polarity: '-' },
      ];
    // 4. Control & Driver ICs
    case 'h_bridge':
      return [
        { id: 'VCC', label: 'VM', x: -62, y: -22, polarity: '+' },
        { id: 'GND', label: 'GND', x: -62, y: 22, polarity: 'GND' },
        { id: 'OUT1', label: 'M+', x: 62, y: -22, polarity: 'OUT' },
        { id: 'OUT2', label: 'M-', x: 62, y: 22, polarity: 'OUT' },
      ];
    case 'stepper_driver':
      return [
        { id: 'VCC', label: 'VM', x: -60, y: -22, polarity: '+' },
        { id: 'GND', label: 'GND', x: -60, y: 22, polarity: 'GND' },
        { id: 'A1', label: '1A', x: 60, y: -22, polarity: 'OUT' },
        { id: 'B1', label: '2A', x: 60, y: 22, polarity: 'OUT' },
      ];
    // === Mega Expansion Pin Layouts ===
    case 'pe_earth':
      return [{ id: 'gnd', label: 'PE', x: 0, y: -26, polarity: 'PE' }];
    case 'li_ion_cell':
    case 'solar_cell':
    case 'teg_gen':
    case 'pulse_gen':
    case 'usb_c':
      return [
        { id: 'pos', label: '+', x: -54, y: 0, polarity: '+' },
        { id: 'neg', label: '-', x: 54, y: 0, polarity: '-' },
      ];
    case 'jumper_wire':
    case 'rheostat':
    case 'inductor_var':
    case 'diac':
    case 'push_button':
    case 'limit_switch':
    case 'estop_switch':
    case 'reed_switch':
    case 'thermal_breaker':
    case 'tilt_sensor':
    case 'speaker':
    case 'voltmeter':
    case 'ammeter':
    case 'ohmmeter':
    case 'multimeter':
    case 'oscilloscope':
    case 'logic_analyzer':
      return [
        { id: '1', label: '1', x: -52, y: 0 },
        { id: '2', label: '2', x: 52, y: 0 },
      ];
    case 'ac_line_filter':
    case 'solar_charger':
    case 'wireless_charger':
    case 'dc_ac_inverter':
    case 'ac_dimmer':
    case 'half_rectifier':
    case 'rc_lc_filter':
    case 'optocoupler':
    case 'digital_isolator':
    case 'level_shifter':
      return [
        { id: 'IN+', label: 'IN+', x: -56, y: -18, polarity: '+' },
        { id: 'IN-', label: 'IN-', x: -56, y: 18, polarity: '-' },
        { id: 'OUT+', label: 'OUT+', x: 56, y: -18, polarity: 'OUT' },
        { id: 'OUT-', label: 'OUT-', x: 56, y: 18, polarity: 'GND' },
      ];
    case 'contactor':
      return [
        { id: 'COIL1', label: 'A1', x: -56, y: -20, polarity: '+' },
        { id: 'COIL2', label: 'A2', x: -56, y: 20, polarity: '-' },
        { id: 'COM', label: 'L1', x: 56, y: -20 },
        { id: 'NO', label: 'T1', x: 56, y: 20 },
      ];
    case 'schottky':
    case 'varactor':
    case 'tvs_diode':
      return [
        { id: 'anode', label: 'A+', x: -52, y: 0, polarity: '+' },
        { id: 'cathode', label: 'K-', x: 52, y: 0, polarity: '-' },
      ];
    case 'cap_film':
    case 'cap_var':
    case 'mov_varistor':
    case 'ldr':
    case 'ntc':
    case 'ptc':
    case 'piezo_vib':
      return [
        { id: '1', label: '1', x: -16, y: 38 },
        { id: '2', label: '2', x: 16, y: 38 },
      ];
    case 'buzzer_active':
    case 'buzzer_passive':
    case 'electret_mic':
    case 'led_bicolor':
      return [
        { id: 'pos', label: '+', x: -16, y: 38, polarity: '+' },
        { id: 'neg', label: '-', x: 16, y: 38, polarity: '-' },
      ];
    case 'led_rgb':
      return [
        { id: 'R', label: 'R', x: -24, y: 38, polarity: '+' },
        { id: 'G', label: 'G', x: -8, y: 38, polarity: '+' },
        { id: 'B', label: 'B', x: 8, y: 38, polarity: '+' },
        { id: 'GND', label: '-', x: 24, y: 38, polarity: 'GND' },
      ];
    case 'trimmer':
    case 'voltage_divider':
    case 'slide_switch':
    case 'rotary_switch':
      return [
        { id: '1', label: '1', x: -28, y: 38 },
        { id: 'wiper', label: 'OUT', x: 0, y: 38, polarity: 'OUT' },
        { id: '3', label: '3', x: 28, y: 38 },
      ];
    case 'igbt':
      return [
        { id: 'G', label: 'G', x: -24, y: 40, polarity: 'CTL' },
        { id: 'C', label: 'C', x: 0, y: 40, polarity: 'IN' },
        { id: 'E', label: 'E', x: 24, y: 40, polarity: 'OUT' },
      ];
    case 'scr':
      return [
        { id: 'A', label: 'A', x: -24, y: 40, polarity: 'IN' },
        { id: 'K', label: 'K', x: 0, y: 40, polarity: 'OUT' },
        { id: 'G', label: 'G', x: 24, y: 40, polarity: 'CTL' },
      ];
    case 'triac':
      return [
        { id: 'MT1', label: 'MT1', x: -24, y: 40, polarity: 'IN' },
        { id: 'MT2', label: 'MT2', x: 0, y: 40, polarity: 'OUT' },
        { id: 'G', label: 'G', x: 24, y: 40, polarity: 'CTL' },
      ];
    case 'bldc_motor':
      return [
        { id: 'U', label: 'U', x: -26, y: 44 },
        { id: 'V', label: 'V', x: 0, y: 44 },
        { id: 'W', label: 'W', x: 26, y: 44 },
      ];
    case 'esc_driver':
      return [
        { id: 'VCC', label: 'V+', x: -56, y: -18, polarity: '+' },
        { id: 'GND', label: 'GND', x: -56, y: 18, polarity: 'GND' },
        { id: 'OUT', label: '3φ', x: 56, y: 0, polarity: 'OUT' },
      ];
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
    case 'rf_module':
      return [
        { id: 'VCC', label: 'VCC', x: -30, y: -42, polarity: '+' },
        { id: 'IN', label: 'IN', x: -54, y: 4, polarity: 'IN' },
        { id: 'OUT', label: 'OUT', x: 54, y: 4, polarity: 'OUT' },
        { id: 'GND', label: 'GND', x: 30, y: 42, polarity: 'GND' },
      ];
    // === Bench, Wiring, Cooling, Lab & Loads ===
    case 'breadboard_full':
      return [
        { id: 'pos', label: '+', x: -96, y: -48, polarity: '+' },
        { id: 'neg', label: '-', x: 96, y: -48, polarity: '-' },
      ];
    case 'breadboard_half':
      return [
        { id: 'pos', label: '+', x: -74, y: -44, polarity: '+' },
        { id: 'neg', label: '-', x: 74, y: -44, polarity: '-' },
      ];
    case 'breadboard_mini':
    case 'perfboard':
    case 'pcb_board':
    case 'ic_socket':
    case 'heatsink':
    case 'thermal_pad':
    case 'enclosure_box':
    case 'soldering_kit':
      return [];
    case 'pe_cable':
      return [{ id: 'gnd', label: 'PE', x: 0, y: -24, polarity: 'PE' }];
    case 'mb102_psu':
    case 'func_gen':
    case 'battery_holder':
    case 'electric_bell':
      return [
        { id: 'pos', label: '+', x: -56, y: 0, polarity: '+' },
        { id: 'neg', label: '-', x: 56, y: 0, polarity: '-' },
      ];
    case 'led_strip':
      return [
        { id: 'pos', label: '+', x: -76, y: 0, polarity: '+' },
        { id: 'neg', label: '-', x: 76, y: 0, polarity: '-' },
      ];
    case 'relay_socket':
    case 'fuse_holder':
    case 'jumper_bundle':
    case 'alligator_clip':
    case 'usb_cable':
    case 'pin_header':
    case 'heater_load':
      return [
        { id: '1', label: '1', x: -56, y: 0 },
        { id: '2', label: '2', x: 56, y: 0 },
      ];
    case 'incandescent_bulb':
    case 'lamp_220v':
      return [
        { id: '1', label: 'L1', x: -24, y: 46 },
        { id: '2', label: 'L2', x: 24, y: 46 },
      ];
    default:
      return [
        { id: '1', label: '1', x: -46, y: 0 },
        { id: '2', label: '2', x: 46, y: 0 },
      ];
  }
}

export function getWorldPinPosition(
  comp: Pick<BoardComponent, 'x' | 'y' | 'rotation' | 'category'>,
  pinId: string
): { x: number; y: number } {
  const pins = getLocalPins(comp.category);
  const pin = pins.find((p) => p.id === pinId) ?? pins[0];
  const rad = (comp.rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    x: comp.x + pin.x * cos - pin.y * sin,
    y: comp.y + pin.x * sin + pin.y * cos,
  };
}

export function getResistorColorBands(ohms: number): string[] {
  const colors = [
    '#1C1917', // 0 black
    '#78350F', // 1 brown
    '#DC2626', // 2 red
    '#EA580C', // 3 orange
    '#EAB308', // 4 yellow
    '#16A34A', // 5 green
    '#2563EB', // 6 blue
    '#7C3AED', // 7 violet
    '#6B7280', // 8 gray
    '#F9FAFB', // 9 white
  ];
  const gold = '#CA8A04';
  const silver = '#94A3B8';

  if (!Number.isFinite(ohms) || ohms <= 0) return [colors[0], colors[0], colors[0], gold];
  if (ohms < 1) {
    const val = Math.round(ohms * 100);
    return [colors[Math.floor(val / 10) % 10], colors[val % 10], silver, gold];
  }
  if (ohms < 10) {
    const val = Math.round(ohms * 10);
    return [colors[Math.floor(val / 10) % 10], colors[val % 10], gold, gold];
  }

  let exp = Math.floor(Math.log10(ohms)) - 1;
  exp = Math.max(0, Math.min(9, exp));
  let sig = Math.round(ohms / Math.pow(10, exp));
  if (sig >= 100) {
    sig = Math.round(sig / 10);
    exp = Math.min(9, exp + 1);
  }
  const d1 = Math.floor(sig / 10) % 10;
  const d2 = sig % 10;
  return [colors[d1], colors[d2], colors[exp], gold];
}

export function formatSI(value: number, unit: string): string {
  if (!Number.isFinite(value)) return `0 ${unit}`;
  const abs = Math.abs(value);
  if (unit === 'Ω') {
    if (abs >= 1e6) return `${+(value / 1e6).toFixed(abs >= 1e7 ? 1 : 2)} MΩ`;
    if (abs >= 1e3) return `${+(value / 1e3).toFixed(abs >= 1e4 ? 1 : 2)} kΩ`;
    return `${+value.toFixed(abs < 10 ? 2 : 0)} Ω`;
  }
  if (unit === 'F') {
    if (abs >= 1e-3) return `${+(value * 1e3).toFixed(1)} mF`;
    if (abs >= 1e-6) return `${+(value * 1e6).toFixed(abs >= 1e-5 ? 0 : 1)} µF`;
    if (abs >= 1e-9) return `${+(value * 1e9).toFixed(0)} nF`;
    return `${+(value * 1e12).toFixed(0)} pF`;
  }
  if (unit === 'H') {
    if (abs >= 1) return `${+value.toFixed(2)} H`;
    if (abs >= 1e-3) return `${+(value * 1e3).toFixed(1)} mH`;
    return `${+(value * 1e6).toFixed(0)} µH`;
  }
  if (unit === 'A') {
    if (abs >= 1) return `${+value.toFixed(2)} A`;
    if (abs >= 1e-3) return `${+(value * 1e3).toFixed(1)} mA`;
    return `${+(value * 1e6).toFixed(0)} µA`;
  }
  if (unit === 'W') {
    if (abs >= 1) return `${+value.toFixed(2)} W`;
    return `${+(value * 1e3).toFixed(1)} mW`;
  }
  return `${+value.toFixed(2)} ${unit}`;
}
