# GotCar — Журнал деплою (DEPLOY.md)

Цей документ містить технічну інформацію про розгортання проєкту **GotCar**, назви змінних середовища, DNS-записи та інструкції щодо оновлення та відкату.

---

## 1. Створені ресурси та URL

* **Репозиторій GitHub:** `https://github.com/DimitriuDmytro/GotCar`
* **Vercel Deployment URL:** `https://website-delta-two-sas2ihx2y4.vercel.app`
* **Vercel Project Dashboard:** `https://vercel.com/got-car/website`
* **Основний домен:** `https://gotcar.com.ua`
* **Supabase Project Ref:** `mmboevumxindfxfemjxj`
* **Supabase Project URL:** `https://mmboevumxindfxfemjxj.supabase.co`
* **Регіони:**
  * Vercel Functions: `fra1` (Frankfurt)
  * Supabase Database: `eu-central-1` (Frankfurt)

---

## 2. Змінні середовища (Environment Variables)

> **Увага:** Конфіденційні значення ніколи не зберігаються у git. Тут вказано лише назви змінних.

| Назва змінної | Призначення | Де налаштовується |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Базовий публічний URL сайту (`https://gotcar.com.ua`) | Vercel (Production & Preview) |
| `NEXT_PUBLIC_SHOW_DEMO` | Прапорець показу тестових авто (`false` для prod) | Vercel (Production & Preview) |
| `NEXT_PUBLIC_SUPABASE_URL` | URL інстансу Supabase | Vercel |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Публічний anon ключ Supabase для браузера | Vercel |
| `SUPABASE_SERVICE_ROLE_KEY` | Секретний ключ для серверних операцій | Vercel (Server only) |
| `DATABASE_URL` | Рядок підключення до бази PostgreSQL (Pooler 6543) | Vercel & локально для Prisma |
| `DIRECT_URL` | Пряме підключення до PostgreSQL (порт 5432) для міграцій | Vercel & локально для Prisma |
| `CRON_SECRET` | Токен захисту регламентних завдань Vercel Cron | Vercel |
| `ANTHROPIC_API_KEY` | Ключ Claude для генерації описів автомобілів | Vercel |
| `JWT_SECRET` | Секрет для підпису сесій користувачів | Vercel |
| `NEXT_PUBLIC_API_URL` | Публічна адреса бекенд API | Vercel |

---

## 3. Налаштування DNS у HostIQ

Для домену `gotcar.com.ua`:

| Тип запису | Назва (Host) | Значення (Value / Target) | TTL |
|---|---|---|---|
| **A** | `@` | `76.76.21.21` | `3600` |
| **CNAME** | `www` | `cname.vercel-dns.com.` | `3600` |

*(Точні значення підтверджуються в Vercel Dashboard у Фазі 5).*

---

## 4. Регламентні завдання (Vercel Cron Jobs)

Налаштовано у файлі `vercel.json`:
1. `/api/cron/daily` — Щодня о `03:00 UTC` (автознижка цін та підготовка щоденного дайджесту).
2. `/api/cron/cleanup` — Щодня о `04:00 UTC` (очищення старих незавершених чернеток).
Всі виклики захищені перевіркою заголовка `Authorization: Bearer <CRON_SECRET>`.

---

## 5. Як передеплоїти (Push to Production)

Проєкт підключено через GitHub:
1. Будь-який коміт або злиття (merge) у гілку `main` автоматично викликає збірку та оновлення продакшн-сайту на Vercel.
2. Ручний деплой через термінал:
   ```bash
   vercel --prod
   ```

---

## 6. Як відкотити версію (Rollback)

У разі виникнення проблем на продакшні:
1. Зайти у [Vercel Dashboard](https://vercel.com/dashboard) → вибрати проєкт GotCar → вкладка **Deployments**.
2. Знайти попередній успішний деплой.
3. Натиснути кнопку з трьома крапками `...` праворуч від деплою → вибрати **Instant Rollback**.
4. Протягом кількох секунд сайт миттєво повернеться до стабільної версії без простою.
