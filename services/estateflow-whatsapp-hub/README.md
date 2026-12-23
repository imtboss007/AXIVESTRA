# AXIVESTRA WhatsApp Hub

A self-hosted, persistent WhatsApp session and scheduling service for AXIVESTRA. The standalone open-source Baileys transport lets AXIVESTRA on Android connect directly to a hosted Hub over HTTPS, so a Windows PC does not need to stay paired or powered on. OpenWA and WA-AKG adapters remain optional alternatives.

## What the Hub does

- Keeps a personal linked-device session on a persistent server disk and reconnects after a service restart.
- Supports QR and WhatsApp phone-number pairing-code flows.
- Syncs personal WhatsApp contacts and group names into AXIVESTRA.
- Runs a persistent schedule queue, one-time sends and repeat follow-ups linked to AXIVESTRA contacts, properties and tasks.
- Applies consent confirmation, cooldown, daily send limits, cancellation/retry and stop-on-reply when the signed webhook is configured.
- Exposes one authenticated API for Android and desktop clients.

**Current Hub scope:** Baileys exposes contacts, groups, pairing and message sending. This Hub version does not expose live personal chat-history or attachment-download endpoints. Use the optional Windows linked-device route for live chat/document browsing or import a WhatsApp chat ZIP from the phone.

## WhatsApp account warning

Baileys is an unofficial WhatsApp Web-compatible transport, not Meta's official WhatsApp Business Platform. WhatsApp may log out or restrict accounts using unofficial clients. Use a dedicated test number first, not a primary personal or business number. Only send messages to people who have opted in or reasonably expect the communication, and honour stop requests.

For policy-aligned business messaging, use AXIVESTRA's separate official Meta WhatsApp Business Platform sender. It can send business-number messages but cannot read a personal WhatsApp inbox, contacts or groups.

## Configure a PC-free Hub

1. Provision a persistent server/container. Keep the Hub running with persistent storage mounted at `/app/data`; ephemeral hosts can lose the linked-device session and queue.
2. Copy `.env.example` to `.env` and set `ESTATEFLOW_GATEWAY_PROVIDER=baileys`.
3. Generate two different random secrets of at least 32 characters:
   - `ESTATEFLOW_BRIDGE_TOKEN` — Android/desktop client API token.
   - `ESTATEFLOW_WEBHOOK_TOKEN` — signed incoming-message webhook secret.
4. Put the Hub behind an HTTPS reverse proxy. Docker Compose binds to loopback by default; do not expose raw HTTP or the Hub port directly to the public internet.
5. Run `npm ci`, `npm run check`, `npm start`, or use `docker compose up -d --build`. Preserve the named `estateflow-whatsapp-data` volume across deployments.

Never commit `.env`, bridge/webhook tokens, Baileys auth files, QR codes or pairing codes. The persistent volume contains linked-device credentials and must be backed up securely.

## Connect from Android — no Windows PC

1. Deploy the Hub and enter its HTTPS root URL and `ESTATEFLOW_BRIDGE_TOKEN` in AXIVESTRA → **Settings → Sync WhatsApp + data → WhatsApp Hub · phone only**.
2. Save the details on this phone. Open **WhatsApp Automation** and choose **Hosted Hub · phone only**.
3. Connect using QR or generate a WhatsApp phone-number pairing code. Complete WhatsApp's Linked devices flow; the pairing code is not your WhatsApp PIN.
4. Tap **Sync WhatsApp now** to bring the contacts and groups exposed by the linked session into AXIVESTRA. Schedule one-time or repeat messages. The Hub can send while the phone and Windows PC are off, provided the Hub, persistent disk and linked session remain online and valid.

The bridge token is stored on this Android device. Use a server you control, keep HTTPS enabled, and rotate the token if the phone is lost.

## Alternate providers and API

OpenWA and WA-AKG are optional legacy gateway providers. Set `ESTATEFLOW_GATEWAY_PROVIDER=openwa` or `wa-akg` with their matching base URL/API key. `auto` selects a configured legacy gateway; explicit `baileys` uses the standalone hosted provider.

All `/api/*` endpoints require `X-EstateFlow-Token`: `GET /api/status`, `GET /api/queue`, `GET /api/address-book`, `POST /api/sync-address-book`, `POST /api/connect`, `POST /api/pairing-code`, `POST /api/disconnect`, `POST /api/schedule`, `POST /api/send-now`, `POST /api/cancel` and `POST /api/retry`. The public health endpoint reports configuration only and never returns bridge or webhook secrets.
