# START_HERE.md — READ THIS FIRST (before every task)

Owner: Ashu (Ashutosh Tripathi), Surat. Language of owner: Hinglish. Reply to him in short Hinglish; code, commits and docs in English.
Place this file in the root of BOTH repos: `Dhanlaxmi/` and `Dhanlaxmi-Admin/`. Keep both copies identical.

---

## 1. What we are building (the idea)

**Dhanlaxmi** = a loan-tracking and capital-ledger app for private Indian money lenders (shroffs). The lender gives loans to many customers, collects interest and principal in parts, charges late penalties, and wants to know at any moment: who owes how much, how much interest is pending, how much money is in hand, what to collect today.

Two products, ONE Supabase project:

| Product | Folder | URL | Who uses it |
|---|---|---|---|
| Lender app | `~/Desktop/Dhanlaxmi` | https://dhalaxmi.vercel.app | A lender (tenant) and staff; customers via a read-only portal |
| Super Admin platform | `~/Desktop/Dhanlaxmi-Admin` (separate git repo + separate Vercel project) | its own URL | Ashu only (platform owner) |

Business goal: every lender is a tenant with a private workspace. Ashu manages tenants, plans, subscription payments and sees income per tenant per month. Super Admin sees only counts and totals, never tenants' customer data.

## 2. Non-negotiable rules

1. **Money = integer paise.** No floating point. Display in Indian grouping (Rs 1,00,000), dates DD/MM/YYYY.
2. **Principal, interest, penalty are separate buckets.** Never mix them.
3. **Ledger is immutable.** No silent edit or delete of a payment. Correct with reversal + new entry, with a mandatory reason and an audit log row.
4. **Never change an existing formula** unless a test proves it is wrong. Then fix, add a regression test, and write it in `FORMULAS.md` and `CHANGELOG.md`.
5. **Single source of truth:** every screen reads the same selectors. Home = Kisko Kitna Diya = Mera Paisa = ledger = calendar = statements, to the paisa. The "Reconciled" badge must be computed live, never hard-coded.
6. **Status is derived, never click-set.** A calendar date turns Paid only after a validated, saved transaction. Colors: Paid = green + tick, Unpaid = red + cross, Partial = yellow + half circle, Future = light grey, Waived = neutral, Today = ring.
7. **Privacy:** Super Admin never reads tenant customer names, phones, addresses, IDs, loan details or documents (aggregates only; optional 24-hour tenant-approved support access, audit-logged). Aadhaar/PAN are encrypted or not stored.
8. **Secrets:** never print, paste, log or commit keys. `.env*` is git-ignored. `SUPABASE_SERVICE_ROLE_KEY` exists only in server code. In reports show variable NAMES only. Never ask Ashu to paste secrets in chat.
9. **Never run SQL against the production Supabase yourself.** Write migration files (idempotent + rollback + before/after row counts), give Ashu the exact run order for the Supabase SQL Editor, and wait for his "done".
10. **Never touch production deployment** from a feature branch. Work on a branch, deploy a Preview, test, then ask before promoting.
11. **No demo, mock or fake data in real screens.** No hard-coded KPI numbers, no placeholder percentages (earlier builds had copied delta numbers like +18.6%). Demo data exists only behind the Demo flag and one-click "Start Fresh" wipes only demo.

## 3. The lender's own loan rules (from Ashu's notebook; rates are editable per loan)

All percentages are DEFAULTS/presets. Each loan stores its own rate, penalty rule, day-count and rounding. Editing a rate on a loan with payments needs a reason, an effective date and an audit entry; history is never rewritten.

| Preset | Rule | Check numbers (must be exact) |
|---|---|---|
| P1 Monthly interest + daily penalty | Interest = rate% of OUTSTANDING principal each month. Late: 1%/day on the overdue interest | Rs 1,00,000 @ 5%: interest Rs 5,000; paid 10 days late (due date counted) = Rs 500 penalty |
| P2 Monthly interest + monthly penalty | Same interest. For each overdue month: one-time 10% of outstanding principal (not compounding) | 1 missed month on Rs 1,00,000 = Rs 10,000 |
| P3 Daily interest | 1%/day on outstanding principal, collected about every 10 days, no penalty | 10/11/9/11/5 days on Rs 1,00,000 = 10,000 / 11,000 / 9,000 / 11,000 / 5,000 |
| P4 Fixed return | Principal + fixed extra on a fixed date | Rs 1,00,000 + Rs 10,000 = Rs 1,10,000 |
| P5 Fixed term + monthly kista | Total interest = principal x flat monthly rate x months; kista = total / months rounded UP to Rs 5; due same day each month; missed kista penalty = 10% of kista per overdue month, rounded half-up to whole rupee | Rs 1,00,000, 5%/month, 12 months: total 1,60,000 -> kista Rs 13,335; penalty Rs 1,334; payable Rs 14,669. 12 x 13,335 = 1,60,020 (Rs 20 rounding extra; setting: equal kista or adjust last kista) |

Other notebook facts: after Rs 50,000 principal is repaid on a Rs 1,00,000 loan, monthly interest drops from Rs 5,000 to Rs 2,500. Pawan Mishra's five example loans (all CLOSED) must exist as fixtures with the exact notebook dates; they must show as completed, not overdue, and not duplicated.
Schedule rule: number of rows = real number of kista (5 months = 5 rows; open-ended loans show a 3-row preview with a label). Dates strictly increasing, month-end clamped (31st -> 28/29), DD/MM/YYYY, never Rs 0 placeholder rows.

## 4. Tech and structure

- Next.js (App Router) + React + Tailwind + shadcn/ui, Supabase (Auth, Postgres + RLS, Storage), Vercel. Target stack: Next.js 16, React 19, Tailwind v4, Node 24 LTS. Print real versions from `package.json` before claiming anything.
- Lender app screens: Home, Kisko Kitna Diya (customers + loans), Payment Calendar, Mera Paisa (cash/bank/UPI ledger, net worth), Meri Kamai (monthly income), Sajhedar (partners capital + monthly payouts), Reminders, Reports, Settings (import, audit log, backups, build stamp). Customer portal at /portal.
- Database: all migrations live ONLY in `Dhanlaxmi/supabase/migrations`. Admin repo generates types from it and never edits migrations. Both repos keep `docs/CONTRACT.md` in sync.
- Region: Supabase Mumbai (ap-south-1), currently Free plan: no automatic backups. Recommend Pro before real customer data. Until then: numbered backups downloaded daily.
- Design language: calm fintech, emerald accent (#0F6B4B family), tabular numbers, 44px touch targets, AA contrast, light + dark. No fake layered cards, glow blobs, decorative gradients.

## 5. How to work (senior engineer mode, save credits and usage limits)

**Before writing anything**
1. Read this file, then `PROJECT_STATUS.md` and the last 20 lines of `WORK_LOG.md`.
2. Search the codebase for an existing file/component/function first (`grep`/glob). **Never create a second copy** of something that exists. Reuse and extend.
3. Make a short plan (max 10 lines): files to touch, tests to add, risks. Then execute. Do not re-plan every turn.

**While working**
4. **Edit, do not regenerate.** Change only the lines needed; never rewrite whole files or whole reports to change a few lines. Small diffs, one concern per commit.
5. **Do each task once.** If something fails, find the root cause; do not retry blindly and do not make a "v2" copy of the file. No duplicate files named `*_new`, `*_final`, `*_copy`, `*2`.
6. Run the **smallest check that proves the change**: the related test file or one Playwright spec first; full suite (tsc + lint + unit + E2E + build) only at the end of a step, not after every edit.
7. Batch shell commands; do not paste huge outputs into chat (show the last 30 lines and the summary).
8. Do not re-audit or re-screenshot everything each round. Re-test only what changed, plus the regression set (notebook fixtures P1-P5, reconciliation).
9. Commit at every green checkpoint with a clear message. Keep `WORK_LOG.md` to one line per step (date, what, commit).
10. If a step would take many credits (full redesign, large refactor), split it into parts and stop for Ashu's OK after each part.
11. If blocked (missing key, missing access, needs Ashu's action), STOP, say exactly what you need, and do not fake it or work around it.
12. If a request conflicts with these rules or is ambiguous in a way that changes data or money logic, ask ONE short question; otherwise decide sensibly and list the decision.

**Quality bar (definition of done)**
- Real data path end to end (UI -> API -> database), no mocks.
- Tests that call the real app code (no tautologies like `100000 + 10000 === 110000`). Full notebook flows P1-P5 asserted to the paisa, ending in a closed loan.
- Every button works (valid and invalid inputs), loading/empty/error states exist, double-submit protected, zod validation on every form.
- Two-tenant isolation tested for every table and route.
- No console errors; Lighthouse mobile >= 90 only if actually measured.
- Verified on the real Preview/live URL at 390px and 1440px, light and dark, with screenshots.

## 6. Honesty rules for reports

- Paste the REAL test runner output; the number in the report must equal the runner's number.
- Build stamp (`/api/version`, Settings footer, sidebar footer, service-worker cache key) must show the SAME commit hash, injected at build time. Report the live hash.
- Use a status table: DONE / PARTIAL / NOT DONE / BLOCKED. Do not write "100%", "zero dead buttons", "production ready", "Grade A" unless a full audit proves it.
- List known limitations and what was not verified. Keep the report short (target under 120 lines); put long output in a file and link it.

## 7. Known issues to fix (open list; update `KNOWN_ISSUES.md`)

1. Build commit hash differs across reports/endpoints (single source of truth needed).
2. Demo data: negative cash (-Rs 14,64,000), "16 active accounts" vs "11 loans", Pawan Mishra loans shown overdue and duplicated instead of closed, kista penalty for the EMI loan computed 1%/day instead of the P5 rule.
3. Home: "82% efficiency" contradicts the funnel (81,000 of 5,93,500 collected = 13.6%); trend deltas look like placeholders; "Net Kamai" includes principal (profit must be interest + penalty received minus partner returns); kista strip mixes all loans.
4. Several tests are tautological or mis-called (SCH13/SCH14 assert arguments, N3/N4, PRT1/PRT2); notebook flows N1-N5 not asserted end to end.
5. Customer portal and Pending confirmations need real server-side auth (random PIN, forced change, server lockout). Hide them behind "Needs cloud setup" until Supabase is live.
6. Supabase: env vars set? migrations run by Ashu in SQL Editor? RLS enabled on all tables? Cross-user tests missing.
7. Stack upgrade pending (Next.js 14.2 -> 16, Tailwind 3 -> 4, shadcn/ui, Node 24 LTS).
8. Only manual numbered backups exist; automatic cloud backups pending.

## 8. Roadmap and order of work (do not skip ahead)

1. Finish current phase (v14 gaps, v15: tests, login, Supabase live, backups).
2. Stack upgrade as its own step (tests green before and after).
3. Multi-tenant SaaS + Super Admin (separate folder `Dhanlaxmi-Admin`): tenants, roles, RLS, plans, manual subscription payments, income per tenant per month, tenant backups, security hardening.
4. UI redesign, visual only (3 hero screens first, wait for approval, then the rest). No logic change; before/after numbers must match to the paisa.
5. Later: Razorpay, WhatsApp Business API, biometric unlock.

## 9. Super Admin quick spec (summary; full spec is pasted in the task prompt)

Tables: tenants, tenant_members (owner/staff/viewer), platform_admins (added by Ashu via SQL only), plans, subscriptions, subscription_payments (immutable, reversal entries), platform_audit_log. Dashboard: tenants (total/active/trial/suspended), MRR (monthly-equivalent of active paid subscriptions; yearly / 12), collected this month, pending dues, churn, income per tenant per month (reconciles to recorded payments to the paisa), usage vs limits, backups list (number, time, size only). Actions: change plan, extend trial, suspend/reactivate, record payment, reset owner password, soft-delete with 30-day recovery. MFA required for Super Admin. Suspended tenant = read-only + export; data never auto-deleted.

## 10. Hard "do not" list

- Do not rebuild from scratch. Do not delete features, routes or data.
- Do not create the same file/feature more than once; search first.
- Do not run production SQL, deploy to production or change env vars without Ashu's explicit OK.
- Do not print or commit secrets.
- Do not use mock data in real screens.
- Do not claim success without proof on a real URL.
- Do not change UI during logic rounds, and do not change logic during UI rounds.

Last updated: 2026-12-02. If this file conflicts with a task prompt, the stricter rule wins; if still unclear, ask Ashu once.
