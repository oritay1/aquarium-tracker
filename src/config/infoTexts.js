// Explanations shown by <InfoTip>. Keys: calculated metrics, plus `param_<key>` for each water parameter
// (the app's target range is appended automatically for parameters). Keep he/en keys in sync.

export const INFO_TEXTS = {
  he: {
    grossVolume: {
      title: 'נפח ברוטו',
      body: 'הנפח החיצוני של המיכל: אורך × רוחב × גובה לפי המידות החיצוניות. זו לא כמות המים בפועל.',
    },
    netVolume: {
      title: 'נפח פנימי מחושב',
      body: 'הנפח הפנימי אחרי הורדת עובי הזכוכית (משני הצדדים באורך וברוחב, ופעם אחת בתחתית). עדיין כולל את המקום שתופסים המצע, האבנים, העץ והמרווח העליון.',
    },
    actualVolume: {
      title: 'נפח בפועל',
      body: 'כמות המים האמיתית במיכל. אם לא הוזן ערך, האפליקציה מעריכה 85% מהנפח הפנימי כדי לפצות על מצע, נוף ומרווח עליון. משמש לחישוב ליטרים בהחלפת מים ולחישוב לומן לליטר. אם מדדת בפועל (למשל לפי כמות המילוי), הזן את המספר בעריכת הפרופיל.',
    },
    tankAge: {
      title: 'גיל האקווריום',
      body: 'מספר הימים מאז תאריך ההקמה. בשבועות הראשונים המיכל עובר מחזור חנקן (Cycling): כדאי לבדוק אמוניה וניטריט לעיתים קרובות ולהוסיף דגים בהדרגה.',
    },
    lastWaterChange: {
      title: 'החלפת מים אחרונה',
      body: 'כמה ימים עברו מהחלפת המים האחרונה שנרשמה. מקובל להחליף 20%–50% פעם בשבוע, ובמיכל צעיר או עם מצע אקטיבי לעיתים קרובות יותר.',
    },
    waterChangeLiters: {
      title: 'ליטרים משוערים',
      body: 'אחוז ההחלפה כפול הנפח בפועל של המיכל. הדיוק תלוי בנפח שהוזן בפרופיל.',
    },
    lastTest: {
      title: 'בדיקת מים אחרונה',
      body: 'כמה ימים עברו מבדיקת המים האחרונה. במיכל מבושל ויציב מספיקה בדיקה פעם בשבוע עד שבועיים; במיכל חדש, אחרי שינוי או כשיש בעיה, בודקים לעיתים קרובות יותר.',
    },
    par: {
      title: 'PAR משוער בקרקעית',
      body: 'PAR (ליתר דיוק PPFD) הוא כמות האור השימושי לפוטוסינתזה שמגיעה לקרקעית, ביחידות µmol/m²/s. החישוב התיאורטי: לומן מומר לפוטונים לפי סוג הספקטרום, מתוקן לפי אופן ההתקנה והגובה, מחולק בשטח הפנים, ומופחת לפי הבליעה בעומק המים. כקו מנחה: מתחת ל-30 נמוך (אנוביאס, מוס, קריפטוקורין), 30–60 בינוני, 60–100 בינוני-גבוה, ומעל 100 גבוה (דורש CO₂ ודישון). מד PAR אמיתי מדויק יותר.',
    },
    surfacePar: {
      title: 'PAR בפני המים',
      body: 'הערכת ה-PAR ממש מתחת לפני המים, לפני הבליעה בעומק. ההפרש בינו לבין ה-PAR בקרקעית מראה כמה אור נבלע בדרך לצמחים הנמוכים.',
    },
    dli: {
      title: 'DLI – אור יומי מצטבר',
      body: 'DLI (Daily Light Integral) הוא סך האור שמגיע לקרקעית במשך יום, ביחידות mol/m²/day. החישוב: PAR בקרקעית × שעות התאורה × 0.0036. הוא משלב עוצמה ומשך, ולכן מאפשר להשוות בין תאורה חזקה וקצרה לבין חלשה וארוכה. הרבה אור בלי CO₂ ודישון מתאימים נוטה לעודד אצות.',
    },
    lumensPerLiter: {
      title: 'לומן לליטר',
      body: 'סך הלומן האפקטיבי (אחרי הדימר) חלקי נפח המים. מדד ותיק וגס לעוצמת תאורה: הוא לא מתחשב בספקטרום, בעומק או בכיוון האור, ולכן PAR מדד טוב יותר. שימושי בעיקר להשוואה בין מיכלים.',
    },
    totalPower: {
      title: 'הספק כולל',
      body: 'סך ההספק החשמלי של גופי התאורה הפעילים אחרי הדימר, בהנחה שההספק יורד ביחס לעוצמה. שימושי להערכת צריכת החשמל, פחות להערכת כמות האור.',
    },
    co2Estimate: {
      title: 'הערכת CO₂',
      body: 'הערכת ריכוז ה-CO₂ מתוך pH ו-KH לפי הנוסחה 3 × KH × 10^(7−pH). במיכל High Tech מקובל לכוון ל-20–30 mg/L. החישוב מניח שהבופר היחיד במים הוא קרבונט: מצע אקטיבי, עצים וחומצות הומיות מורידים את ה-pH, ולכן התוצאה עלולה לצאת גבוהה מהאמת. Drop Checker מדויק יותר.',
    },
    nextTask: {
      title: 'המשימה הבאה',
      body: 'משימת התחזוקה הקרובה ביותר מלוח המשימות. לתזכורות בטלפון, הוסף את המשימה ליומן Google מתוך לשונית לוח המשימות.',
    },
    productsTotal: {
      title: 'סך ההוצאות',
      body: 'הסכום של כל המחירים ששולמו על המוצרים באקווריום הזה, פחות מחירי המכירה של מוצרים שסומנו "נמכר". לדוגמה, מוצר שנקנה ב-300 ונמכר ב-100 מוסיף לסכום 200 בלבד. מוצר שנזרק נשאר בסכום, כי הכסף הוצא. מוצרים בלי מחיר לא נספרים, ולכן כדאי להשלים להם מחיר (הכפתור הצהוב מציג אותם). מחיר 0 הוא מחיר תקין, למשל למוצר שקיבלת בחינם.',
    },
    productsCharts: {
      title: 'פילוח ההוצאות',
      body: '"לפי קטגוריה" מראה כמה מכלל ההוצאה הלך לכל סוג מוצר (אחרי קיזוז מכירות), באחוזים ובשקלים. "לפי חודש" מראה כמה קנית בכל חודש, לפי תאריך הקנייה, ולכן מוצר בלי תאריך קנייה לא יופיע בו.',
    },
    productFields: {
      title: 'פרטים ופרמטרים',
      body: 'לכל מוצר נתונים אחרים: לפילטר יש ספיקה, לתאורה הספק ולומן, לדשן מינון ותוקף. כאן מוסיפים כמה שדות שרוצים, כל שדה עם שם וערך. ההצעות המקווקוות מותאמות לקטגוריה שנבחרה, ולחיצה עליהן מוסיפה שדה מוכן.',
    },
    addToProducts: {
      title: 'הוספה למוצרים שלי',
      body: 'כפתור החבילה ליד פריט (גוף תאורה, צמח או בעל חיים) יוצר ממנו מוצר בלשונית "המוצרים שלי", עם השם והפרטים שכבר הזנת, כדי שלא תצטרך להקליד שוב. אחר כך נשאר להוסיף שם מחיר, תאריך קנייה ותמונה. אחרי ההוספה הכפתור הופך לסימן ✓, וכך אי אפשר להוסיף את אותו פריט פעמיים. מחיקת הפריט המקורי לא מוחקת את המוצר.',
    },
    waterAiImport: {
      title: 'הזנת בדיקת מים בעזרת AI',
      body: 'יש ארבע שיטות בדיקה, ולכל אחת פרומפט משלה. סטריפים: ה-AI משווה את ריבועי הסטריפ לטבלת הצבעים שעל האריזה, ולכן חייבים לצרף את שניהם באותה תמונה. ערכת טיפות: השוואת צבע המבחנה לכרטיס, וחישוב לפי מספר טיפות. מכשיר דיגיטלי: קריאת התצוגה. דוח או רישום: חילוץ ערכים מדוח מעבדה, ממחברת או מטקסט, כולל כמה תאריכים. הפרומפט נבנה לפי סוג האקווריום ומבקש מספרים ביחידות של האפליקציה, כולל המרות (למשל ppm ל-°dH). קריאת צבעים בתמונה היא הערכה, ולכן בודקים את הערכים לפני השמירה. הנתונים עוברים בדיקה קפדנית: רק פרמטרים מוכרים נקלטים, כל ערך חייב להיות מספר בטווח הגיוני, תאריכים נבדקים (לא בעתיד), ובדיקות שכבר קיימות מדולגות. שום דבר לא נשמר בלי שתאשר.',
    },
    aiImport: {
      title: 'ייבוא בעזרת AI',
      body: 'הפרומפט מבקש מה-AI להחזיר את פרטי המוצר במבנה JSON קבוע, שהאפליקציה יודעת לקרוא. הנתונים עוברים בדיקה קפדנית לפני שהם מוצגים: רק שדות מוכרים נקלטים, לכל ערך יש מגבלת אורך, מספרים ותאריכים נבדקים, קישורים מתקבלים רק בפורמט https, ותווים חשודים מוסרים. שום דבר לא נשמר בלי שתאשר. מוצר אחד נפתח בטופס לבדיקה, וכמה מוצרים מוצגים ברשימה לפני ההוספה. תמונות לא עוברות דרך ה-JSON, ומוסיפים אותן בעריכת המוצר.',
    },
    pushNotifications: {
      title: 'התראות לטלפון',
      body: 'ההתראות נשלחות משרת מתוזמן שבודק בערך כל 10 דקות אילו משימות הגיע זמנן, ולכן התראה עשויה להגיע באיחור של כמה דקות (ולפעמים יותר). ההתראה נשלחת פעם אחת לכל מועד: אם משימה חוזרת לא סומנה כבוצעה, לא יישלחו תזכורות נוספות עד המועד הבא. ההפעלה היא לכל מכשיר בנפרד. באייפון (iOS 16.4 ומעלה) צריך קודם להוסיף את האפליקציה למסך הבית ולפתוח אותה משם. מתוך האתר המוטמע ב-Google Sites אי אפשר להפעיל התראות, ולכן פותחים את האפליקציה בלשונית נפרדת. "התראת בדיקה" מוצגת מהמכשיר עצמו ובודקת שהוא מציג התראות; היא לא עוברת דרך השרת.',
    },
    scheduleReminders: {
      title: 'תזכורות, התראות ויומן Google',
      body: 'משימות שהגיע מועדן מסומנות באפליקציה (מונה בלשונית ובלוח הבקרה). יש שתי דרכים לקבל תזכורת בטלפון, ואפשר להשתמש בשתיהן. הראשונה: סמן במשימה "התראה לטלפון" וקבע שעה, ובמכשיר שהפעלת בו התראות תתקבל התראה ביום המשימה. השנייה: לחץ על כפתור היומן ליד משימה, ייפתח Google Calendar עם אירוע ממולא מראש (כולל חזרתיות), ואחרי השמירה תקבל את ההתראות הרגילות של היומן. שינוי משימה באפליקציה לא מעדכן את היומן אוטומטית, לכן עדכן גם שם. סימון "בוצע" מזיז את המועד הבא לפי תאריך הביצוע, ולכן הוא יכול להתרחק מהאירוע ביומן.',
    },
    param_nh3: {
      title: 'אמוניה / אמוניום (NH₃/NH₄)',
      body: 'נוצרת מפירוק הפרשות, שאריות מזון וחומר צמחי נרקב. רעילה מאוד לדגים ולשרימפס, בעיקר בצורת NH₃ שמתרבה ב-pH ובטמפרטורה גבוהים. במיכל מבושל היא אמורה להיות 0. ערך חיובי מעיד על מחזור חנקן לא שלם, עומס יתר או משהו שנרקב. מצעים אקטיביים חדשים משחררים אמוניה בשבועות הראשונים.',
    },
    param_no2: {
      title: 'ניטריט (NO₂)',
      body: 'שלב ביניים במחזור החנקן: חיידקים הופכים אמוניה לניטריט, ואחר כך לניטראט. רעיל, כי הוא פוגע ביכולת הדם לשאת חמצן. במיכל מבושל הוא אמור להיות 0. ערך חיובי מעיד בדרך כלל על מיכל צעיר או על פגיעה בחיידקי הפילטר.',
    },
    param_no3: {
      title: 'ניטראט (NO₃)',
      body: 'התוצר הסופי של מחזור החנקן. רעיל הרבה פחות, מצטבר עם הזמן ויורד בהחלפות מים ובצריכה של הצמחים. במיכל צמחייה הוא גם חומר מזין: ערך של 0 לאורך זמן עלול לעכב צמיחה. ערכים גבוהים לאורך זמן מעודדים אצות ומלחיצים דגים.',
    },
    param_ph: {
      title: 'חומציות (pH)',
      body: 'סקאלה לוגריתמית: כל יחידה היא פי 10. רוב דגי וצמחי המים המתוקים מסתדרים בטווח רחב, ויציבות חשובה יותר מערך מדויק. מצע אקטיבי ו-CO₂ מורידים את ה-pH, ו-KH גבוה מייצב אותו. במים מלוחים ה-pH גבוה יותר ותלוי מאוד באלקליניות ובאוורור.',
    },
    param_gh: {
      title: 'קשיות כללית (GH)',
      body: 'ריכוז הסידן והמגנזיום במים. חשובה לבריאות הדגים, לשרימפס (בניית השלד בזמן התנשלות) ולצמחים, שצורכים Ca ו-Mg כחומרי הזנה. ‏1°dH ≈ ‏17.8 ppm.',
    },
    param_kh: {
      title: 'קשיות פחמתית (KH)',
      body: 'האלקליניות: היכולת של המים לבלום שינויי pH. KH נמוך מאוד מאפשר קפיצות pH; מצעים אקטיביים מורידים אותו בכוונה. משמש גם לחישוב הערכת ה-CO₂. במים מלוחים KH יציב קריטי לאלמוגים.',
    },
    param_cl2: {
      title: 'כלור (Cl₂)',
      body: 'כלור או כלוראמין ממי הברז, רעילים לדגים ולחיידקי הפילטר. אמור להיות תמיד 0. כשמחליפים מים ממי ברז, מוסיפים מנטרל כלור (Water Conditioner).',
    },
    param_co2: {
      title: 'פחמן דו-חמצני (CO₂)',
      body: 'המזון העיקרי של הצמחים. במיכל Low Tech בדרך כלל יש רק כמה mg/L; במיכל High Tech עם הזרקה מכוונים ל-20–30. מעל כ-30–35 עולה הסיכון לדגים (קושי נשימה), במיוחד כשתנועת המים על פני השטח חלשה.',
    },
    param_temp: {
      title: 'טמפרטורה',
      body: 'משפיעה על חילוף החומרים של הדגים, על כמות החמצן המומס (מים חמים מכילים פחות חמצן) ועל קצב הגדילה של צמחים ואצות. גם היציבות חשובה: הימנע משינויים של יותר מ-2°C ביום.',
    },
    param_tds: {
      title: 'מוצקים מומסים (TDS)',
      body: 'סך המלחים והמינרלים המומסים, נמדד לפי מוליכות. הוא לא מראה מה מומס, רק כמה. שימושי לבדיקת עקביות של מי ברז או RO ולגידול שרימפס. עלייה הדרגתית לאורך זמן מעידה על הצטברות, והחלפות מים יורידו אותה.',
    },
    param_po4: {
      title: 'פוספט (PO₄)',
      body: 'חומר מזין לצמחים (ה-P ב-NPK). במיכל צמחייה מדושן ערכים של כ-0.5–2 mg/L תקינים ואף נחוצים; בלי מספיק צמחים, ערך גבוה מעודד אצות. במים מלוחים (שונית) הוא צריך להיות נמוך מאוד.',
    },
    param_fe: {
      title: 'ברזל (Fe)',
      body: 'מיקרו-נוטריינט חיוני לייצור כלורופיל. מחסור מתבטא בעלים צעירים חיוורים או צהובים עם עורקים ירוקים. מגיע בעיקר מדשן נוזלי ומצע מועשר. עודף משמעותי עלול לעודד אצות.',
    },
    param_salinity: {
      title: 'מליחות (SG)',
      body: 'נמדדת ככובד סגולי בהידרומטר או ברפרקטומטר. היציבות קריטית: אידוי מעלה את המליחות, ולכן משלימים מים שהתאדו במים מתוקים (RO) ולא במים מלוחים.',
    },
    param_ca: {
      title: 'סידן (Ca)',
      body: 'אבן הבניין של שלד האלמוגים והאצות הגירניות. נצרך כל הזמן במיכל שונית ומוחזר בתוספים. נמצא באיזון עם האלקליניות (KH) והמגנזיום.',
    },
    param_mg: {
      title: 'מגנזיום (Mg)',
      body: 'שומר על איזון הסידן והאלקליניות ומונע את שקיעתם. אם קשה להעלות סידן או KH, כדאי לבדוק קודם את המגנזיום.',
    },
  },
  en: {
    grossVolume: {
      title: 'Gross Volume',
      body: 'The outer volume of the tank: length × width × height using the external dimensions. This is not the actual amount of water.',
    },
    netVolume: {
      title: 'Calculated Internal Volume',
      body: 'Internal volume after subtracting glass thickness (both sides for length and width, once for the bottom). It still includes the space taken by substrate, rocks, wood and the top gap.',
    },
    actualVolume: {
      title: 'Actual Volume',
      body: 'The real amount of water in the tank. If not entered, the app estimates 85% of the internal volume to account for substrate, hardscape and the top gap. Used for water-change liters and lumens per liter. If you measured it (e.g. while filling), enter it in the profile settings.',
    },
    tankAge: {
      title: 'Tank Age',
      body: 'Days since the setup date. During the first weeks the tank goes through the nitrogen cycle: test ammonia and nitrite often and add livestock gradually.',
    },
    lastWaterChange: {
      title: 'Last Water Change',
      body: 'Days since the last recorded water change. Changing 20–50% weekly is common; young tanks and active soils benefit from more frequent changes.',
    },
    waterChangeLiters: {
      title: 'Estimated Liters',
      body: 'Change percentage multiplied by the actual tank volume. Accuracy depends on the volume entered in the profile.',
    },
    lastTest: {
      title: 'Last Water Test',
      body: 'Days since the last water test. A stable, cycled tank is usually fine with weekly or bi-weekly tests; test more often in new tanks, after changes, or when something looks wrong.',
    },
    par: {
      title: 'Estimated Substrate PAR',
      body: 'PAR (strictly, PPFD) is the photosynthetically useful light reaching the substrate, in µmol/m²/s. Theoretical estimate: lumens are converted to photons by spectrum type, corrected for mounting and height, divided by the surface area, and attenuated by water depth. Rough guide: below 30 low (Anubias, moss, Cryptocoryne), 30–60 medium, 60–100 medium-high, above 100 high (needs CO₂ and fertilization). A real PAR meter is more accurate.',
    },
    surfacePar: {
      title: 'Surface PAR',
      body: 'Estimated PAR just below the water surface, before depth attenuation. The gap between this and substrate PAR shows how much light is absorbed on its way to low-growing plants.',
    },
    dli: {
      title: 'DLI – Daily Light Integral',
      body: 'Total light reaching the substrate over a day, in mol/m²/day. Calculated as substrate PAR × photoperiod hours × 0.0036. It combines intensity and duration, so it compares strong-short lighting with weak-long lighting. Lots of light without matching CO₂ and nutrients tends to cause algae.',
    },
    lumensPerLiter: {
      title: 'Lumens per Liter',
      body: 'Effective lumens (after dimming) divided by water volume. An old, rough intensity metric: it ignores spectrum, depth and beam direction, so PAR is a better measure. Mostly useful for comparing tanks.',
    },
    totalPower: {
      title: 'Total Power',
      body: 'Combined electrical power of active fixtures after dimming, assuming power scales with intensity. Useful for estimating electricity use, less so for estimating light.',
    },
    co2Estimate: {
      title: 'Estimated CO₂',
      body: 'CO₂ concentration estimated from pH and KH: 3 × KH × 10^(7−pH). High-tech tanks usually target 20–30 mg/L. The formula assumes carbonate is the only buffer: active soil, wood and humic acids lower pH, so the result may read higher than reality. A drop checker is more reliable.',
    },
    nextTask: {
      title: 'Next Task',
      body: 'The nearest maintenance task from the schedule. For phone reminders, add the task to Google Calendar from the Schedule tab.',
    },
    productsTotal: {
      title: 'Total spending',
      body: 'The sum of all prices paid for this aquarium\'s products, minus the sale price of products marked "Sold". For example, a product bought for 300 and sold for 100 adds only 200. A discarded product stays in the total, because the money was spent. Products without a price are not counted, so fill them in (the yellow button lists them). A price of 0 is valid, e.g. for something you got for free.',
    },
    productsCharts: {
      title: 'Spending breakdown',
      body: '"By category" shows how much of your total went to each kind of product (after sales), in percent and shekels. "By month" shows how much you bought each month by purchase date, so products without a purchase date are not included there.',
    },
    productFields: {
      title: 'Details & parameters',
      body: 'Every product has different data: a filter has a flow rate, a light has power and lumens, a fertilizer has a dose and expiry. Add as many fields as you like, each with a name and a value. The dashed suggestions match the selected category; click one to add a ready-made field.',
    },
    addToProducts: {
      title: 'Add to My Products',
      body: 'The package button next to an item (a light, plant or animal) creates a product from it in "My Products", with the name and details you already entered, so you don\'t type them twice. Then add the price, purchase date and photo there. Once added, the button turns into a ✓, so the same item can\'t be added twice. Deleting the original item does not delete the product.',
    },
    waterAiImport: {
      title: 'Water tests with AI',
      body: 'There are four testing methods, each with its own prompt. Strips: the AI compares the strip pads to the color chart on the package, so both must be in the same photo. Drop kit: compares the tube color to the card, and computes drop-count tests. Digital meter: reads the display. Report or log: extracts values from a lab report, a notebook or text, including several dates. The prompt is built for the tank type and asks for numbers in the app\'s units, with conversions (e.g. ppm to °dH). Reading colors from a photo is an estimate, so review the values before saving. The data is checked strictly: only known parameters are accepted, every value must be a number in a plausible range, dates are validated (not in the future), and tests already in the list are skipped. Nothing is saved until you confirm.',
    },
    aiImport: {
      title: 'Import with AI',
      body: 'The prompt asks the AI to return the product details in a fixed JSON structure the app can read. The data is strictly checked before it is shown: only known fields are accepted, every value has a length limit, numbers and dates are validated, links must be https, and suspicious characters are removed. Nothing is saved without your confirmation: one product opens in the form for review, several are listed before adding. Photos don\'t go through the JSON; add them when editing the product.',
    },
    pushNotifications: {
      title: 'Phone notifications',
      body: 'Notifications are sent by a scheduled server job that checks about every 10 minutes which tasks are due, so a notification may arrive a few minutes late (occasionally more). Each due date notifies once: if a recurring task is not marked done, no further reminders are sent until its next date. Enable notifications on each device separately. On iPhone (iOS 16.4+), first add the app to the Home Screen and open it from there. Notifications cannot be enabled inside the Google Sites embed, so open the app in its own tab. "Test notification" is shown by the device itself to check that it displays notifications; it does not go through the server.',
    },
    scheduleReminders: {
      title: 'Reminders, notifications & Google Calendar',
      body: 'Due tasks are highlighted in the app (a counter on the tab and on the dashboard). There are two ways to get a reminder on your phone, and you can use both. First: tick "Phone notification" on a task and set a time; devices where notifications are enabled get a notification on the due date. Second: press the calendar button next to a task: Google Calendar opens with a pre-filled event (including recurrence), and after saving you get your calendar\'s usual notifications. Editing a task in the app does not update the calendar automatically, so update it there too. Marking a task done schedules the next one from the completion date, so it may drift from the calendar event.',
    },
    param_nh3: {
      title: 'Ammonia (NH₃/NH₄)',
      body: 'Produced by decaying waste, leftover food and rotting plant matter. Highly toxic to fish and shrimp, especially as NH₃, which increases at higher pH and temperature. Should be 0 in a cycled tank. A positive reading means an incomplete cycle, overload, or something rotting. New active soils release ammonia during the first weeks.',
    },
    param_no2: {
      title: 'Nitrite (NO₂)',
      body: 'An intermediate step of the nitrogen cycle: bacteria convert ammonia to nitrite and then to nitrate. Toxic: it impairs the blood\'s ability to carry oxygen. Should be 0 in a cycled tank; a positive reading usually means a young tank or damaged filter bacteria.',
    },
    param_no3: {
      title: 'Nitrate (NO₃)',
      body: 'The end product of the nitrogen cycle. Much less toxic; it accumulates over time and is reduced by water changes and plant uptake. In planted tanks it is also a nutrient: a long-term 0 can stall growth. Persistently high levels encourage algae and stress fish.',
    },
    param_ph: {
      title: 'pH',
      body: 'A logarithmic scale: each unit is ×10. Most freshwater fish and plants tolerate a wide range, and stability matters more than an exact value. Active soil and CO₂ lower pH; higher KH stabilizes it. Marine pH is higher and depends strongly on alkalinity and aeration.',
    },
    param_gh: {
      title: 'General Hardness (GH)',
      body: 'Calcium and magnesium concentration. Important for fish health, for shrimp (shell building during molting) and for plants, which use Ca and Mg as nutrients. 1°dH ≈ 17.8 ppm.',
    },
    param_kh: {
      title: 'Carbonate Hardness (KH)',
      body: 'Alkalinity: the water\'s ability to buffer pH changes. Very low KH allows pH swings; active soils lower it on purpose. Also used to estimate CO₂. In marine tanks, stable KH is critical for corals.',
    },
    param_cl2: {
      title: 'Chlorine (Cl₂)',
      body: 'Chlorine or chloramine from tap water, toxic to fish and filter bacteria. Should always be 0. Use a water conditioner whenever you change water with tap water.',
    },
    param_co2: {
      title: 'Carbon Dioxide (CO₂)',
      body: 'The main food of aquatic plants. Low-tech tanks usually hold only a few mg/L; injected high-tech tanks target 20–30. Above roughly 30–35 the risk to fish rises (breathing difficulty), especially with weak surface agitation.',
    },
    param_temp: {
      title: 'Temperature',
      body: 'Affects fish metabolism, dissolved oxygen (warm water holds less oxygen) and the growth rate of plants and algae. Stability matters too: avoid swings of more than 2°C per day.',
    },
    param_tds: {
      title: 'Total Dissolved Solids (TDS)',
      body: 'Total dissolved salts and minerals, measured via conductivity. It tells you how much is dissolved, not what. Useful for checking tap/RO consistency and for shrimp keeping. A gradual rise over time indicates build-up that water changes will reduce.',
    },
    param_po4: {
      title: 'Phosphate (PO₄)',
      body: 'A plant nutrient (the P in NPK). In fertilized planted tanks roughly 0.5–2 mg/L is normal and even needed; without enough plants, high phosphate encourages algae. In reef tanks it should be very low.',
    },
    param_fe: {
      title: 'Iron (Fe)',
      body: 'An essential micronutrient for chlorophyll. Deficiency shows as pale or yellow new leaves with green veins. Supplied mainly by liquid fertilizer and enriched substrate. A large excess may encourage algae.',
    },
    param_salinity: {
      title: 'Salinity (SG)',
      body: 'Measured as specific gravity with a hydrometer or refractometer. Stability is critical: evaporation raises salinity, so top off with fresh (RO) water, not salt water.',
    },
    param_ca: {
      title: 'Calcium (Ca)',
      body: 'The building block of coral skeletons and coralline algae. Constantly consumed in reef tanks and replenished with additives. Balanced together with alkalinity (KH) and magnesium.',
    },
    param_mg: {
      title: 'Magnesium (Mg)',
      body: 'Keeps calcium and alkalinity in balance and prevents them from precipitating. If calcium or KH are hard to raise, check magnesium first.',
    },
  },
};
