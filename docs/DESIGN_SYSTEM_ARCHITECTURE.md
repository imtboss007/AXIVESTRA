# Design System Architecture

## Phase 21 implementation
- `src/lib/ui-experience.mjs`: canonical 25-theme registry, default preferences, validation/normalisation, local preference read and CSS token application.
- `src/lib/ui-experience.d.mts`: TypeScript declaration contract.
- `src/UIExperienceStudio.tsx`: interactive preset/motion/VFX/capability interface.
- `src/ui-experience.css`: responsive studio styling and global token consumers.
- `src/App.tsx`: Experience Studio navigation route and preference lifecycle.

## Preference contract
Local-storage key: `axivestra.ui-experience.v1`. Only theme ID, motion intensity, motion speed, VFX quality and reduced-motion preference are stored. These are device presentation preferences, not company records, contacts, financial data or synced profile settings.

## Tokens
`--ax-ui-bg`, `--ax-ui-surface`, `--ax-ui-text`, `--ax-ui-muted`, `--ax-ui-border`, `--ax-ui-accent`, `--ax-ui-accentSoft`, `--ax-ui-sidebar`, `--ax-ui-sidebarText`, `--ax-ui-radius`, `--ax-ui-font`, `--ax-motion-intensity`, `--ax-motion-duration`.

## Extension rule
Components consume semantic tokens, not direct preset IDs. New presets should be added to the registry, tested for required tokens, and previewed at desktop and phone widths. Existing record models and workspace routes remain independent from visual preferences.
