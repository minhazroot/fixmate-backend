# FixMate API deployment and verification
- Use Node 22+, npm ci, npm run build, npm start. Health: /api/health.
- Keep the same MongoDB database and BetterAuth users; run new indexes on startup. Do not reseed unless necessary.
- BETTER_AUTH_URL and CLIENT_ORIGIN must be exact HTTPS origins. Configure both frontend and API host values; trust proxy hops only when verified for your host.
- Configure Stripe test key and webhook signing secret. Subscribe to checkout.session.completed and checkout.session.async_payment_succeeded at /api/payments/webhook. Never send secret values to the client.
- Test complete booking, valid payment, reload receipt, duplicate request, unauthorized role and webhook replay against real test MongoDB/Stripe. Unit tests cover signature checks, not actual database transactions.
- Add final live URLs and dedicated demo credentials in submission README; never publish service credentials or .env.
