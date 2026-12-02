# هيكلية المشروع (Architecture)

قسم المبيعات **وحدة (module)** من منصة نواة. الهيكلية مبنية بحيث تنضاف وحدات جديدة
(الموارد البشرية، المالية، العمليات) بنفس الشكل، من غير ما نلمس الكود الموجود.

```
src/
├── app/                         ← المسارات (Routes) فقط — ملفات رفيعة بدون منطق
│   ├── layout.tsx               ← <html lang/dir> حسب اللغة، الخط، الـ Providers
│   ├── not-found.tsx
│   └── sales/
│       ├── layout.tsx           ← إطار الوحدة + عدّادات القائمة (اعتمادات، متابعات متأخرة)
│       ├── loading.tsx / error.tsx
│       ├── dashboard/ forecast/ leads/ pipeline/ follow-ups/
│       ├── quotations/ quotations/new/ quotations/[id]/
│       ├── customers/ settings/
│       └── approvals/ audit/         ← الإدخال الذكي صار موديل داخل صفحة العملاء المحتملين
│
├── shared/                      ← مشترك بين كل وحدات المنصة (النواة)
│   ├── ui/                      ← نظام التصميم المعتمد (Button, Card, DataTable + Pagination لكل 10، Modal, Drawer, Toast, StatCard…)
│   ├── layout/                  ← AppShell, Sidebar, Topbar (لغة + اختيار شركة)
│   ├── i18n/                    ← عربي/إنجليزي: config, format, messages, server, client, actions
│   ├── tenant/                  ← الشركات، الميزات المفعّلة لكل شركة، المستخدم الحالي
│   ├── motion/                  ← FadeIn, Stagger — أنيميشن موحّد
│   ├── providers/               ← I18n + Motion + Toast
│   └── lib/                     ← cn(), getInitials()
│
└── modules/sales/
    ├── pages/                   ← صفحة كاملة لكل ملف (Server Components)
    ├── components/<page>/       ← مكوّنات كل صفحة (dashboard, leads, pipeline, quotations,
    │                              follow-ups, forecast, intake, approvals, audit, shared, layout)
    ├── actions/                 ← Server Actions: كل عملية كتابة (تحقق → تعديل → سجل تدقيق → تحديث)
    ├── services/                ← القراءة فقط. هون بنربط مع FastAPI لاحقاً
    ├── lib/                     ← منطق صافي قابل للاختبار:
    │   ├── quotation-math.ts    ← حسابات العروض والضريبة (بالكود، مش بالنموذج)
    │   ├── policies.ts          ← متى يحتاج الإجراء اعتماد بشري
    │   ├── qualification.ts     ← تقييم العميل المحتمل مع الأسباب
    │   ├── intake.ts            ← محاكاة وكيل الإدخال (استخراج البيانات من الرسائل)
    │   ├── forecast.ts          ← التنبؤ + اختيار النموذج بـ MAPE (simple-statistics)
    │   ├── pipeline.ts          ← احتمال المرحلة، الفرص المتأخرة، الرابحة/الخاسرة هذا الشهر
    │   ├── quotation-suggest.ts ← محاكاة وكيل عروض الأسعار + التحقق من قائمة الأسعار (القاعدة 3)
    │   ├── followup-draft.ts    ← محاكاة مسودة رسالة المتابعة بلغة العميل
    │   └── describe.ts          ← تحويل أكواد الأسباب لجمل مترجمة
    ├── i18n/                    ← نصوص الوحدة: ar.ts (المرجع) + en.ts (لازم نفس الشكل)
    ├── config/                  ← routes, navigation, status (ألوان الحالات)
    ├── data/                    ← قاعدة بيانات وهمية بالذاكرة لكل شركة + seed (بيانات مصطنعة)
    └── types/                   ← أنواع TypeScript = العقد مع الـ Backend
```

## ليش مش `src/pages`؟
مجلد اسمه `pages` بجذر المشروع (`pages/` أو `src/pages/`) بشغّل الـ **Pages Router** القديم
وبتعارض مع `app/`. عشان هيك الصفحات في `src/modules/<module>/pages/`.

## تدفق البيانات
```
Server Component (pages/)  ──►  services/  ──►  data/db.ts   (لاحقاً: FastAPI)
        │ props
        ▼
Client Component (components/)  ──►  actions/  ──►  data/db.ts + سجل التدقيق ──► refresh()
```
- **القراءة** دائماً من `services` داخل Server Components.
- **الكتابة** دائماً عبر `actions` (Server Actions). كل action بيرجع `{ ok, data } | { ok: false, error }`
  و `useActionRunner()` بيعرض رسالة مترجمة للمستخدم.
- **الربط مع الخادم:** غيّر جسم الدوال في `services/` و `actions/` لتنادي FastAPI. الأنواع في `types/` هي العقد.

## الذكاء الاصطناعي (حسب المقترح)
| المستوى | المعنى | أمثلة بالمبيعات |
| --- | --- | --- |
| يتّبع القواعد `rules` | عمل ثابت بدون نموذج | جدولة متابعة بعد 3 أيام من إرسال العرض، التنبؤ الشهري |
| يقرّر وحده `auto` | منخفض المخاطر | استخراج بيانات عميل من رسالة، تقييم العميل |
| يسأل أولاً `ask` | مال/عقود/رسائل خارجية | إرسال عرض بخصم > 10% أو قيمة > 10,000، رسائل للعملاء |

- كل قرار ينسجّل في سجل التدقيق مع المنفّذ والمعتمِد والكلفة.
- الحدود في `lib/policies.ts`، ومستوى كل وكيل بيتغيّر من صفحة «الوكلاء وسجل التدقيق».
- `lib/intake.ts` **محاكاة**: على الخادم بيصير نداء لـ Claude مع JSON schema، بنفس شكل `IntakeResult`.

## اللغات والاتجاه
- اللغة محفوظة بكوكي `nawah-locale`، والـ `<html dir>` بيتغيّر تلقائياً.
- **Server:** `getSalesI18n()` — **Client:** `useSalesI18n()` → `{ t, fmt, locale, dir }`.
- لا تكتب نص ثابت بالمكوّنات — أضفه في `i18n/ar.ts` ثم `en.ts` (TypeScript بيجبرك تضيفه بالثنتين).
- استخدم الخصائص المنطقية: `ms-/me-/ps-/pe-/start-/end-` بدل `ml/mr/left/right`،
  والأسهم بـ `ltr:rotate-180`. الأرقام والمبالغ داخل `<bdi>`.
- الأوقات النسبية بـ `<RelativeTime iso=…/>` (بتتجنب أخطاء الـ hydration).

## الشركات (Multi-tenant)
- الشركة الحالية بكوكي `nawah-company` وتتغيّر من الشريط العلوي.
- كل شركة لها بياناتها (`data/db.ts`) وميزاتها (`shared/tenant/config.ts`).
- القائمة بتخفي الصفحات غير المفعّلة، و `<FeatureGate>` بيحمي الصفحة نفسها.

## قواعد بسيطة
1. **`app/` رفيع:** ملف المسار بستورد الصفحة من `modules/*/pages` وبحط الـ metadata.
2. **الاستيراد من الـ index:** `import { Button } from "@/shared/ui"`.
3. **الوحدات ما بتستورد من بعض.** المشترك بنقله لـ `shared/`.
4. **الأيقونات كعناصر** بين السيرفر والعميل: `icon={<Users />}` مش `icon={Users}`.
5. **الألوان بالـ tone:** `tone="success"` بدل ألوان مباشرة.
6. **الحسابات بالكود** (`lib/`) وبتنعاد على الخادم عند الحفظ — ما بنثق بأرقام العميل.

## إضافة صفحة جديدة للمبيعات
1. نصوصها في `i18n/ar.ts` و `i18n/en.ts`.
2. مكوّناتها في `components/<page>/` + `index.ts`.
3. `pages/<Name>Page.tsx` وصدّرها من `pages/index.ts`.
4. `app/sales/<page>/page.tsx` — metadata + `export default <Name>Page`.
5. الرابط في `config/routes.ts` و `config/navigation.ts` (مع `feature` إذا بدها تفعيل).

## الاختبارات
```bash
npm run lint        # ESLint
npm run typecheck   # TypeScript
npm run build       # بناء الإنتاج
npm run test:e2e    # Playwright باللغتين (بستخدم Chrome المثبّت؛ بشغّل dev server إذا مش شغّال)
```

## المكتبات
| المكتبة | الاستخدام |
| --- | --- |
| `lucide-react` | الأيقونات |
| `motion` | الأنيميشن (`motion/react`) |
| `recharts` | الرسوم البيانية |
| `simple-statistics` | الإحصاء والتنبؤ (انحدار، انحراف معياري) |
| `clsx` + `tailwind-merge` | دمج الـ classes عبر `cn()` |
| `@playwright/test` | اختبارات المتصفح |
