# RealLogs Mail

A small, sending-only email dashboard using the ZeptoMail transactional email API.

## Requirements
- Node.js 20+
- A ZeptoMail account with a verified sending domain and sender address

## Local setup
1. Copy `.env.example` to `.env.local`.
2. Add your ZeptoMail API token, verified sender email, sender name, and a long unique `MAIL_DASHBOARD_PASSWORD`.
3. Install dependencies with `npm install`.
4. Start the app with `npm run dev`.

## Environment variables
- `ZEPTOMAIL_API_TOKEN`: ZeptoMail API token. Keep it server-side.
- `ZEPTOMAIL_FROM_EMAIL`: verified sender address.
- `ZEPTOMAIL_FROM_NAME`: sender display name.
- `MAIL_DASHBOARD_PASSWORD`: password required by the send endpoint.
- `APP_URL`: deployed origin.

## Important security and delivery notes
This is an initial scaffold, not yet production-hardened. Before public deployment, add proper authenticated sessions, rate limiting, CSRF/origin protection, audit logging, request-size limits, and abuse monitoring. The current password check is a simple starter gate and should not be treated as a complete authentication system. Never commit real API tokens or passwords.

Inbox placement cannot be guaranteed. Configure and verify SPF, DKIM, and DMARC for the sending domain, send only to recipients who expect your messages, and monitor bounces, complaints, and reputation in ZeptoMail. Avoid unsolicited bulk email.

The API request uses ZeptoMail's v1.1 email endpoint; validate the sender setup and response behavior with a controlled test before production use.
