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

## Email deliverability
Inbox placement cannot be guaranteed by an app. Verify SPF and DKIM for the sending domain, publish a suitable DMARC policy, use a consistent verified sender, send only expected/consented messages, and monitor bounces, complaints, and domain reputation in ZeptoMail.

## CI
GitHub Actions installs dependencies and runs a production build on pushes and pull requests to `main`.
