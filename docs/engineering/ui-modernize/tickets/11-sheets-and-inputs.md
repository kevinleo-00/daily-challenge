# 11: Sheets and inputs

**What to build:** sheets have a grabber and a 20 px top radius; the custom reps field is a large centered numeric input whose placeholder is clearly muted, so it cannot be mistaken for a typed value; a disabled Add button looks disabled.

**Blocked by:** 01.

**Design sections:** Current UI and critique (finding 9).

**Write scope:** `src/ui/components/Sheet.tsx`; `src/ui/components/NumberField.tsx`; `src/ui/styles.css` - the Sheets section; new `e2e/sheets.spec.ts`.

**Verify:**
- `npx playwright test e2e/sheets.spec.ts e2e/flow.spec.ts`
- `npm test && npm run typecheck && npm run lint && caffeinate -d -u npm run test:e2e`

**Status:** ready-for-agent

- [ ] The placeholder color is visibly distinct from typed text, and an empty field keeps Add disabled.
- [ ] A disabled button is exposed as disabled and styled distinctly from the enabled state.
- [ ] Sheets still close on Escape, backdrop tap, and Cancel; focus returns to the opener.
