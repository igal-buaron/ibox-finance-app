// פרטי העסק שמוצגים באפליקציה ובהצעות המחיר.
// אותו קוד משרת כמה אתרים: כל אתר ב-Vercel בוחר פרופיל במשתנה הסביבה NEXT_PUBLIC_BUSINESS_PROFILE.
// בלי המשתנה - I-BOX, כך שהאתר הקיים לא משתנה.

export const PROFILES = {
  ibox: {
    name: "I-BOX EVENTS",
    appName: "I-BOX",
    ownerName: "יגאל בוארון",
    greetingName: "יגאל",
    email: "iboxattraction@gmail.com",
    phone: "052-8606446",
    companyIdLabel: "ח.פ",
    companyId: "325187193",
    tagline: "",
    logo: "",
    quoteBg: "/quote-bg.jpg",
    fileTag: "IBOX",
  },
  alis: {
    name: "אליס עיצובים",
    appName: "אליס עיצובים",
    ownerName: "אליס בוארון",
    greetingName: "אליס",
    email: "",
    phone: "054-4379717",
    companyIdLabel: "ע.פ",
    companyId: "040733479",
    tagline: "מעצבת לך את הרגע",
    logo: "/brand/alis-logo.jpg",
    quoteBg: "/brand/alis-bg.jpg",
    fileTag: "אליס עיצובים",
  },
};

const profile = PROFILES[process.env.NEXT_PUBLIC_BUSINESS_PROFILE] || PROFILES.ibox;

// "מ-I-BOX EVENTS" עם מקף לפני שם לועזי, "מאליס עיצובים" בלי
export const BUSINESS = {
  ...profile,
  fromName: /^[A-Za-z]/.test(profile.name) ? `מ-${profile.name}` : `מ${profile.name}`,
};
