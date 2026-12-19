// Fixed prompt the user copies into any AI chat (with product photos / receipt / price) to get JSON that
// "My Products" → "Import from AI" understands. Keys and enum values are the stored English keys
// (config/products.js); text values are requested in the user's language. Keep in sync with
// utils/productImport.js (ALLOWED_KEYS) and PRODUCT_LIMITS.
import { PRODUCT_CATEGORY_KEYS, PRODUCT_STATUSES, PRODUCT_LIMITS as L } from './products';

const schema = `{
  "products": [
    {
      "name": "string, required, max ${L.name} chars",
      "brand": "string",
      "model": "string",
      "category": "one of: ${PRODUCT_CATEGORY_KEYS.join(', ')}",
      "status": "one of: ${PRODUCT_STATUSES.join(', ')} (default inUse)",
      "price": "number, total paid in ILS for this line (all units). Omit if unknown",
      "salePrice": "number, only if status is sold",
      "quantity": "integer",
      "purchaseDate": "YYYY-MM-DD",
      "store": "string",
      "link": "https URL of the product page, if known",
      "notes": "string, short",
      "fields": [ { "label": "string", "value": "string" } ]
    }
  ]
}`;

export const AI_PROMPT = {
  he: `אתה עוזר שממיר מוצרי אקווריום לנתונים מובנים.
אצרף תמונות של מוצר אחד או יותר (אריזה, תווית, קבלה או צילום מסך מחנות), ולפעמים גם מחיר ותיאור.

החזר אך ורק JSON תקין לפי המבנה הבא, בלי שום טקסט לפניו או אחריו:
${schema}

כללים:
- שמות המפתחות וערכי category ו-status חייבים להיות בדיוק באנגלית כמו במבנה.
- את הטקסטים (name, notes, label, value) כתוב בעברית, חוץ משמות מותג ודגם.
- בתוך fields פרט כמה שיותר נתונים טכניים רלוונטיים לסוג המוצר (למשל הספק, ספיקה, נפח, מידות, ספקטרום, מינון, תוקף, אחריות), עד ${L.fields} שדות.
- אל תמציא נתונים. מה שלא ידוע, השמט.
- price הוא מספר בלבד בשקלים (בלי סימן מטבע). אם המחיר מופיע בקבלה, השתמש בו.
- אם יש כמה מוצרים, החזר את כולם בתוך products.`,
  en: `You convert aquarium products into structured data.
I will attach photos of one or more products (packaging, label, receipt or a store screenshot), and sometimes a price and description.

Return ONLY valid JSON in the following structure, with no text before or after it:
${schema}

Rules:
- Keys and the category / status values must be exactly as in the structure (English).
- Write text values (name, notes, label, value) in English.
- In "fields", list as many relevant technical details for this kind of product as you can (e.g. power, flow, volume, dimensions, spectrum, dose, expiry, warranty), up to ${L.fields} fields.
- Do not invent data. Omit anything unknown.
- "price" is a plain number in ILS (no currency sign). If a receipt shows the price, use it.
- If there are several products, return all of them inside "products".`,
};
