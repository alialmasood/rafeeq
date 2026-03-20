/**
 * تكوين الشاشة الافتتاحية وصفحة تسجيل الدخول
 * جميع القيم قابلة للتعديل من هنا
 */

export const SPLASH_CONFIG = {
  /** حجم الشعار في الشاشة الافتتاحية (بكسل) */
  logoSize: 260,
  /** مدة ظهور الشعار (Fade In + Scale) بالمللي ثانية */
  logoAppearDuration: 900,
  /** تأخير بعد استقرار الشعار قبل ظهور العبارة */
  delayAfterLogo: 300,
  /** مدة ظهور العبارة التعريفية */
  taglineAppearDuration: 1200,
  /** مدة ثبات العبارة قبل الاختفاء */
  taglineStayDuration: 1200,
  /** مدة اختفاء العبارة */
  taglineDisappearDuration: 750,
  /** مدة ظهور شريط التحميل */
  loadingBarAppearDuration: 500,
  /** مدة تقدم شريط التحميل من 0 إلى 100% */
  loadingProgressDuration: 2500,
  /** مدة الاختفاء قبل الانتقال لصفحة الدخول */
  exitTransitionDuration: 600,
} as const;

/** العبارة التعريفية أسفل الشعار */
export const SPLASH_TAGLINE = "تطبيقك الرفيق الأمثل";

/** نص شريط التحميل */
export const SPLASH_LOADING_LABEL = "جاري التحميل...";

/** مسار الشعار في المشروع */
export const LOGO_PATH = "/rafeeq-logo.png";

/** ألوان هوية رفيق — مستوحاة من الشعار (أزرق داكن، سماوي، برتقالي) */
export const RAFEEQ_COLORS = {
  /** أزرق داكن — لون نص «رفيق» في الشعار */
  navy: "#1E5C8D",
  /** سماوي — من الأيقونة */
  cyan: "#29B6F6",
  /** سماوي فاتح */
  cyanLight: "#4FC3F7",
  /** تيل / أزرق مخضر من الأيقونة */
  teal: "#00BCD4",
  /** خلفيات فاتحة */
  skyLight: "#E3F2FD",
  /** برتقالي — لون النقاط والأيقونة في الشعار */
  orange: "#FF9800",
  /** برتقالي فاتح */
  orangeLight: "#FFB74D",
  /** برتقالي أغمق للظل أو التمييز */
  orangeDark: "#F4511E",
  /** خلفية الشاشة الافتتاحية */
  splashBg: "#F0F8FC",
  /** لون النص التعريفي والعناوين */
  taglineText: "#1E5C8D",
  /** لون النص الثانوي */
  loadingText: "#5C8DB8",
} as const;

/** تفعيل/تعطيل خيار تسجيل الدخول بالبصمة من الواجهة */
export const BIOMETRIC_LOGIN_ENABLED = true;
