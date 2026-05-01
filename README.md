# SAVOIA COACH 💪

**מערכת ניהול לאימון אישי בעברית** — Next.js 14 · Supabase · PWA · Tailwind RTL

> צבע מותג `#006af8` · רקע לבן · עברית מימין לשמאל · מובייל-first עם תפריט תחתון למתאמן

---

## ✨ מה כלול

### למאמן
- **דשבורד** — מטריקות חיות (מתאמנים פעילים, אימונים השבוע, צ׳קאינים, אחוז עמידה)
- **מתאמנים** — רשימה, פרופיל מלא לכל אחד, קישור הזמנה ייחודי
- **ספריית תרגילים** — CRUD מלא עם תמונה ממוזערת אוטומטית מ-YouTube
- **בונה תוכניות** — ימי אימון מרובים, סדר תרגילים, סטים/חזרות/משקל/מנוחה
- **תוכניות תזונה** — יעדי מאקרו, ארוחות עם פירוט קלורי
- **צ׳אט בזמן אמת** עם Supabase Realtime

### למתאמן
- **דשבורד** מובייל עם תפריט תחתון
- **רישום אימון** בזמן אמת — סימון "בוצע" לכל סט, תיעוד משקל וחזרות
- **צפייה בסרטוני YouTube** של כל תרגיל בלחיצה
- **צ׳קאין שבועי** — משקל, היקפים, מצב רוח, אנרגיה, **תמונות התקדמות** (חזית/צד/גב)
- **גרפי התקדמות** — משקל, אחוז שומן, היקפים, ימי אימון בשבוע, התקדמות בכוח
- **צ׳אט עם המאמן**

### תשתית
- **Auth** — login עם בורר תפקיד, signup דרך קוד הזמנה, איפוס סיסמה
- **RLS מלא** — כל מאמן רואה רק את שלו, כל מתאמן רק את שלו
- **PWA** — מתקין בטלפון בלי חנות, manifest בעברית RTL, service worker אוטומטי
- **Storage** — buckets ל-avatars, exercise-media (פומבי), checkin-photos (פרטי), chat-media

---

## 🚀 התחלה ב-3 דקות

### 1. Supabase
1. צור פרויקט חדש ב-[supabase.com](https://supabase.com)
2. SQL Editor → הרץ את `supabase/migrations/20260430000000_initial_schema.sql`
3. Authentication → Users → צור את המאמן הראשון
4. SQL: `update public.profiles set role = 'trainer' where id = '<USER_UUID>';`

### 2. הקוד
```bash
unzip savoia-coach.zip
cd savoia-coach
cp .env.example .env.local
# מלא NEXT_PUBLIC_SUPABASE_URL ו-NEXT_PUBLIC_SUPABASE_ANON_KEY
npm install
npm run dev
```

פתח http://localhost:3000 — תועבר ישירות ל-login.

### 3. הזמן מתאמנים
התחבר כמאמן → "מתאמנים" → "הזמן מתאמן" → העתק את הקישור או הקוד.
המתאמן ייצור חשבון דרך הקישור והוא יקושר אוטומטית אליך.

### 4. Deploy ל-Vercel
```bash
vercel
```
הוסף את משתני הסביבה בלוח של Vercel. ה-PWA פעיל אוטומטית ב-production.

---

## 📂 מבנה הפרויקט

```
savoia-coach/
├── src/
│   ├── app/
│   │   ├── auth/              # login, signup, forgot-password
│   │   ├── trainer/
│   │   │   ├── dashboard/     # מטריקות
│   │   │   ├── students/      # רשימה + פרופיל [id]
│   │   │   ├── exercises/     # ספריית תרגילים
│   │   │   ├── workouts/      # רשימה + new + [id]/edit
│   │   │   ├── nutrition/     # תוכניות תזונה
│   │   │   └── chat/          # צ׳אט
│   │   └── student/
│   │       ├── dashboard/     # הבית
│   │       ├── workout/       # אימון היום
│   │       ├── checkin/       # צ׳קאין שבועי
│   │       ├── progress/      # גרפים
│   │       └── chat/          # צ׳אט
│   ├── components/
│   │   ├── ui/                # Button, Card, Input, Modal, Logo
│   │   ├── layout/            # TrainerShell, StudentShell
│   │   └── shared/            # ChatClient
│   ├── lib/
│   │   ├── supabase/          # client / server / middleware
│   │   ├── types/database.ts
│   │   └── utils/             # cn, labels (עברית), youtube
│   └── middleware.ts          # ניתוב לפי תפקיד
├── public/
│   ├── manifest.json          # PWA בעברית RTL
│   └── icons/                 # אייקונים 192/512
├── supabase/migrations/       # סכמת SQL מלאה
├── tailwind.config.ts         # tailwindcss-rtl + brand colors
└── vercel.json
```

---

## 🛠 Stack

| תחום | טכנולוגיה |
|------|-----------|
| Framework | Next.js 14 App Router · TypeScript strict |
| Styling | Tailwind CSS · tailwindcss-rtl · Heebo font |
| Backend | Supabase (Postgres + Auth + Storage + Realtime) |
| Charts | Recharts |
| Icons | Lucide React |
| PWA | next-pwa |
| Hosting | Vercel |

---

## 🔐 אבטחה — RLS

כל הטבלאות מוגנות עם Row Level Security. דוגמאות לחוקים:

- מתאמן רואה **רק את התוכניות, האימונים והצ׳קאינים שלו עצמו**
- מאמן רואה **רק את המתאמנים שמקושרים אליו**
- ספריית תרגילים: מאמן רואה את שלו, המתאמנים שלו רואים את שלו
- צ׳אט: רק המשתתפים בשיחה
- תמונות צ׳קאין ב-Storage: רק המתאמן והמאמן שלו

הכל נאכף ב-DB, **גם אם הקליינט יישבר**.

---

## 🎯 הצעדים הבאים שכדאי לעשות

- [ ] להוסיף שמירת RPE ו-RIR לכל אימון
- [ ] התראות push (Web Push API) על הודעת צ׳אט חדשה
- [ ] export של תוכנית לאימון ל-PDF להדפסה
- [ ] תבניות תרגילים מוכנות לייבוא מהיר
- [ ] חישוב TDEE/קלוריות מתוך פרופיל המתאמן
- [ ] לוח שנה לתזמון אימונים

---

## 📜 License

MIT — שלך לעשות איתו מה שתרצה.
