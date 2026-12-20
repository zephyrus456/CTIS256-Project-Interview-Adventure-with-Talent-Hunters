# YAMS: Interview Adventure with Talent Hunters

A multi-user web application for the Career Center's YAMS program. Students apply, companies set their interview requirements, and administrators run, review and finalize an automatic matching.

**Stack:** Node.js, Express, MySQL (in Docker), EJS server-rendered views, plain HTML/CSS/JavaScript with the DOM API, and Bootstrap for styling. No React, Vue or Angular.

---

## 1. Running the project

Requirements: Node.js 18 or newer, and Docker (with Docker Compose).

```bash
# 1. Start MySQL (the schema in sql/schema.sql is created automatically on the first start)
docker compose up -d

# 2. Install dependencies
npm install

# 3. Load the demo data (this deletes existing data). Wait about 20 seconds after step 1 so MySQL is ready.
npm run seed

# 4. Start the app
npm start
```

Open http://localhost:3000

### Demo accounts (password for all: `password123`)

| Role | Email |
|---|---|
| Administrator | admin@bilkent.edu.tr |
| Student | ali.yildiz@ug.bilkent.edu.tr (and 22 others, see `scripts/seed.js`) |
| Company representative | jobs@codewave.example.com (and 7 others, see `scripts/seed.js`) |

The demo data has 8 departments, 9 sectors, 8 companies with preferences, and 23 students. 21 students have a PDF CV, 2 have not uploaded one yet, and 4 have not been evaluated yet. The application deadline is two weeks after seeding, and matching has not been run.

**Suggested demo flow:** log in as the admin, open *Matching*, click *Run matching algorithm*, remove or add a match, then *Finalize*. Then log in as a student to see the result, and as a company to see its assigned students and download their CVs.

### Configuration (optional environment variables)

`PORT` (3000), `DB_HOST` (localhost), `DB_PORT` (3306), `DB_USER` (yams), `DB_PASSWORD` (yams123), `DB_NAME` (yams), `SESSION_SECRET`.

To reset the database completely: `docker compose down -v && docker compose up -d`, then `npm run seed`.

---

## 2. Project structure (MVC)

```
docker-compose.yml        MySQL container
sql/schema.sql            Database tables
scripts/seed.js           Demo data
src/
  app.js                  Express setup and route mounting
  config/                 DB connection pool, constants (languages, limits)
  middleware/             auth.js (role checks), locals.js (user and flash message for views)
  models/                 Model: all SQL queries, one file per table or topic
  controllers/            Controller: reads the request, validates, calls models, picks a view
  routes/                 URL → controller mapping, one file per user type
  services/
    matchingService.js    The matching algorithm
  utils/
    validation.js         Server-side form validation
    helpers.js            Flash messages, checkbox parsing
views/                    View: EJS templates (admin/, student/, company/, auth/, partials/)
public/                   CSS and the small client-side script (main.js)
uploads/cvs/              Uploaded PDF CVs
```

**Request flow:** route → middleware (role check) → controller → model (SQL) → controller renders an EJS view.

---

## 3. Database design

| Table | Purpose |
|---|---|
| `admins` | Career Center accounts (created by the seed script) |
| `departments`, `sectors` | Lists managed by the admin |
| `students` | Account, profile (CGPA, interview language, phone), CV file name, evaluation score |
| `student_sectors` | A student's preferred sectors (at most 5) |
| `companies` | Company account (representative name, email, password) and profile, quota, minimum CGPA |
| `company_departments`, `company_sectors` | A company's preferred departments and sectors |
| `matches` | Student–company matches (`is_manual` = added by the admin) |
| `settings` | `application_deadline` and `matching_finalized` |

---

## 4. The matching algorithm

YAMS uses its own rule-based algorithm in `src/services/matchingService.js`, not an AI service. This keeps the results explainable and reproducible, and it needs no API key. Each company is handled separately.

1. **Filter.** A student is eligible for a company only if all of these are true:
   - they submitted an application, meaning they uploaded a CV
   - at least one of their preferred sectors is one of the company's preferred sectors *(spec rule)*
   - their interview language is the company's interview language (a company with no language set accepts any)
   - their CGPA is at least the company's minimum CGPA, if the company set one
2. **Rank** the eligible students:
   1. students from one of the company's preferred departments first *(spec: "preferred departments should have higher priority")*
   2. then by evaluation score, highest first *(spec: "ranked according to their evaluation scores")*. A student who has not been evaluated counts as 0.
   3. then by CGPA as a tie-breaker
3. **Select** the top *quota* students, so the quota is never exceeded *(spec rule)*.

The result is saved as *suggested* matches. Before finalizing, the admin can remove matches and add matches by hand. A manual match must still follow the same rules: the quota, the sector match, the language, the minimum CGPA, and an uploaded CV. Running the algorithm again replaces every suggestion. **Finalize** locks the matches, and only then can students see their companies and companies see their students and download their CVs.

---

## 5. Decisions on points the specification leaves open

| Question | Decision |
|---|---|
| Which student emails are accepted? | Only `@bilkent.edu.tr` and its subdomains (for example `@ug.bilkent.edu.tr`). |
| Student "id" | The Bilkent student number: 5–12 digits, unique. |
| Who sets the application deadline? | The admin, on the dashboard. There is one global deadline. With no deadline set, uploads stay open. After the deadline, students can no longer upload or replace their CV. |
| What is an "application"? | The student's profile plus an uploaded CV. Uploading the CV submits the application, and only students with a CV take part in matching. |
| One company or many per student? | A student can be matched with several companies, because each company runs its own interviews and the spec says "the companies they have been matched with". |
| Interview language | One language per student and per company (English or Turkish). It is a hard filter. |
| Minimum CGPA | Optional. When set, it is a hard filter. |
| Company vs. representative | Each company has one representative account. Registering as a representative creates the company. When the admin adds a company, they also set the representative's login email and password. |
| Admin accounts | No self-registration. The admin is created by the seed script. |
| Can matching be reopened after finalizing? | No. To start over in a demo, run `npm run seed`. |
| Server-side templates | EJS renders the views on the server. It is a template engine, not a frontend framework. |
| Bootstrap | Its CSS and its JavaScript (for the toasts, the navbar and the alerts) are served from `node_modules`, so the app works without internet. The spec allows CSS frameworks, toasts and modals. |
| Docker | MySQL runs in Docker. The Node app runs with `npm start`. |

---

## 6. Requirement checklist

| # | Requirement | Where |
|---|---|---|
| Admin 5 pts | Log in with email and password | `/login`, `authController.login` |
| Admin 5 pts | Departments: add, edit, update, delete, list | `/admin/departments`, `lookupController` |
| Admin 5 pts | Sectors: add, edit, update, delete, list | `/admin/sectors`, `lookupController` |
| Admin 10 pts | Companies: add, edit, update, delete, list (plus a details page) | `/admin/companies` |
| Admin 10 pts | Review an application and give an evaluation score | `/admin/students/:id` (profile, CV download, score 0–100) |
| Admin 5 pts | Run the algorithm, edit matches by hand, finalize | `/admin/matching`, `matchingService` |
| Admin 5 pts | Reports: totals, matched students, remaining quotas, department and sector statistics | `/admin/reports` (printable) |
| Student 5 pts | Register with id, name, surname, Bilkent email, department and password (stored securely) | `/register/student` |
| Student 10 pts | Profile: CGPA, preferred sectors (at most 5), interview language | `/student/profile` |
| Student 10 pts | Upload a CV, PDF only, replaceable until the deadline | `/student` dashboard |
| Student 10 pts | See matched companies after finalization | `/student/results` |
| Company 5 pts | Register with company name, representative name, email and password (stored securely) | `/register/company` |
| Company 10 pts | Profile: company information, interview language, description | `/company/profile` |
| Company 10 pts | Interview preferences: quota, preferred departments and sectors, optional minimum CGPA | `/company/preferences` |
| Company 10 pts | See matched students and download their CVs | `/company/students` |
| 10 pts | Matching rules: sector match, quota, score ranking, department priority, manual edits | `matchingService.js`, `adminController.addMatch` |
| NFR 5 pts | Every form validated | HTML5 attributes and `main.js` in the browser, plus `utils/validation.js` on the server |
| NFR 5 pts | Sticky forms | On a validation error, forms re-render with the entered values (passwords excepted) |
| NFR 15 pts | Consistent, user-friendly UI | Bootstrap 5, one shared layout, toast messages, table search, confirm dialogs |
| NFR | Meaningful demo data | `npm run seed` |
| NFR 2 pts | Hashed passwords | bcrypt (`bcryptjs`, 10 rounds) |
| NFR 10 pts | MVC architecture | `models/`, `views/`, `controllers/` |
| NFR | MySQL with Docker | `docker-compose.yml` |

### Security notes
- Passwords are hashed with bcrypt and never stored in plain text.
- Every query uses `?` placeholders, which prevents SQL injection.
- EJS `<%= %>` escapes output, which prevents XSS.
- Each area is limited by a role check (`requireRole`).
- CVs are checked by extension, by MIME type and by their `%PDF` file header, with a 5 MB limit. Each CV can be downloaded only by its owner, by the admin, or by a company it is matched with after finalization.
