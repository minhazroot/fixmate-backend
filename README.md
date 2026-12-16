# FixMate Backend V1

Assignment 9, Category 006. Express 5 + TypeScript + MongoDB Native Driver, organized into MVC-style routes/controllers/models plus service layer, validation and middleware. This is a separate server repository, intended for https://github.com/minhazroot/fixmate-backend.

## Run locally (Windows, Node 22+)

Extract the ZIP; open the fixmate-backend-v1 folder in VS Code. In CMD:
```cmd
npm ci
copy .env.example .env
```
PowerShell: `Copy-Item .env.example .env`.

Open .env locally and fill:
- MONGODB_URI: your own freshly rotated MongoDB Atlas connection string (do not commit).
- MONGODB_DB=fixmate
- BETTER_AUTH_URL=http://localhost:5000
- CLIENT_ORIGIN=http://localhost:3000
- BETTER_AUTH_SECRET and JWT_SECRET: two different 32+ character random secrets. Run twice and paste each output separately:
```sh
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
- IMGBB_API_KEY: your rotated ImgBB key, optional.
- STRIPE_SECRET_KEY: test key starting sk_test_, optional. Get from https://dashboard.stripe.com/test/apikeys.
- STRIPE_WEBHOOK_SECRET: Stripe endpoint signing secret, optional. For webhook use Stripe CLI or Workbench endpoint pointing to /api/payments/webhook.
- ADMIN_EMAIL and ADMIN_PASSWORD: only for admin seed. DEMO_PASSWORD for sample accounts. Use a fresh demo-only password.

Atlas: ensure database user has readWrite access to the fixmate database and your machine IP is allowed. Prefer a specific IP, not 0.0.0.0/0. No credential is shipped in this package. Stripe or ImgBB may be set later; their routes return 503 when unconfigured. Do not use live Stripe keys; this backend rejects them.

```sh
npm run dev
```
Open http://localhost:5000/api/health. Start fails closed if MongoDB is not reachable. Browser dev server for V2 stays on port 3000. V2 still uses demo state; plugging in the backend URL alone does not integrate it yet.

## Create accounts and sample records
Admin (dedicated unused email):
```sh
npm run seed:admin
```
Optional connected demo fixtures (only run on your project/test database):
```sh
npm run seed:demo
```
The demo seed creates customer@fixmate.demo, technician@fixmate.demo and nadia@fixmate.demo with DEMO_PASSWORD, twelve approved service listings, five jobs in different statuses, and no fabricated payment. Seed pictures refer to locally bundled V2 assets via CLIENT_ORIGIN. Rerunning does not reset existing passwords or jobs. Check actual seed results locally before submission. Seeded records are explicitly demonstration records.

## Architecture
Request -> route -> JWT/role middleware -> controller -> service -> native MongoDB collection.
- Business collections: users (BetterAuth modelName users), services, bookings, payments.
- BetterAuth session/account/verification auxiliary collections.
- BetterAuth signup only permits technician or customer; unsupported roles are normalized to customer. Admin is created by seed or authorized Admin API.
- BetterAuth cookie session -> GET /api/auth/token yields signed 15-minute HS256 API token. Protected requests verify JWT and check current MongoDB session and user role. Role changes don't rely on stale token claims.
- Unique partial active-booking index; atomically enforce status changes using status and ownership predicates. Unique payment indexes plus MongoDB transaction for payment finalization. Stripe Checkout uses test mode, booking-based idempotency and reconciliation guard. No live charges.

## API contract
Auth: POST /api/auth/sign-up/email with name,email,password,role; POST /api/auth/sign-in/email; GET /api/auth/get-session; GET /api/auth/token (credentials included); POST /api/auth/sign-out.
Use cookies for BetterAuth session requests; send Authorization: Bearer ACCESS_TOKEN for all protected business APIs. On 401 refresh JWT from cookie session once; if session unavailable return to Sign In. Keep JWT in memory rather than localStorage.
Public: GET /api/services?search=laptop&category=Laptop%20%26%20PC&serviceMode=Home%20Visit&sort=newest&page=1&limit=9 (omit empty enum filters). Returns {data,total,page,limit,totalPages}. GET /api/services/:id returns full record, technician summary, reviews and average rating.
Technician: POST /api/services, GET /api/services/my, PATCH /api/services/:id, PATCH /api/services/:id/availability, DELETE /api/services/:id. Service body: title,category,description,image (HTTPS URL),basePrice,estimatedDuration,serviceMode,serviceArea. Updates reset approval to pending.
Customer: POST /api/bookings {serviceId,customerPhone,address,preferredDate,problemDescription}; GET /api/bookings/my; PATCH /api/bookings/:id/cancel; PATCH /api/bookings/:id/review {rating,review}.
Technician: GET /api/bookings/technician; PATCH /api/bookings/:id/status {status,finalAmount (only at completion)}. Valid transitions requested -> accepted/rejected, accepted -> in-progress, in-progress -> completed. Cancel only requested, by customer owner.
Shared: GET /api/users/me; PATCH /api/users/profile {name,phone,area,bio,image}; GET /api/dashboard/stats; POST /api/uploads/image as multipart file field image (JPEG, PNG, WebP <=5MB).
Admin: GET /api/admin/users, PATCH /api/admin/users/:id/role {role}; GET /api/admin/services, PATCH /api/admin/services/:id/approval {approvalStatus}; GET /api/admin/bookings; GET /api/admin/payments.
Customer Stripe: POST /api/payments/create-checkout-session {bookingId}; GET /api/payments/verify?session_id=...; GET /api/payments/my. The verify and signed webhook call the same idempotent transaction logic. MongoDB replica set/Atlas required for transactions. Stripe success page integration must pass session_id, never accept a client amount. Stripe webhook is POST /api/payments/webhook, raw body and signature verified. Configure checkout.session.completed and checkout.session.async_payment_succeeded for test mode only. Cancel does not mark payment paid.

## Test status
```sh
npm run typecheck
npm run build
npm test
```
All pass in authoring environment (7 tests: status transition, money/completion, mass assignment rejection, booking validation, service validation, review/pagination, HTTP routing/missing token/CORS). Tests deliberately run without Atlas credentials. Live database, real sign-up/login, session/JWT lifecycle, ownership with real data, concurrency, ImgBB upload, Stripe Checkout and webhook have NOT been integration-tested. Before deployment run those flows in a fresh test database. The HTTP test checks app routes without connecting to MongoDB; production startup requires DB. Browser frontend is not connected in this package.

## Pending (V2)
- Connect Frontend V2 to real BetterAuth and API responses, remove demo mode; test login reload, protected routes, role updates, all dashboard workflows.
- Complete live test-mode payment/ImgBB setup, replay and concurrent checkout tests. Reconcile provider exceptions rather than allowing duplicate charge.
- Pro subscription and free cap enforcement, real PDF invoice generation, deployment, production rate limit/proxy/cookie config, email delivery/verification if required, final UI testing.
- No source code pushed remotely here. Git repo already exists; review files, commit meaningful milestones and push using your own GitHub credentials.
- User role changes reject unresolved active or unpaid jobs; this is a protective implementation decision.
- Reviews, timeline and server pagination are implemented at the API level; business data and Stripe webhooks need integration verification.

## GitHub
```sh
git init
git add .
git status
git commit -m "feat: initialize FixMate MVC backend"
git branch -M main
git remote add origin https://github.com/minhazroot/fixmate-backend.git
git push -u origin main
```
Do not force push over existing repository history; if remote is no longer empty, clone it and merge source instead. Verify .env is ignored with git check-ignore .env. Assignment requires 12 meaningful backend commits (use genuine incremental work, not fabricated commit history).

Docs:
https://better-auth.com/docs/integrations/express
https://better-auth.com/docs/adapters/mongo
https://docs.stripe.com/keys
