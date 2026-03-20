# تخصيص الشاشة الافتتاحية وتسجيل الدخول

## تعديل مدة الأنيميشن

افتح **`lib/splash-config.ts`** وعدّل قيم `SPLASH_CONFIG`:

| القيمة | الوصف | الافتراضي |
|--------|--------|-----------|
| `logoSize` | حجم الشعار في الـ Splash (بكسل) | 260 |
| `logoAppearDuration` | مدة ظهور الشعار (ms) | 900 |
| `delayAfterLogo` | تأخير قبل العبارة (ms) | 300 |
| `taglineAppearDuration` | مدة ظهور العبارة (ms) | 1200 |
| `taglineStayDuration` | مدة ثبات العبارة (ms) | 1200 |
| `taglineDisappearDuration` | مدة اختفاء العبارة (ms) | 750 |
| `loadingBarAppearDuration` | مدة ظهور شريط التحميل (ms) | 500 |
| `loadingProgressDuration` | مدة التحميل 0→100% (ms) | 2500 |
| `exitTransitionDuration` | مدة الخروج قبل الانتقال (ms) | 600 |

---

## تغيير النص الترحيبي

- **العبارة تحت الشعار (Splash):** في `lib/splash-config.ts` عدّل `SPLASH_TAGLINE` (مثلاً: `"تطبيقك الرفيق الأمثل"`).
- **نص التحميل:** عدّل `SPLASH_LOADING_LABEL` (مثلاً: `"جاري التحميل..."`).
- **عنوان صفحة الدخول:** في `components/login/LoginScreen.tsx` غيّر النصين: "مرحبًا بعودتك" و "سجّل الدخول إلى رفيق".

---

## ألوان الهوية البصرية (من الشعار)

في **`lib/splash-config.ts`** عدّل `RAFEEQ_COLORS` لتطابق الشعار:

- `navy` — أزرق داكن (نص «رفيق»)
- `cyan` / `cyanLight` / `teal` — سماوي وتيل (الأيقونة)
- `orange` / `orangeLight` — برتقالي (النقاط والأيقونة)
- `skyLight` — خلفيات فاتحة

شريط التحميل يستخدم تدرجاً من `cyan` → `teal` → `orange` في **`components/splash/LoadingSection.tsx`**.

---

## الانتقال إلى تسجيل الدخول

- **المسار المستهدف:** بعد انتهاء الـ Splash يتم الانتقال إلى **`/login`** عبر `router.replace("/login")` في **`components/splash/SplashScreen.tsx`**.
- لتغيير الصفحة المستهدفة: في `SplashScreen.tsx` استبدل `"/login"` في استدعاء `goToLogin` (و inside `router.replace`) بالمسار المطلوب.

---

## تفعيل/تعطيل خيار البصمة

- في **`lib/splash-config.ts`** غيّر `BIOMETRIC_LOGIN_ENABLED`:
  - `true` — يظهر زر "الدخول بالبصمة" عندما المتصفح يدعم WebAuthn.
  - `false` — لا يظهر الزر حتى مع دعم المتصفح.
- الزر يظهر فقط عندما **كل من** `BIOMETRIC_LOGIN_ENABLED` و دعم المتصفح للبصمة/WebAuthn متوفران (انظر `components/login/BiometricLoginButton.tsx`).

---

## الشعار

- الملف الافتراضي: **`public/rafeeq-logo.png`**.
- مسار الشعار معرّف في `lib/splash-config.ts` كـ `LOGO_PATH`. تغييره يغيّر الشعار في الشاشة الافتتاحية وصفحة الدخول.
