// Interface text, Arabic and English. {name} placeholders are filled by t().
export const I18N = {
  ar: {
    pageTitle: "هل تصمد كلمة مرورك؟",
    title: "هل تصمد كلمة مرورك؟",
    sub: "نهاجمها بـ {n} كلمة مرور مسرّبة من GitHub. لا تغادر جهازك أبداً.",
    placeholder: "اكتب كلمة المرور",
    show: "إظهار",
    hide: "إخفاء",
    check: "هاجمها",
    checking: "جارٍ الهجوم…",
    empty: "اكتب كلمة مرور أولاً.",
    loading: "جارٍ تحميل القاموس…",
    listError: "تعذّر تحميل القاموس. أعد تحميل الصفحة.",

    statDict: "في القاموس",
    statBreach: "في التسريبات",
    statCrack: "وقت الكسر",
    no: "لا",
    times: "{n} مرة",
    offline: "تعذّر الاتصال",

    verdictBad: "انكسرت. لا تستخدمها.",
    verdictWeak: "ضعيفة. ستُكسر بسرعة.",
    verdictOk: "صمدت قليلاً. قوِّها.",
    verdictGood: "صمدت. كلمة مرور قوية.",

    bigLine: "السطر {n}",

    sentLabel: "ما خرج من جهازك",
    sentHint: "أول 5 أحرف فقط من بصمة SHA-1 (k-anonymity)",

    tInstant: "فوراً",
    tSeconds: "{n} ثانية",
    tMinutes: "{n} دقيقة",
    tHours: "{n} ساعة",
    tDays: "{n} يوم",
    tMonths: "{n} شهر",
    tYears: "{n} سنة",
    tCenturies: "قرون",

    footer: "مشروع مادة Data Privacy. المصادر:"
  },
  en: {
    pageTitle: "Will your password hold?",
    title: "Will your password hold?",
    sub: "We attack it with {n} leaked passwords from GitHub. It never leaves your device.",
    placeholder: "Type a password",
    show: "Show",
    hide: "Hide",
    check: "Attack it",
    checking: "Attacking…",
    empty: "Type a password first.",
    loading: "Loading the dictionary…",
    listError: "The dictionary didn't load. Reload the page.",

    statDict: "In the dictionary",
    statBreach: "In breaches",
    statCrack: "Time to crack",
    no: "No",
    times: "{n}×",
    offline: "Offline",

    verdictBad: "Broken. Don't use it.",
    verdictWeak: "Weak. It would fall fast.",
    verdictOk: "It held, barely. Make it stronger.",
    verdictGood: "It held. Strong password.",

    bigLine: "Line {n}",

    sentLabel: "What left your device",
    sentHint: "Only the first 5 characters of the SHA-1 hash (k-anonymity)",

    tInstant: "Instantly",
    tSeconds: "{n} sec",
    tMinutes: "{n} min",
    tHours: "{n} hours",
    tDays: "{n} days",
    tMonths: "{n} months",
    tYears: "{n} years",
    tCenturies: "Centuries",

    footer: "A Data Privacy course project. Sources:"
  }
};
