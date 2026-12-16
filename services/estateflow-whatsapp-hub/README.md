# AXIVESTRA WhatsApp Hub

This small adapter lets the existing AXIVESTRA WhatsApp screen use one normalized API while the transport underneath is OpenWA or WA-AKG. It combines useful patterns from both projects:

- A persistent scheduler with one-time and recurring client follow-ups.
- Gateway API access, QR/pairing flow, and connection status.
- Syncable WhatsApp contacts, phone numbers/display names, and group names cached in the hub's persistent data directory.
- Individual or group destinations linked to AXIVESTRA contacts, properties/deals and tasks; group sends require the exact group ID to have been confirmed for the currently synced account.
- AXIVESTRA-owned queue, opt-in confirmation, stop-on-contact-reply or group activity, cancellation/retry, cooldown, daily cap, and message history fields.
- One common API so AXIVESTRA does not need separate screens for the two gateway products.

This adds integration code; it does not copy either upstream project's source code. If both gateways are configured with the automatic setting, OpenWA is selected as the only active transport. AXIVESTRA never sends a queued message through both providers.

## WhatsApp account warning

Both WA-AKG and OpenWA use unofficial WhatsApp Web connections. They can expose a linked account to restriction or logout. Use a dedicated test number first; do not begin with a primary personal or business number. For production customer messaging, use Meta's official WhatsApp Business Platform with a separately hosted, secured integration. This repository's local-first app does not require a hosted database.

Only message people who have opted in or otherwise expect the communication. The repeat cap is 20 messages per sequence, sends are rate-limited, and the system does not create an infinite “send until reply” loop. A “sent” result means the gateway accepted the send request; it does not mean that the recipient read it.

## Simple setup

1. Run one gateway server. Do not create two sessions for the same WhatsApp number in both gateways.
2. Copy the example environment file to a real .env file.
3. Generate different random secrets, each at least 32 characters long. Set ESTATEFLOW_BRIDGE_TOKEN, ESTATEFLOW_WEBHOOK_TOKEN and AXIVESTRA_DOCUMENT_AGENT_TOKEN; never reuse them.
4. Put the gateway API address and key in the matching settings below:
   - OpenWA API base URL usually ends in /api and its default port is 2785.
   - WA-AKG API base URL usually ends in /api and its default port is 3000.
   - A session ID is optional; the hub can create a session named estateflow and remember its ID when you connect.
5. Leave ESTATEFLOW_GATEWAY_PROVIDER as auto. It detects whichever gateway is configured. If both are set, OpenWA is selected deterministically so no message is sent twice.
6. Use HTTPS for gateway endpoints reached over an untrusted network. Allow insecure HTTP only on a trusted local/Docker network. Do not expose either the hub or gateway directly to the public internet.
7. Start the hub from this directory by running npm install, npm test, then npm start. To use Docker, configure .env first and run docker compose up -d --build.

The service refuses to start if either secret is missing or too short. The runtime data directory stores the session ID and queue and is excluded from Git. Back it up securely. Never commit .env, API keys, linked-session credentials, QR codes, or pairing codes.

## Connect AXIVESTRA

In the WhatsApp Automation screen, enter the hub's address and ESTATEFLOW_BRIDGE_TOKEN in the companion connection section. For a PC and phone on the same trusted LAN, use the PC's private LAN address. For remote access, use an HTTPS reverse proxy and its HTTPS address. The supplied Docker Compose file binds the hub to host loopback by default. For an Android phone on the same LAN, set HUB_BIND_IP in .env to the host's private LAN IP and restrict port 47822 with the host firewall to that LAN only; never expose raw HTTP on a public interface. For cloud access, keep the hub bound to loopback and use an HTTPS reverse proxy. ESTATEFLOW_PUBLIC_WEBHOOK_URL must be a public HTTPS URL ending in /api/webhook/incoming.

The endpoints mirror AXIVESTRA's companion API:
- GET /api/status
- GET /api/queue
- GET /api/address-book
- POST /api/sync-address-book
- POST /api/connect
- POST /api/pairing-code
- POST /api/disconnect
- POST /api/schedule
- POST /api/send-now
- POST /api/cancel
- POST /api/retry

Every /api endpoint requires the X-EstateFlow-Token header. The public health endpoint reveals configuration state only, not credentials.

## QR and pairing

Use Connect with QR in AXIVESTRA. If pairing by phone number is preferred, use the pairing-code control. On the phone, open WhatsApp, then Linked devices, and follow the on-screen linking steps. The hub asks the configured gateway to create or start a session, then reads its connection state and QR endpoint.

Gateway versions may change their response format. Before linking a real number, verify that /api/status returns the real status and QR image from the installed gateway version. The adapter reports status errors instead of assuming a connection worked.

## Stop follow-ups after a reply

Set ESTATEFLOW_PUBLIC_WEBHOOK_URL to the hub's public HTTPS URL ending in /api/webhook/incoming. After the WhatsApp session is started, the hub registers a message.received webhook with the selected provider:
- OpenWA: POST /api/sessions/{sessionId}/webhooks and verifies the X-OpenWA-Signature HMAC header.
- WA-AKG: POST /api/webhooks/{sessionId} and verifies the X-Webhook-Signature HMAC header.

Both signatures are checked against the exact raw request body with ESTATEFLOW_WEBHOOK_TOKEN. The app shows a warning when stop-on-reply is not configured. The hub does not treat a mere status response or an unsigned webhook as an authenticated reply.

A verified private one-to-one inbound message cancels pending follow-ups for that number. A verified incoming group message cancels the remaining pending sequence for that same group when stop-on-reply is enabled. Messages sent from your own account are ignored. Test the signature and payload with a consenting test contact and test group before using production recipients.

## Scope and deployment status

This adapter implements the unified interface and local queue. It still requires a running upstream gateway, server credentials, webhook configuration, and live end-to-end testing. No gateway has been deployed or linked by committing these files. See the official Meta WhatsApp Business Platform documentation for its separate compliant integration path.


## Free local document-agent intake

The Baileys linked-device transport can forward supported direct-chat PDF, ZIP, Office, text and image attachments to AXIVESTRA's independent local document-agent service.

1. Start `services/axivestra-document-agent` on the same PC first. Follow that service's README and keep its default API bound to `127.0.0.1:8765`.
2. Add the `AXIVESTRA_DOCUMENT_AGENT_*` entries from `.env.example` to this hub's real `.env`.
3. With the default sender policy, send documents to your WhatsApp **Message yourself** chat. This is the owner's self-chat and is the only accepted source until other senders are explicitly allow-listed.
4. To accept direct-message attachments from another number, add that number in international digits-only format to `AXIVESTRA_DOCUMENT_AGENT_ALLOWED_SENDERS`; separate multiple numbers with commas. Group attachment intake is disabled.

To bring a document from an existing one-to-one or group conversation, select only the required PDF or files inside WhatsApp, tap **Forward**, and send the selected files to the linked account's **Message yourself** chat. The bridge receives only the deliberately forwarded attachment(s); it does not crawl historical chats or ingest every group attachment. WhatsApp may deliver each forwarded file as a separate message, so one multi-file forward can appear as separate intake batches. The original group/chat origin is not guaranteed to be preserved by forwarding.
5. Open AXIVESTRA → Documents → Document Intelligence Centre to review each extraction and choose the destination module. The agent never creates module records until the user approves them in AXIVESTRA.

The Hub Compose stack now starts two isolated containers: the WhatsApp Hub and the independent document-agent service. The agent API is published only on host loopback at 127.0.0.1:8765 and is also reachable from the Hub over the private Compose network. Before starting, replace AXIVESTRA_DOCUMENT_AGENT_TOKEN in .env with a random secret of at least 32 characters. The same token is passed to both containers; paste it into the Document Intelligence Centre's Agent access token field in AXIVESTRA.

For Android on the same Wi-Fi as the Windows PC, do not enter `127.0.0.1` or `localhost` in the phone's agent address. Those names resolve to the phone. Configure `AXIVESTRA_DOCUMENT_AGENT_BIND_IP` in `.env` to the PC's private LAN interface address, set a random agent token, allow the Android `capacitor://localhost` origin (already in the example), restrict inbound TCP 8765 in Windows Firewall to the trusted Private network, then enter `http://<PC-LAN-IP>:8765` in the Android Document Intelligence Centre. Do not expose this service to the public internet. Leave AXIVESTRA_DOCUMENT_AGENT_URL blank when using this Compose file so its private service-name URL is selected automatically.

Run docker compose up -d --build from services/estateflow-whatsapp-hub. The first image build downloads and installs the Docling parser and Python dependencies; the first document can also download local parser weights. Those are open-source/free downloads, not paid APIs. The Compose stack also runs a private Ollama container and pulls the default `qwen3.5:2b` model once into a persistent volume. The model is served only inside the Docker network and is not exposed on a host port. Its Ollama library entry identifies Apache License 2.0 and a roughly 2.7–3.1 GB quantized download. This first download requires internet bandwidth and local RAM/CPU; it is not a paid API. You can change OLLAMA_MODEL in .env to another model available in your own Ollama environment. If the model is not yet available, the agent keeps the parsed evidence and uses deterministic fallback rules until the local model is ready. LangGraph tracing to LangSmith is explicitly disabled.

The hub forwards media only when the active transport is Baileys; select ESTATEFLOW_GATEWAY_PROVIDER=baileys in .env to use its linked-device transport. OpenWA/WA-AKG do not yet forward attachment bytes. By default, use the WhatsApp Message yourself chat; direct messages from other senders require AXIVESTRA_DOCUMENT_AGENT_ALLOWED_SENDERS, and group attachments remain disabled. No file is sent to a hosted AI service. The agent retains original uploads in its own data volume, while each approved source file is also preserved in AXIVESTRA's existing local Document Vault.


### Optional Android review from the same private LAN

The document-agent port is bound to 127.0.0.1 by default. For an Android AXIVESTRA client on the same trusted Wi-Fi, set AXIVESTRA_DOCUMENT_AGENT_BIND_IP in the Hub .env to the Windows PC's private LAN IP (for example, 192.168.1.20), allow TCP 8765 only from that LAN in the Windows firewall, recreate the Compose stack, and enter `http://192.168.1.20:8765` plus the same Agent access token in the Android Document Intelligence Centre. Do not bind to 0.0.0.0 or expose this port to the public internet. Android cleartext/LAN permission behaviour must be verified on the target build; the desktop loopback route is the default supported path.


### One-command Windows setup

From PowerShell in this folder, run:

```powershell
.\start-local-document-stack.ps1
```

The script creates `.env` from the example if needed, generates separate random secrets for the Hub and Document Agent, and starts the three local services with Docker Compose. It prints the Document Agent token to paste into AXIVESTRA. Review and keep the generated `.env` private; never commit it. The first startup downloads the Docling dependencies and the local Qwen model into persistent volumes. After the services start, open AXIVESTRA → Documents → Document Intelligence Centre, use `http://127.0.0.1:8765`, paste the printed token, then upload a small test PDF before relying on the WhatsApp route.

For WhatsApp attachment intake, configure `ESTATEFLOW_GATEWAY_PROVIDER=baileys` in `.env` and restart the Hub, then pair the intended linked device. The script does not silently switch an existing OpenWA/WA-AKG transport.
