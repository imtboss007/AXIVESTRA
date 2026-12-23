# Capital Intelligence — public website leads and source-governed inspection

## Why the discovery panel was empty

The previous Capital Intelligence panel supported manual source and candidate records only. The web-discovery adapter was not connected to the component, so it displayed zero active providers and could not show live lead previews.

This change adds an authenticated SearXNG preview integration, saved web leads, source rights workflow, and a narrow, owner-approved single-page inspector. It does not claim to have scraped live websites until the SearXNG endpoint and Supabase function are configured.

## Data flow

\`\`\`text
Capital Intelligence search
        |
        v
Supabase Edge Function (user JWT + company membership)
        |
        v
Self-hosted SearXNG HTTPS endpoint
        |
        v
Up to 10 HTTPS public-web result previews
        |
        v
Saved as unverified web leads
        |
        v
Owner/admin records source terms and rights
        |
        v
Approved automated source + robots.txt permission
        |
        v
Single page inspection on the exact approved hostname
        |
        v
Human-reviewed source-linked candidate -> qualification -> investor record
\`\`\`

The search engine is open source and self-hostable; no paid search vendor is required. See \`services/capital-discovery/README.md\` for setup.

## WhatsApp Android behavior

On Android, when no Windows personal companion is selected, AXIVESTRA selects the Hosted Hub route immediately and shows an explicit phone-only setup card. After the HTTPS Hub URL and bridge token are stored in Android Settings, the app shows a direct mobile-number pairing-code control. This is a personal linked-device connection hosted by the persistent Hub, not a WhatsApp socket running inside the mobile app itself. The Hub must stay online; the phone and Windows PC can be off.

Hosted Baileys remains unofficial and carries WhatsApp logout/account-restriction risk. It syncs contacts/groups and sends scheduled messages; it does not expose live chat history or attachment downloads in the current Hub API.
