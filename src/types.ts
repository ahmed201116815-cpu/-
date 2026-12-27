export type ComponentCategory =
  // Original core parts
  | 'resistor'
  | 'capacitor'
  | 'inductor'
  | 'diode'
  | 'zener'
  | 'led'
  | 'bjt'
  | 'mosfet'
  | 'regulator'
  | 'logic'
  | 'mcu'
  | 'sensor'
  | 'relay'
  | 'transformer'
  | 'source'
  | 'ac_mains'
  | 'fuse'
  | 'ground'
  | 'switch'
  | 'potentiometer'
  | 'bridge'
  | 'timer'
  // 1. Motors & Actuators
  | 'dc_motor'
  | 'servo'
  | 'stepper'
  | 'solenoid'
  | 'water_pump'
  | 'peltier'
  | 'dc_fan'
  // 2. Advanced Power & Battery Modules
  | 'tp4056'
  | 'bms'
  | 'buck_boost'
  | 'supercap'
  | 'toroid'
  | 'ssr'
  | 'thermal_timer'
  // 3. Displays, IO & Wireless
  | 'led_matrix'
  | 'led_bar'
  | 'oled_display'
  | 'tft_display'
  | 'keypad_4x4'
  | 'joystick'
  | 'rotary_encoder'
  | 'ir_receiver'
  | 'laser_diode'
  // 4. Control, Driver & Protection ICs
  | 'h_bridge'
  | 'stepper_driver'
  | 'cc_source'
  | 'optotriac'
  | 'emi_filter'
  | 'crystal'
  | 'resonator'
  // === Mega Expansion: A. Sources & Power Conversion ===
  | 'li_ion_cell'
  | 'pulse_gen'
  | 'solar_cell'
  | 'teg_gen'
  | 'solar_charger'
  | 'wireless_charger'
  | 'dc_ac_inverter'
  | 'ac_dimmer'
  | 'ac_line_filter'
  | 'pe_earth'
  | 'usb_c'
  | 'jumper_wire'
  // === B. Basic & Passive ===
  | 'trimmer'
  | 'rheostat'
  | 'cap_film'
  | 'cap_var'
  | 'inductor_var'
  // === C. Semiconductors & Isolators ===
  | 'schottky'
  | 'varactor'
  | 'tvs_diode'
  | 'half_rectifier'
  | 'igbt'
  | 'scr'
  | 'triac'
  | 'diac'
  | 'optocoupler'
  | 'digital_isolator'
  // === D. LEDs, Displays & Audio ===
  | 'led_bicolor'
  | 'led_rgb'
  | 'seven_seg'
  | 'lcd_16x2'
  | 'eink_display'
  | 'buzzer_active'
  | 'buzzer_passive'
  | 'speaker'
  | 'electret_mic'
  | 'audio_amp'
  | 'rc_lc_filter'
  | 'voltage_divider'
  // === E. Sensors ===
  | 'ldr'
  | 'ntc'
  | 'ptc'
  | 'ds18b20'
  | 'dht_sensor'
  | 'mlx90614'
  | 'pir_sensor'
  | 'ultrasonic'
  | 'us_transducer'
  | 'gas_sensor'
  | 'smoke_sensor'
  | 'flame_sensor'
  | 'dust_sensor'
  | 'soil_moisture'
  | 'water_level'
  | 'water_flow'
  | 'pressure_sensor'
  | 'load_cell'
  | 'tilt_sensor'
  | 'mpu6050'
  | 'angle_sensor'
  | 'piezo_vib'
  | 'color_sensor'
  | 'hall_sensor'
  | 'current_sensor'
  | 'pulse_sensor'
  | 'emg_ecg_sensor'
  | 'touch_sensor'
  // === F. Switches & Touch IO ===
  | 'push_button'
  | 'slide_switch'
  | 'rotary_switch'
  | 'limit_switch'
  | 'estop_switch'
  | 'reed_switch'
  | 'touch_keypad'
  // === G. Protection & Industrial Switching ===
  | 'thermal_breaker'
  | 'mov_varistor'
  | 'contactor'
  // === H. Motors & Drivers ===
  | 'bldc_motor'
  | 'esc_driver'
  | 'darlington_array'
  // === I. Logic, Mixed-Signal, Wireless & Memory ===
  | 'digital_delay'
  | 'opamp'
  | 'comparator'
  | 'flip_flop'
  | 'counter_ic'
  | 'shift_reg'
  | 'analog_mux'
  | 'level_shifter'
  | 'volt_supervisor'
  | 'dac_ic'
  | 'adc_ic'
  | 'rtc_ds3231'
  | 'eeprom_ic'
  | 'microsd_module'
  | 'bt_hc05'
  | 'rf_module'
  // === J. Lab Instruments & Analyzers ===
  | 'voltmeter'
  | 'ammeter'
  | 'ohmmeter'
  | 'multimeter'
  | 'oscilloscope'
  | 'logic_analyzer'
  // === K. Boards, Mounting, Wiring, Lab & Loads ===
  | 'breadboard_full'
  | 'breadboard_half'
  | 'breadboard_mini'
  | 'perfboard'
  | 'pcb_board'
  | 'ic_socket'
  | 'relay_socket'
  | 'fuse_holder'
  | 'battery_holder'
  | 'jumper_bundle'
  | 'alligator_clip'
  | 'usb_cable'
  | 'pin_header'
  | 'pe_cable'
  | 'heatsink'
  | 'thermal_pad'
  | 'enclosure_box'
  | 'mb102_psu'
  | 'func_gen'
  | 'soldering_kit'
  | 'incandescent_bulb'
  | 'led_strip'
  | 'lamp_220v'
  | 'heater_load'
  | 'electric_bell';

export type SolverFamily =
  | 'source_node'
  | 'passive_linear'
  | 'nonlinear_semi'
  | 'digital_ic'
  | 'resistive_actuator'
  | 'pwm_actuator'
  | 'power_module'
  | 'energy_storage'
  | 'isolated_switch'
  | 'display_io'
  | 'input_sensor'
  | 'driver_ic'
  | 'timing_freq'
  | 'audio_ac'
  | 'wireless_mem'
  | 'measurement'
  | 'bench_hardware';

export type MountPackage =
  | 'THT'
  | 'SMD-0402'
  | 'SMD-0603'
  | 'SMD-0805'
  | 'SMD-1206'
  | 'TO-220'
  | 'TO-92'
  | 'TO-247'
  | 'DIP-6'
  | 'DIP-8'
  | 'DIP-14'
  | 'DIP-16'
  | 'Axial'
  | 'Radial'
  | 'Module';

export interface PinDef {
  id: string;
  label: string;
  /** Offset relative to component center in canvas px */
  x: number;
  y: number;
  polarity?: '+' | '-' | 'AC1' | 'AC2' | 'GND' | 'IN' | 'OUT' | 'CTL' | 'PE';
}

export interface CatalogEntry {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  category: ComponentCategory;
  categoryAr: string;
  solverFamily?: SolverFamily;
  series?: string;
  packageType: MountPackage;
  /** Primary numeric value: Ohm, Farad, Henry, Volt, Hz, etc. */
  value: number;
  unit: string;
  valueLabel: string;
  voltageRating?: number;
  currentRating?: number;
  powerRating?: number;
  tolerance?: string;
  colorVariant?: string;
  polarized?: boolean;
  isElectrolytic?: boolean;
  isIC?: boolean;
  forwardVoltage?: number;
  zenerVoltage?: number;
  vOut?: number;
  dropoutV?: number;
  resistanceOhm?: number;
  turnsRatio?: number;
  frequencyHz?: number;
  descriptionAr: string;
  keySpec: string;
  // Optional defaults for interactive modules
  buckMode?: 'buck' | 'boost';
  bmsSeries?: 1 | 2 | 3;
  servoAngle?: number;
  pwmDuty?: number;
  tripTempC?: number;
  delaySec?: number;
  variant?: string;
  sensorLevel?: number;
  rgbColor?: string;
  logicGate?: 'AND' | 'OR' | 'NOT' | 'NAND' | 'NOR' | 'XOR';
  acAnglePct?: number;
  irradiancePct?: number;
  deltaT?: number;
  couplingPct?: number;
  digitValue?: number;
  displayText?: string;
  meterMode?: 'V' | 'I' | 'R' | 'C';
  switchPos?: number;
  potRatio?: number;
  switchClosed?: boolean;
  pinCount?: number;
  waveform?: 'sine' | 'square' | 'triangle';
}

export interface BoardComponent {
  uid: string;
  catalogId: string;
  code: string;
  nameAr: string;
  category: ComponentCategory;
  x: number;
  y: number;
  rotation: number;
  value: number;
  valueLabel: string;
  unit: string;
  voltageRating?: number;
  currentRating?: number;
  powerRating?: number;
  polarized?: boolean;
  isElectrolytic?: boolean;
  isIC?: boolean;
  forwardVoltage?: number;
  zenerVoltage?: number;
  vOut?: number;
  dropoutV?: number;
  resistanceOhm?: number;
  turnsRatio?: number;
  frequencyHz?: number;
  colorVariant?: string;
  packageType: MountPackage;
  /** User interactive state */
  switchClosed?: boolean;
  potRatio?: number;
  // Interactive module states
  servoAngle?: number;
  pwmDuty?: number;
  stepCount?: number;
  microStep?: 1 | 2 | 4 | 8 | 16;
  motorLoadPct?: number;
  bmsSeries?: 1 | 2 | 3;
  buckMode?: 'buck' | 'boost';
  targetCurrentA?: number;
  tripTempC?: number;
  delaySec?: number;
  keyPressed?: string;
  joystickX?: number;
  joystickY?: number;
  encoderCount?: number;
  irCode?: string;
  matrixPattern?: 'heart' | 'smile' | 'arrow' | 'full' | 'checker';
  hBridgeDir?: 'FWD' | 'REV' | 'BRAKE';
  triggerActive?: boolean;
  // Mega expansion interactive states
  variant?: string;
  sensorLevel?: number;        // 0..100 normalized slider for any sensor
  rgbColor?: string;           // RGB LED active hex
  logicGate?: 'AND' | 'OR' | 'NOT' | 'NAND' | 'NOR' | 'XOR';
  acAnglePct?: number;         // AC dimmer conduction %
  irradiancePct?: number;      // Solar panel light %
  deltaT?: number;             // TEG temperature gradient °C
  couplingPct?: number;        // Wireless charger coupling %
  digitValue?: number;         // 7-seg / counter digit 0..9
  displayText?: string;        // LCD / E-Ink custom message
  meterMode?: 'V' | 'I' | 'R' | 'C';
  switchPos?: number;          // Rotary switch position 1..4
  wirelessConnected?: boolean;
  pinCount?: number;
  waveform?: 'sine' | 'square' | 'triangle';
  solderingActive?: boolean;
  solderTempC?: number; // BT / RF connection toggle
  /** Persistent damage state during simulation */
  damage?: ComponentDamageState;
}

export interface ComponentDamageState {
  burned: boolean;
  exploded: boolean;
  bulged: boolean;
  fuseBlown: boolean;
  cracked: boolean;
  causeAr?: string;
  peakTempC: number;
}

export interface WireConnection {
  id: string;
  fromCompUid: string;
  fromPinId: string;
  toCompUid: string;
  toPinId: string;
  color: string;
  currentA?: number;
  overheated?: boolean;
}

export type FaultSeverity = 'critical' | 'warning' | 'info';

export type FaultCode =
  | 'SHORT_CIRCUIT'
  | 'REVERSE_POLARITY_CAP'
  | 'REVERSE_POLARITY_IC'
  | 'REVERSE_POLARITY_LED'
  | 'REVERSE_POLARITY_DIODE'
  | 'LED_NO_RESISTOR'
  | 'OVERVOLTAGE'
  | 'OVERCURRENT'
  | 'OVERPOWER_THERMAL'
  | 'FUSE_BLOWN'
  | 'MISSING_FUSE'
  | 'MISSING_GROUND'
  | 'OPEN_CIRCUIT'
  | 'FLOATING_PIN'
  | 'REGULATOR_DROPOUT'
  | 'AC_ON_DC_PART';

export interface FaultReport {
  id: string;
  code: FaultCode;
  severity: FaultSeverity;
  componentUid?: string;
  componentLabel: string;
  titleAr: string;
  rootCauseAr: string;
  mathFormulaAr: string;
  fixAr: string;
  physicalEffect: 'smoke' | 'spark' | 'bulge' | 'explode' | 'burn' | 'blow_fuse' | 'shock_warning' | 'none';
  measuredV?: number;
  measuredI?: number;
  measuredP?: number;
  ratedLimit?: string;
}

export interface ComponentTelemetry {
  uid: string;
  voltageAcross: number;
  currentA: number;
  powerW: number;
  tempC: number;
  ledBrightness: number;
  capacitorChargeV: number;
  rippleVpp?: number;
  solverFamily?: SolverFamily;
  rpm?: number;
  direction?: 'CW' | 'CCW' | 'STOP';
  deltaTempC?: number;
  flowLpm?: number;
  sensorReading?: string;
  status: 'normal' | 'warning' | 'fault' | 'damaged' | 'idle' | 'blocked';
  statusLabelAr: string;
  noteAr?: string;
}

export interface SimulationSnapshot {
  running: boolean;
  disasterMode: boolean;
  nodeCount: number;
  totalCurrentA: number;
  totalPowerW: number;
  supplyVoltageV: number;
  hasGroundRef: boolean;
  hasPowerSource: boolean;
  faults: FaultReport[];
  telemetry: Record<string, ComponentTelemetry>;
  wireCurrents: Record<string, number>;
  timestamp: number;
  summaryAr: string;
  safeToStart: boolean;
}

export interface IncidentLogEntry {
  id: string;
  timeLabel: string;
  code: FaultCode;
  severity: FaultSeverity;
  componentLabel: string;
  titleAr: string;
  rootCauseAr: string;
  mathFormulaAr: string;
  fixAr: string;
}

export interface PresetCircuit {
  id: string;
  titleAr: string;
  subtitleAr: string;
  difficulty: 'مبتدئ' | 'متوسط' | 'متقدم' | 'تجربة خطأ';
  isFaultLab?: boolean;
  goalAr: string;
  warningAr?: string;
  stepsAr: string[];
  bom: { nameAr: string; qty: number; spec: string }[];
  components: BoardComponent[];
  wires: WireConnection[];
}

export interface PSUStage {
  id: string;
  order: number;
  titleAr: string;
  shortTitleAr: string;
  componentCode: string;
  roleAr: string;
  whyEssentialAr: string;
  ifMissingAr: string;
  ifReversedAr?: string;
  keyFormula: string;
  safetyCritical?: boolean;
  polarized?: boolean;
  targetOutputLabel: string;
}

export interface SavedWorkbench {
  id: string;
  name: string;
  updatedAt: string;
  components: BoardComponent[];
  wires: WireConnection[];
}
