// Fixed prompts for "Water tests → Enter with AI". One prompt per testing method (strips, liquid kits,
// digital meters, reports/notes); each is built for the profile's tank type so the AI only returns
// parameters the app tracks. Keys are the stored water-parameter keys (config/catalogs.js); units are the
// app's units, and the prompt tells the AI how to convert. Keep in sync with utils/waterTestImport.js.
import { WATER_PARAMETERS } from './catalogs';

export const WATER_IMPORT_LIMITS = {
  textChars: 100000, // pasted reply, checked before parsing
  tests: 100, // tests per import
  notes: 500,
  problem: 300, // the AI's "problem" explanation shown to the user
};

// Method ids are stable (used in UI state only, never stored). Icons are lucide-react names.
export const WATER_AI_METHODS = [
  { id: 'strips', icon: 'Rows3' },
  { id: 'liquid', icon: 'TestTubes' },
  { id: 'digital', icon: 'Gauge' },
  { id: 'report', icon: 'NotebookPen' },
];

const paramsFor = (tankType) => WATER_PARAMETERS.filter((p) => p.types.includes(tankType));

const paramLines = (tankType, lang) => paramsFor(tankType)
  .map((p) => `- "${p.key}": ${lang === 'he' ? p.nameHe : p.nameEn}${p.unit ? ` [${p.unit}]` : ''}`)
  .join('\n');

const schema = (tankType) => {
  const keys = paramsFor(tankType).map((p) => `"${p.key}": number`).join(', ');
  return `{
  "tests": [
    { "date": "YYYY-MM-DD", ${keys}, "notes": "string" }
  ]
}`;
};

const METHOD_TEXT = {
  he: {
    strips: `שיטת הבדיקה: סטריפים (נייר בדיקה רב-פרמטרי).
אצרף תמונה של סטריפ אחרי טבילה, מונח ליד טבלת הצבעים שעל האריזה, ולפעמים גם את שם המוצר.
- זהה כל ריבוע בסטריפ לפי הסדר שמופיע על האריזה, והשווה אותו לשורה המתאימה בטבלה.
- בחר את גוון הייחוס הקרוב ביותר. אם הצבע בדיוק בין שני גוונים, תן את הערך האמצעי וציין זאת ב-notes.
- התחשב בתאורה: השתמש בחלקים הלבנים בתמונה כנקודת ייחוס לאיזון הצבע.
- אם הטבלה או הסטריפ לא נראים בבירור, אל תנחש: השמט את הפרמטר וכתוב זאת ב-notes.
- ציין ב-notes שזו בדיקת סטריפ (דיוק משוער) ואת שם המוצר אם ידוע.`,
    liquid: `שיטת הבדיקה: ערכת בדיקה בטיפות (ריאגנטים), למשל API, JBL, Sera, Salifert, Tropic Marin.
אצרף תמונות של מבחנות מול החלק הלבן של כרטיס הצבעים, ו/או מספר טיפות בבדיקות טיטרציה (KH, GH, סידן, מגנזיום), ושם הערכה.
- בבדיקות צבע: השווה את צבע המים במבחנה לכרטיס ובחר את הגוון הקרוב. אם בין שני גוונים, תן ערך אמצעי וציין זאת ב-notes.
- בבדיקות טיפות: חשב את הערך לפי הוראות הערכה. ברוב הערכות הנפוצות (API, JBL, Sera) עם דגימה של 5 מ"ל, כל טיפה = 1 °dH.
- אם הכלל של הערכה לא ידוע לך ואין תמונה של דף ההוראות, אל תנחש: כתוב את מספר הטיפות ב-notes והשמט את הערך.
- ציין ב-notes את שם הערכה.`,
    digital: `שיטת הבדיקה: מכשירים דיגיטליים, למשל עט pH, מד TDS, מדחום, Hanna Checker (פוטומטר), רפרקטומטר, או צילום מסך מבקר/אפליקציה (Apex, GHL וכדומה).
אצרף תמונות של התצוגה או צילומי מסך.
- קרא את המספר שעל התצוגה וזהה את הפרמטר לפי המכשיר, הדגם או התווית.
- מכשירים שמציגים ppb או "כחנקן/כזרחן" (למשל Hanna HI736 מציג ppb של זרחן P, HI764 מציג ppb של חנקן בניטריט): המר ליחידות שברשימה (ראה המרות).
- ברפרקטומטר קרא את סקאלת SG; אם יש רק ppt, המר.
- מוליכות חשמלית (µS/cm) היא לא TDS: אל תמיר, רק כתוב אותה ב-notes.
- ציין ב-notes את שמות המכשירים.`,
    report: `שיטת הבדיקה: דוח או רישום קיים, למשל דוח מעבדה (ICP כמו Triton, ATI, Fauna Marin), דוח איכות מים של הרשות המקומית, דף ממחברת בכתב יד, צילום מסך מאפליקציה או גיליון, או טקסט שאקליד.
- חלץ רק פרמטרים מהרשימה; התעלם מכל השאר.
- אם יש כמה תאריכים, החזר בדיקה נפרדת לכל תאריך.
- אם התאריך כתוב בלי שנה, השמט את date.
- ציין ב-notes את המקור (למשל "דוח Triton").`,
  },
  en: {
    strips: `Test method: test strips (multi-parameter dip strips).
I will attach a photo of a dipped strip lying next to the color chart printed on the package, and sometimes the product name.
- Identify each pad in the order printed on the package and compare it to the matching row of the chart.
- Pick the closest reference swatch. If the color is exactly between two swatches, give the midpoint and say so in "notes".
- Account for lighting: use white areas in the photo as a white-balance reference.
- If the chart or the strip is not clearly visible, do not guess: omit that parameter and say so in "notes".
- Say in "notes" that this is a strip test (approximate) and the product name if known.`,
    liquid: `Test method: liquid reagent (drop) test kit, e.g. API, JBL, Sera, Salifert, Tropic Marin.
I will attach photos of test tubes held against the white area of the color card, and/or drop counts for titration tests (KH, GH, calcium, magnesium), and the kit name.
- Color tests: compare the water in the tube with the card and pick the closest swatch. If between two, give the midpoint and say so in "notes".
- Drop (titration) tests: compute the value from the kit's instructions. In the most common kits (API, JBL, Sera) with a 5 mL sample, each drop = 1 °dH.
- If you don't know the kit's rule and no photo of the instructions is attached, do not guess: put the drop count in "notes" and omit the value.
- Say the kit name in "notes".`,
    digital: `Test method: digital devices, e.g. pH pen, TDS meter, thermometer, Hanna Checker (photometer), refractometer, or a controller / app screenshot (Apex, GHL, etc.).
I will attach photos of the displays or screenshots.
- Read the number on each display and identify the parameter from the device, model or label.
- Devices that show ppb or "as N / as P" (e.g. Hanna HI736 shows ppb of phosphorus P, HI764 shows ppb of nitrite-nitrogen): convert to the units in the list (see conversions).
- On a refractometer read the SG scale; if only ppt is shown, convert.
- Conductivity (µS/cm) is not TDS: do not convert it, just mention it in "notes".
- Name the devices in "notes".`,
    report: `Test method: an existing report or log, e.g. a lab report (ICP such as Triton, ATI, Fauna Marin), a local water-utility report, a handwritten notebook page, an app or spreadsheet screenshot, or text I type.
- Extract only parameters from the list; ignore everything else.
- If there are several dates, return a separate test for each date.
- If a date has no year, omit "date".
- Say the source in "notes" (e.g. "Triton report").`,
  },
};

const COMMON = {
  he: (tankType) => `אתה עוזר שממיר תוצאות של בדיקות מים באקווריום לנתונים מובנים. סוג האקווריום: ${tankType === 'saltwater' ? 'מים מלוחים (ים)' : 'מים מתוקים'}.

החזר אך ורק JSON תקין לפי המבנה הבא, בלי שום טקסט לפניו או אחריו:
${schema(tankType)}

הפרמטרים שאפשר להחזיר (מפתח: שם [יחידה]):
${paramLines(tankType, 'he')}

כללים:
- כלול רק פרמטרים שבאמת נמדדו. אל תמציא ואל תשלים ערכים חסרים.
- כל ערך הוא מספר בלבד ביחידה שברשימה, בלי סימנים כמו < או ~. ערך "מתחת לגוון הנמוך ביותר" = הערך של הגוון הנמוך ביותר (לרוב 0).
- המרות: קשיות ב-ppm (CaCO₃) חלקי 17.86 = °dH. ‏°F ל-°C: ‏(F−32)÷1.8. ‏NO₃-N כפול 4.43 = NO₃. ‏PO₄-P (או P) כפול 3.07 = PO₄. ‏NO₂-N כפול 3.28 = NO₂. ‏ppb חלקי 1000 = mg/L. מליחות ב-ppt: ‏SG ≈ 1 + ppt × 0.00075.
- אמוניה: הערך הכולל (NH₃/NH₄⁺) כפי שהערכה מציגה.
- date רק אם התאריך מופיע או נאמר במפורש; אחרת השמט אותו.
- notes קצר ובעברית.
- אם לא ניתן לקרוא שום ערך, החזר {"tests": [], "problem": "הסבר קצר בעברית מה חסר"}.`,
  en: (tankType) => `You convert aquarium water-test results into structured data. Tank type: ${tankType === 'saltwater' ? 'saltwater (marine)' : 'freshwater'}.

Return ONLY valid JSON in the following structure, with no text before or after it:
${schema(tankType)}

Parameters you may return (key: name [unit]):
${paramLines(tankType, 'en')}

Rules:
- Include only parameters that were actually measured. Never invent or fill in missing values.
- Every value is a plain number in the listed unit, with no signs such as < or ~. A reading "below the lowest swatch" = the lowest swatch value (usually 0).
- Conversions: hardness in ppm (CaCO₃) ÷ 17.86 = °dH. °F to °C: (F−32) ÷ 1.8. NO₃-N × 4.43 = NO₃. PO₄-P (or P) × 3.07 = PO₄. NO₂-N × 3.28 = NO₂. ppb ÷ 1000 = mg/L. Salinity in ppt: SG ≈ 1 + ppt × 0.00075.
- Ammonia: the total value (NH₃/NH₄⁺) as the kit shows it.
- "date" only if the date is shown or stated; otherwise omit it.
- "notes" short, in English.
- If no value can be read, return {"tests": [], "problem": "short explanation of what is missing"}.`,
};

export function buildWaterPrompt(methodId, lang, tankType = 'freshwater') {
  const l = lang === 'he' ? 'he' : 'en';
  const method = METHOD_TEXT[l][methodId] || METHOD_TEXT[l].report;
  return `${COMMON[l](tankType)}\n\n${method}`;
}
