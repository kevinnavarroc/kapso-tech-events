# kapso-tech-events

WhatsApp-first tech events finder built on Kapso.

## What this repo does

This project exposes a webhook endpoint that receives inbound WhatsApp messages from Kapso, searches a local event catalog, and replies with matching events plus canonical source links.

The current scaffold is intentionally small but real:

- Kapso webhook receiver
- HMAC verification for Kapso webhooks
- Support for both Kapso event webhooks and forwarded raw Meta webhooks
- Simple natural-language search over a seed catalog
- Reply sender using the official `@kapso/whatsapp-cloud-api` SDK
- Clear extension points for future API or scraping adapters

## Requirements

- Node.js 20+
- A Kapso project
- A connected WhatsApp number
- A Kapso project API key
- A public HTTPS URL for the webhook in development or production

## Environment

Copy `.env.example` to `.env` and fill the values.

Required:

- `KAPSO_API_KEY`
- `KAPSO_PHONE_NUMBER_ID`

Optional:

- `KAPSO_WEBHOOK_SECRET`
- `PORT`

## Run locally

```bash
npm install
npm run dev
```

Health check:

```bash
curl http://localhost:3000/health
```

## Connect the webhook in Kapso

Expose your local server with any HTTPS tunnel you prefer, then create a phone-number webhook in Kapso for `whatsapp.message.received`.

Example:

```bash
kapso whatsapp webhooks new \
  --phone-number-id 597907523413541 \
  --url "https://your-public-url.example/webhooks/kapso" \
  --event whatsapp.message.received \
  --buffer-enabled \
  --buffer-window-seconds 3 \
  --max-buffer-size 10 \
  --active
```

If Kapso returns a `secret_key`, store it in `KAPSO_WEBHOOK_SECRET`.

## Try it

Send a WhatsApp message like:

- `eventos ai lima`
- `python esta semana`
- `remoto founders`
- `help`

## Project layout

```text
data/events.seed.json
src/config.ts
src/server.ts
src/lib/kapso.ts
src/lib/search.ts
src/lib/webhooks.ts
src/types.ts
```

## Next steps

- Replace the seed catalog with adapters for Meetup, Eventbrite, Luma, GDG, and manual community submissions
- Persist events and webhook idempotency keys in a real database
- Add richer filters for date, city, category, and format
- Add WhatsApp interactive list replies
