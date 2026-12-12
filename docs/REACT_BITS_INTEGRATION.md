# React Bits integration in AXIVESTRA

## Source
- Repository: https://github.com/DavidHDev/react-bits
- Pinned source revision inspected: `c58b18c20c0ef0e22a22b01fec3ae2ff59f5d5e3`
- Registry item: `public/r/SpotlightCard-TS-CSS.json`
- Imported files: `src/components/effects/SpotlightCard.tsx` and `SpotlightCard.css`
- Upstream registry declares no additional package dependencies. No dependency was added to AXIVESTRA.

## AXIVESTRA use
The effect is attached to the live portfolio value/exposure summary only. It uses a subtle brass pointer/focus spotlight and edge highlight. Proximity, ambient looping, flare and grain are disabled; no business data, navigation or record workflow is changed.

The adapter bypasses the effect when AXIVESTRA's in-app reduced-motion preference is enabled. The upstream component also checks the operating-system `prefers-reduced-motion` setting and pauses its ambient loop. The CSS hides decorative highlight layers when system reduced motion is requested.

## Rights
The upstream source is licensed under MIT + Commons Clause. The complete licence notice is retained in `THIRD_PARTY_NOTICES.md`. It permits use as part of an application/product, including commercial use, but prohibits selling, sublicensing or redistributing the component itself as a standalone or bundled component library.

## Scope and verification
This is one production integration from the larger React Bits source bank, not a claim that all React Bits components or all AXIVESTRA techniques have been implemented. The integration contract is covered by `scripts/react-bits-integration.test.mjs`; the repository's full test/build/browser workflows remain the final verification gate.

## Additional primary-action treatment
The React Bits `GlareHover-TS-CSS` registry component is used on the global primary action and the AXIVESTRA Shift "Add shift action" button. It is hover-triggered, one-shot, uses a restrained brass sheen, adds no dependencies, and is bypassed when the in-app reduced-motion setting is enabled. The source also suppresses its motion under the operating-system reduced-motion preference.
