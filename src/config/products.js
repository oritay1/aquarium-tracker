// "My Products" catalog: stored keys (never rename — only add), chart colors, suggested fields.
// Display labels live in i18n (t.productCategories / t.productStatuses).

export const CURRENCY = 'ILS';

// Stored category keys + chart color. Order = order in the category select and chart legend.
export const PRODUCT_CATEGORIES = [
  { key: 'Tank', color: '#0ea5e9' },
  { key: 'Lighting', color: '#f59e0b' },
  { key: 'Filtration', color: '#6366f1' },
  { key: 'CO2', color: '#14b8a6' },
  { key: 'Substrate', color: '#a16207' },
  { key: 'Hardscape', color: '#78716c' },
  { key: 'Fertilizer', color: '#22c55e' },
  { key: 'Food', color: '#f97316' },
  { key: 'Plants', color: '#16a34a' },
  { key: 'Livestock', color: '#3b82f6' },
  { key: 'Heating', color: '#ef4444' },
  { key: 'WaterCare', color: '#06b6d4' },
  { key: 'Testing', color: '#8b5cf6' },
  { key: 'Maintenance', color: '#64748b' },
  { key: 'Electrical', color: '#eab308' },
  { key: 'Other', color: '#94a3b8' },
];
export const PRODUCT_CATEGORY_KEYS = PRODUCT_CATEGORIES.map((c) => c.key);

// Stored status keys, in list display order: in use → not in use → sold / discarded.
export const PRODUCT_STATUSES = ['inUse', 'notInUse', 'sold', 'discarded'];
export const PRODUCT_STATUS_ORDER = { inUse: 0, notInUse: 1, sold: 2, discarded: 2 };

// Suggested custom-field labels per category (one click adds an empty field with that label).
export const SUGGESTED_FIELDS = {
  Tank: { he: ['נפח (ליטר)', 'מידות (ס"מ)', 'עובי זכוכית (מ"מ)', 'אחריות עד'], en: ['Volume (L)', 'Dimensions (cm)', 'Glass thickness (mm)', 'Warranty until'] },
  Lighting: { he: ['הספק (W)', 'לומן', 'ספקטרום', 'קלווין', 'דירוג IP', 'אחריות עד'], en: ['Power (W)', 'Lumens', 'Spectrum', 'Kelvin', 'IP rating', 'Warranty until'] },
  Filtration: { he: ['ספיקה (ל"ש)', 'הספק (W)', 'נפח מומלץ למיכל', 'מדיה', 'אחריות עד'], en: ['Flow (L/h)', 'Power (W)', 'Recommended tank size', 'Media', 'Warranty until'] },
  CO2: { he: ['נפח בלון', 'סוג מילוי', 'בועות לשנייה', 'מילוי אחרון'], en: ['Cylinder size', 'Fill type', 'Bubbles per second', 'Last refill'] },
  Substrate: { he: ['נפח / משקל', 'גודל גרגר', 'סוג'], en: ['Volume / weight', 'Grain size', 'Type'] },
  Hardscape: { he: ['משקל (ק"ג)', 'סוג', 'מידות'], en: ['Weight (kg)', 'Type', 'Dimensions'] },
  Fertilizer: { he: ['נפח', 'מינון', 'תדירות', 'תוקף'], en: ['Volume', 'Dose', 'Frequency', 'Expiry'] },
  Food: { he: ['משקל', 'סוג מזון', 'מינון', 'תוקף'], en: ['Weight', 'Food type', 'Portion', 'Expiry'] },
  Plants: { he: ['מיקום', 'קצב צמיחה', 'דרישות אור'], en: ['Placement', 'Growth rate', 'Light needs'] },
  Livestock: { he: ['כמות', 'גודל בוגר', 'טמפרטורה'], en: ['Count', 'Adult size', 'Temperature'] },
  Heating: { he: ['הספק (W)', 'טמפרטורה מכוונת'], en: ['Power (W)', 'Set temperature'] },
  WaterCare: { he: ['נפח', 'מינון', 'תוקף'], en: ['Volume', 'Dose', 'Expiry'] },
  Testing: { he: ['פרמטרים', 'מספר בדיקות', 'תוקף'], en: ['Parameters', 'Number of tests', 'Expiry'] },
  Maintenance: { he: ['אורך', 'חומר'], en: ['Length', 'Material'] },
  Electrical: { he: ['הספק (W)', 'מספר שקעים'], en: ['Power (W)', 'Outlets'] },
  Other: { he: ['מידות', 'אחריות עד'], en: ['Dimensions', 'Warranty until'] },
};

// Hard limits — shared by the form (maxLength) and the AI/JSON importer (validation).
export const PRODUCT_LIMITS = {
  importTextChars: 200_000, // pasted text is rejected above this, before parsing
  importProducts: 200, // products per import
  totalProducts: 500, // products per aquarium (keeps the profile document far below 1 MiB)
  name: 120,
  short: 80, // brand, model, store
  notes: 1000,
  link: 500,
  fields: 30,
  fieldLabel: 60,
  fieldValue: 300,
  maxPrice: 1_000_000,
  maxQuantity: 100_000,
};
