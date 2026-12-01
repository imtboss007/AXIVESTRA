# AXIVESTRA — Free-Only Open-Source Integration Plan

## Non-negotiable cost rule

Use only free/open-source software that can be self-hosted or run locally. AXIVESTRA must not depend on paid SaaS plans, paid API keys, purchased lead credits, paid proxy services, hosted AI inference, paid cloud video generation or paid-only Enterprise components.

The provider spend ceiling is INR 0. Optional integrations remain disabled until reviewed. Existing hardware/server capacity can be reused; self-hosting still consumes hardware, electricity, bandwidth and storage.

A free software licence does not make every data source, AI model, messaging channel, payment gateway, add-on or hosting environment free. Check each one separately.

## Selected free/self-hosted projects

| Area | Repository | Licence scope | Free-only use |
|---|---|---|---|
| Communication inbox | chatwoot/chatwoot | MIT community code outside enterprise/ | Self-host webchat/inbox; exclude Enterprise code and paid channels |
| Documents/e-signature | documenso/documenso | AGPL-3.0 | Self-host; preserve AGPL obligations for modified network-served versions |
| Commerce | saleor/saleor | BSD-3-Clause | Self-host core; no paid cloud, enterprise add-ons or paid payment gateway |
| Invoicing/business admin | Dolibarr/dolibarr | GPL-3.0 | Built-in self-hosted modules; no paid marketplace add-ons |
| Scheduling | alextselegidis/easyappointments | GPL-3.0 | Self-host; no paid SMS/calendar provider |
| Lead discovery | Atum246/keelead | MIT | No-key/free sources after individual rights review; local Ollama; no premium connectors |
| Website intelligence | Lissy93/web-check | MIT | Public technical checks for explicitly authorised domains |
| Search | karust/openserp | MIT | Self-hosted; no paid search API keys |
| Fetch worker | apify/crawlee | Apache-2.0 | Local library; no Apify hosted plan or paid proxy |
| Internal automation | activepieces/activepieces | MIT community core; packages/ee excluded | Self-host community core only; no paid cloud or Enterprise components |
| Local video creation | harry0703/MoneyPrinterTurbo | MIT | Local-only: Ollama, local media, local image generation and local TTS |
| Local AI runtime | ollama/ollama | MIT | Local inference; check each model's separate licence |
| Local image generation | Comfy-Org/ComfyUI | GPL-3.0 | Local inference; check each model/checkpoint licence |
| Video editing | OpenShot/openshot-qt | GPL-3.0 | Free local editing; keep separate from AXIVESTRA runtime |

## Excluded previous options

| Repository | Reason for exclusion | Alternative |
|---|---|---|
| eracle/OpenOutreach | Documented lead workflow uses licensed data providers/credits | KeeLead free-source subset + local Ollama |
| n8n-io/n8n | Sustainable Use License restricts commercial use | Activepieces MIT community core |
| invoiceninja/invoiceninja | Elastic License 2.0 hosted-service restrictions | Dolibarr GPL-3.0 |
| calcom/cal.diy | README recommends personal, non-production use | EasyAppointments GPL-3.0 |
| medusajs/medusa | Current repo includes separately licensed Enterprise materials | Saleor BSD-3-Clause core |

## Provider restrictions

### KeeLead
- Use only no-API-key/free sources, after reviewing that exact source's terms, purpose, fields and access path.
- Its README advertises 35 free and 27 premium sources. This plan does not enable all advertised sources.
- Use Ollama locally for AI analysis.
- Exclude premium sources, paid search, remote AI APIs, proxy products, personal-contact harvesting and automatic outreach.
- Public visibility is not proof of permission to collect or reuse data.

### MoneyPrinterTurbo
- Its sample config defaults to cloud/paid choices such as Moonshot and Pexels; do not use those defaults.
- Set LLM provider to local Ollama.
- Set video source to local assets.
- Set image generation to a local ComfyUI/Stable Diffusion endpoint.
- Set TTS to local Chatterbox/Kokoro or another approved local model.
- Block paid video, image, voice, music, aggregator and model APIs.
- Review model and asset licences individually before commercial use.

### Activepieces
- Use MIT-licensed community paths only.
- Exclude packages/ee, Enterprise connectors and paid cloud.

### Chatwoot
- Use MIT-licensed community code outside enterprise/.
- Use a self-hosted web widget/inbox or another zero-cost channel.
- Do not enable paid WhatsApp/SMS/email providers or Enterprise features.

### Documents, commerce, invoicing and scheduling
- Run each as a separate self-hosted service; do not merge GPL/AGPL code into AXIVESTRA's proprietary application without a licence review.
- Use local storage and existing infrastructure.
- Do not enable paid signing, payment, SMS, calendar, mail or marketplace add-ons.
- Respect licence notices and source obligations when distributing modifications.

### OpenSERP and Crawlee
- Search results remain unverified candidates; search does not authorise fetching.
- Fetch remains subject to AXIVESTRA exact-host/path, source-rights, purpose, robots, quota, evidence and audit controls.
- No paid search endpoint, Apify hosted service, paid proxy, stealth or access-control bypass.

## Communication cost rule

The existing AXIVESTRA WhatsApp Hub remains in scope, but WhatsApp Business Platform is not universally free. Meta's current rate card is per delivered message and may change. AXIVESTRA must:
- Block marketing, utility and authentication template sends in free-only mode.
- Permit a non-template service reply only when the current remaining free quota is verified and the send is confirmed to cost INR 0.
- Stop immediately when the free quota is unavailable or uncertain.
- Require explicit recipient, opt-out check and user confirmation.
- Offer self-hosted website chat/inbox as the no-message-fee alternative.

Do not hard-code an old quota. Read current account quota/cost data at send time or keep outbound WhatsApp disabled.

## Approval and rollout

1. Verify the exact repository commit, licences and bundled dependency notices.
2. Confirm every service can run without paid credentials.
3. Keep optional components disabled and isolated.
4. Record owner approval and exact selected free mode.
5. Review every source, channel, model, data source and asset licence separately.
6. Test in a disposable local environment.
7. Enforce zero provider spend, audit, request caps and rollback.
8. Production enablement requires explicit owner approval.

## Branch implementation status

This branch adds a free-only shortlist/permission registry and contract tests. It is not yet a full integration of all third-party applications. No sources are approved or activated by this registry. No production database, deployment, paid subscription or external provider has been changed.

## Next implementation order

1. Run free-only policy tests and the full discovery governance workflow.
2. Build the KeeLead free-source adapter using local Ollama and AXIVESTRA's source-rights gates.
3. Add self-hosted OpenSERP behind the existing search gateway.
4. Add Web-Check for explicitly authorised domains.
5. Evaluate Chatwoot community web inbox compatibility; block paid WhatsApp messages.
6. Evaluate Documenso, Saleor, Dolibarr and EasyAppointments as separate self-hosted services.
7. Configure MoneyPrinterTurbo local-only with Ollama, ComfyUI, local assets and local TTS.
8. Re-run Windows, Android, browser and security acceptance.
