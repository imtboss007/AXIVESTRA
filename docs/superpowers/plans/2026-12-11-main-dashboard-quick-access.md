# Main Dashboard Quick-Access Refinement — Implementation Plan

> **For agentic workers:** execute the tasks in order on the existing AXIVESTRA continuation branch. Keep the current dashboard data model, route actions and business workflows.

**Goal:** improve the main Asset Intelligence dashboard's scan hierarchy and quick-access usability without replacing existing portfolio intelligence or changing its data semantics.

**Architecture:** retain the existing Overview composition and all current KPI, risk, finance, workspace-distribution, schedule, approval and disclosure components. Give the six existing quick-access destinations a semantic, visibly titled section with recognisable icons, a consistent responsive grid, keyboard focus and at least 44 CSS-pixel control height. Use the current design tokens and Lucide icons already installed.

**Tech Stack:** existing React 18, TypeScript, CSS, Lucide, Playwright and Node contract tests; no new dependency.

**Spec:** `docs/UNIVERSAL_UI_UX_VFX_MOTION_CREATIVE_ENGINEERING_MASTER_PROMPT.md`; `docs/AXIVESTRA-NINE-UX-LAWS-IMPLEMENTATION-AUDIT.md`; `docs/MASTER_PROJECT_CONTINUITY_AND_IMPLEMENTATION_REGISTER.md`.

## Global Constraints

- Preserve AXIVESTRA; do not replace the Overview route or change the system-of-record data.
- Keep all six existing quick-access destinations and all 17 module workspaces.
- Keep existing PortfolioAnalytics, upcoming tasks, approval queue and progressive-disclosure sections.
- Use existing tokens and dependencies; add no paid service or runtime dependency.
- Do not introduce decorative motion into financial/legal dashboard data; respect reduced motion.
- Keep all dashboard content responsive and keyboard operable.
- Do not merge, deploy or apply remote migrations.

## Review Focus

- Six destinations remain present and route to the same workspaces.
- The new section is labelled and semantically discoverable by assistive technology.
- Every quick-access control is at least 44 CSS pixels high at desktop and mobile.
- The 390px mobile viewport has no horizontal page overflow.
- Existing KPIs, risk controls, analytics, tasks, approvals, and module disclosure remain available.
- Focus visibility and theme-token contrast remain intact.

---

### Task 1: Pin the dashboard contract

**Files:**
- Modify: `scripts/dashboard-ux.test.mjs`
- Modify: `tests/browser/axivestra-workspace.spec.ts`

- [x] **Step 1: Add assertions** for a visible quick-access section, six existing icon-labelled destinations, 44px minimum height and mobile overflow.
- [x] **Step 2: Run the exact-head CI** — the regression suite failed as expected on the new grouped-section contract before implementation.

### Task 2: Implement the dashboard section

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/styles.css`

- [ ] **Step 1:** wrap the existing six destinations in a labelled section and add existing Lucide icons without changing their `go(...)` targets.
- [ ] **Step 2:** style a 3-column responsive quick-access grid with theme tokens, visible hover/focus state and 44px minimum height; keep a two-column mobile layout.
- [ ] **Step 3:** ensure no other Overview content or data calculation is removed or redefined.

### Task 3: Verify and record

- [ ] **Step 1:** pass `node scripts/dashboard-ux.test.mjs` within the full `npm test` regression suite.
- [ ] **Step 2:** pass desktop/mobile Playwright acceptance and `npm run build` on the exact latest branch head.
- [ ] **Step 3:** update implementation changelog/continuity evidence with the verified commit and test runs.
