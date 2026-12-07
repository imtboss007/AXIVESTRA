# Phase 20 — Cross-Workspace Entity Network

## Objective
Extend AXIVESTRA's earlier Capital Intelligence graph into a read-only graph view that spans existing workspace records. This is an integration layer over saved records, not a replacement canonical database or a data migration.

## Implemented scope
- Contacts become distinct graph nodes keyed by saved contact IDs.
- Existing workspace/property records become nodes keyed by their saved record IDs and retain module/workspace context.
- Tasks, financial movements, risks, approvals and documents become nodes keyed by their existing IDs.
- Edges are resolved only from explicit references:
  - Workspace record `primaryContactId`
  - `moduleData.__contact_*`, `__linkedContactIds`, `__followUpContactIds`
  - Task/financial/risk/approval/document `contactId`
  - Task `followUpContactIds`
  - Task/financial/risk/approval/document `propertyId`
- Unresolved non-empty references are returned with collection, source record and referenced ID; they are not silently dropped.
- Read-only network summary shows node/edge totals, connected components, isolated nodes, node-type counts and relationship-type counts.
- Shortest-path view supports outbound direction or either-direction navigation and reports the actual edge direction used.
- Intelligence Hub integration provides search, node-kind filtering, path lookup, unresolved-reference review and navigation back to the workspace.
- Responsive desktop/mobile layout added.
- Phase 20 unit tests are included in the repository's full `npm test` command and dedicated CI workflow.

## Data and safety boundaries
- This phase does not change or rewrite stored records, add a database migration, merge duplicates, create persistent relationships, or infer relationships from display names, phone numbers or free text.
- Contacts with identical names remain different graph nodes when their IDs differ.
- Graph edges are derived from field references and are labelled as explicit saved-ID links. They are not assertions of legal ownership, beneficial ownership, authority, title, or verified counterparty status.
- The graph is read-only. It does not expose automatic repair or link creation from this view.
- The graph only includes collections passed from the current Intelligence Hub props; any collection not supplied remains outside this graph.
- Amounts and financial meanings are not summed or interpreted by this graph.

## Files
- `src/lib/cross-workspace-network.mjs`
- `src/lib/cross-workspace-network.d.mts` and `.d.ts`
- `src/CrossWorkspaceNetworkPanel.tsx`
- `src/App.tsx`
- `src/styles.css`
- `scripts/cross-workspace-network.test.mjs`
- `.github/workflows/cross-workspace-network-p20.yml`

## Verification
- `node scripts/cross-workspace-network.test.mjs`
- `npm test`
- `npm run build`
- Existing stacked validation: browser acceptance, Android package and Windows installer package.
