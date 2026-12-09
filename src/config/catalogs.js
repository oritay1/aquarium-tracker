export const BASE_SUBSTRATES = [
  'None',
  'ADA Power Sand Advance',
  'ADA Power Sand Basic',
  'Tropica Plant Growth Substrate',
  'JBL AquaBasis plus',
  'Dennerle DeponitMix',
  'Seachem Fluorite',
  'Custom / Other',
];

export const MAIN_SUBSTRATES = [
  'ADA Aqua Soil Amazonia Ver.2',
  'ADA Aqua Soil Amazonia (Original)',
  'ADA Aqua Soil Malaya / Africana',
  'Tropica Aquarium Soil',
  'Tropica Aquarium Soil Powder',
  'Fluval Stratum',
  'JBL Manado',
  'Seachem Flourite Black',
  'Inert Quartz / Gravel',
  'Inert Sand (Silica / Pool Filter)',
  'Aragonite / Coral Sand (Marine)',
  'Bare Bottom',
  'Custom / Other',
];

export const LIGHT_SPECTRUM_TYPES = [
  { id: 'white_led', labelHe: 'LED לבן (6500K–7000K)', labelEn: 'White LED (6500K–7000K)', ppfPerLumen: 0.015 },
  { id: 'wrgb', labelHe: 'WRGB / ספקטרום מלא לצמחייה', labelEn: 'WRGB / Full-Spectrum Plant', ppfPerLumen: 0.019 },
  { id: 'rgb_uva', labelHe: 'RGB + UVA (Tanning / Full-Spectrum)', labelEn: 'RGB + UVA (Tanning / Full-Spectrum)', ppfPerLumen: 0.0185 },
  { id: 'marine_actinic', labelHe: 'מלוחים / אקטיני (Blue/Actinic)', labelEn: 'Marine / Actinic', ppfPerLumen: 0.021 },
  { id: 'fluorescent', labelHe: 'פלורסנט T5 / T8', labelEn: 'Fluorescent T5 / T8', ppfPerLumen: 0.014 },
];

export const MOUNTING_TYPES = [
  { id: 'submersible', labelHe: 'טבול במים (Submersible)', labelEn: 'Submersible', efficiency: 0.82 },
  { id: 'hood', labelHe: 'בתוך מכסה (Under Hood)', labelEn: 'Under Hood', efficiency: 0.78 },
  { id: 'mounted', labelHe: 'רגליות / תלוי מעל המים', labelEn: 'Mounted / Hanging Above', efficiency: 0.68 },
];

export const IP_RATINGS = ['IP68', 'IPX8', 'IP67', 'IP65', 'IP44', 'Not Waterproof'];

// Stored values for list categories. These strings are persisted in Firestore, so never rename them;
// display labels live in i18n.js (placements / livestockCategories / logCategories).
export const PLANT_PLACEMENTS = ['Foreground', 'Midground', 'Background', 'Epiphyte', 'Floating'];
export const LIVESTOCK_CATEGORIES = ['Fish', 'Shrimp', 'Snail', 'Coral'];
export const LOG_CATEGORIES = ['General', 'Trimming', 'Filter', 'Dosing', 'Algae', 'WaterChange', 'WaterTest'];

// Repeat presets for maintenance tasks (days; 0 = one-time). Any positive integer is allowed via "custom".
export const TASK_INTERVAL_PRESETS = [0, 1, 3, 7, 14, 30];

// Target ranges: [min, max] = ideal (green), outside = amber, beyond warnMin/warnMax = red.
// `overrides` replaces any of these per tank type (see getParamRange in utils/calculations.js).
export const WATER_PARAMETERS = [
  { key: 'nh3', label: 'NH₃/NH₄', nameHe: 'אמוניה', nameEn: 'Ammonia', unit: 'mg/L', min: 0, max: 0.02, warnMax: 0.25, color: '#ef4444', types: ['freshwater', 'saltwater'] },
  { key: 'no2', label: 'NO₂', nameHe: 'ניטריט', nameEn: 'Nitrite', unit: 'mg/L', min: 0, max: 0.05, warnMax: 0.2, color: '#f97316', types: ['freshwater', 'saltwater'] },
  { key: 'no3', label: 'NO₃', nameHe: 'ניטראט', nameEn: 'Nitrate', unit: 'mg/L', min: 0, max: 20, warnMax: 40, color: '#eab308', types: ['freshwater', 'saltwater'],
    overrides: { saltwater: { min: 0, max: 10, warnMax: 25 } } },
  { key: 'ph', label: 'pH', nameHe: 'חומציות (pH)', nameEn: 'pH', unit: '', min: 6.0, max: 7.5, warnMin: 5.5, warnMax: 8.2, color: '#8b5cf6', types: ['freshwater', 'saltwater'],
    overrides: { saltwater: { min: 7.9, max: 8.4, warnMin: 7.6, warnMax: 8.6 } } },
  { key: 'gh', label: 'GH', nameHe: 'קשיות כללית (GH)', nameEn: 'General Hardness', unit: '°dH', min: 3, max: 10, warnMax: 16, color: '#06b6d4', types: ['freshwater'] },
  { key: 'kh', label: 'KH', nameHe: 'קשיות פחמתית (KH)', nameEn: 'Carbonate Hardness', unit: '°dH', min: 2, max: 8, warnMax: 12, color: '#3b82f6', types: ['freshwater', 'saltwater'],
    overrides: { saltwater: { min: 7, max: 11, warnMin: 6, warnMax: 13 } } },
  { key: 'cl2', label: 'Cl₂', nameHe: 'כלור (Cl₂)', nameEn: 'Chlorine', unit: 'mg/L', min: 0, max: 0, warnMax: 0.1, color: '#10b981', types: ['freshwater', 'saltwater'] },
  { key: 'co2', label: 'CO₂', nameHe: 'פחמן דו-חמצני', nameEn: 'CO₂', unit: 'mg/L', min: 0, max: 30, warnMax: 35, color: '#14b8a6', types: ['freshwater'] },
  { key: 'temp', label: 'Temp', nameHe: 'טמפרטורה', nameEn: 'Temperature', unit: '°C', min: 22, max: 27, warnMin: 20, warnMax: 29, color: '#ec4899', types: ['freshwater', 'saltwater'],
    overrides: { saltwater: { min: 24, max: 27, warnMin: 22, warnMax: 29 } } },
  { key: 'tds', label: 'TDS', nameHe: 'מוצקים מומסים (TDS)', nameEn: 'TDS', unit: 'ppm', min: 100, max: 350, warnMax: 500, color: '#6366f1', types: ['freshwater'] },
  { key: 'po4', label: 'PO₄', nameHe: 'פוספט', nameEn: 'Phosphate', unit: 'mg/L', min: 0, max: 1.5, warnMax: 3, color: '#a855f7', types: ['freshwater', 'saltwater'],
    overrides: { saltwater: { min: 0, max: 0.1, warnMax: 0.25 } } },
  { key: 'fe', label: 'Fe', nameHe: 'ברזל', nameEn: 'Iron', unit: 'mg/L', min: 0.05, max: 0.5, warnMax: 1, color: '#b45309', types: ['freshwater'] },
  { key: 'salinity', label: 'Salinity', nameHe: 'מליחות', nameEn: 'Salinity', unit: 'SG', min: 1.023, max: 1.026, warnMin: 1.020, warnMax: 1.028, color: '#0284c7', types: ['saltwater'] },
  { key: 'ca', label: 'Ca', nameHe: 'סידן', nameEn: 'Calcium', unit: 'ppm', min: 380, max: 450, warnMin: 350, warnMax: 500, color: '#0ea5e9', types: ['saltwater'] },
  { key: 'mg', label: 'Mg', nameHe: 'מגנזיום', nameEn: 'Magnesium', unit: 'ppm', min: 1250, max: 1350, warnMin: 1150, warnMax: 1450, color: '#2dd4bf', types: ['saltwater'] },
];
