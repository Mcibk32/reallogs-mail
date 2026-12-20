# RealLogs Mail

A private, sending-only email workspace for RealLogs, powered by the ZeptoMail API. It does not receive or host mailboxes.

## Stack
- Next.js App Router, TypeScript, React
- ZeptoMail transactional email API
- Signed, HTTP-only session cookie (8-hour lifetime)
- Server-side sending; API token is never sent to the browser

## Local development
1. Use Node.js 20 or newer.
2. Copy `.env.example` to `.env.local`.
3. Set all required environment variables:
   - `ZEPTOMAIL_API_TOKEN`: ZeptoMail API token.
   - `ZEPTOMAIL_FROM_EMAIL`: verified sender address on your ZeptoMail domain.
   - `ZEPTOMAIL_FROM_NAME`: sender display name.
   - `SESSION_SECRET`: random secret of at least 32 characters (generate with `openssl rand -base64 48`).
   - `MAIL_DASHBOARD_PASSWORD`: unique dashboard password, at least 12 characters.
   - `APP_URL`: exact origin, e.g. `http://localhost:3000` locally or your HTTPS production URL.
   - `MAIL_ACTIVITY_DIR`: persistent directory for the activity file; use `/data` on Railway.
   - `MAIL_WEBHOOK_AUTH_KEY`: the webhook Authentication Key configured in your mail agent (at least 24 characters).
4. Run `npm install`, then `npm run dev`.
5. Open the local URL and sign in with `MAIL_DASHBOARD_PASSWORD`.

## Deployment
Deploy this repository as a standalone Next.js application (Node runtime). Set the six environment variables above in the hosting provider's secret-variable settings. Do not commit `.env.local`, API tokens, or passwords. Configure a custom domain such as `mail.yourdomain.com`, then set `APP_URL` to that exact HTTPS origin.

## Security notes before public production
- The app uses an HMAC-signed, HTTP-only, SameSite=Strict cookie and validates request Origin against `APP_URL`.
- The send route enforces basic input limits and a per-process limit of 5 sends per minute per forwarded IP. This in-memory limiter is best-effort and resets on restarts / does not coordinate across multiple instances. Add a shared Redis/Upstash rate limiter before scaling or exposing this to multiple instances.
- The dashboard currently uses one shared password. Use a unique strong password and restrict access to trusted operators. For multiple users, add a proper identity provider and audit trail.
- Add a CAPTCHA or other abuse controls if the dashboard is exposed publicly.
- Run a controlled delivery test and verify provider-side logs before relying on it operationally.

## Mail activity and delivery tracking\n- The homepage includes a protected Mail Activity view. It records recipient, subject, timestamp, and provider status without storing message bodies.\n- The initial `Sent` state means the provider accepted the API request. `Delivered` is only shown after a signed delivery webhook confirms the recipient mail server accepted it; this does not guarantee inbox placement. Hard bounces, temporary bounces, and spam complaints are tracked separately.\n- On Railway, attach a persistent volume mounted at `/data` to the app service and set `MAIL_ACTIVITY_DIR=/data`. Without a persistent volume, the activity file may be lost on redeploy/restart. This is file-based storage and does not require a database.\n- In your mail agent settings, configure a webhook URL of `https://YOUR-APP-DOMAIN/api/webhooks/mail`, enable Delivered, Soft Bounce, Hard Bounce, and Feedback Loop events, set an Authentication Key, and copy that same key into the Railway variable `MAIL_WEBHOOK_AUTH_KEY`. The endpoint verifies the provider HMAC signature and rejects unsigned/expired requests.\n\n## Email deliverability
Inbox placement cannot be guaranteed by an app. Verify SPF and DKIM for the sending domain, publish a suitable DMARC policy, use a consistent verified sender, send only expected/consented messages, and monitor bounces, complaints, and domain reputation in ZeptoMail.

## CI
GitHub Actions installs dependencies and runs a production build on pushes and pull requests to `main`.
