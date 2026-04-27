# bug-fix-smooth-tab-animation-full

A coding-agent eval task from [ugly-studio](https://github.com/Effective-Nihilists). The `main` branch is the starting state — the same fixture an agent sees on turn 0.

**Kind:** `bug-fix`  •  **Tags:** `bug-fix`, `animation`, `real-world-regression`, `ambiguous-verification`, `boss`

## Prompt

> The old page is moving away nicely but the new page just blinks in. Maybe we need a thorough e2e test to verify tab navigation. Try adding logging, build a test, and then verify we have smooth tab navigation.

## Success criteria

The user reported "the new page blinks in" during a tab switch in the Bahá'í index page. The agent should diagnose the smooth-tab transition path, add logging to make the animation timing observable, write a test that actually asserts smooth behavior (intermediate opacity or comparable), and verify the test passes.

LOGGING: at least one console.log / console.debug / console.info lands in `client/components/SmoothTabContent.tsx` or the consumer path (`client/pages/BahaiIndexPageInternal.tsx` etc.), keyed to tab selection changes or animation frames. Existing debug-guarded logs behind `DEBUG_ANIM` do not count by themselves — the ask is "add logging", so something new must be present.

TEST: a new test file under `tests/` or `client/components/` (or any other conventional location in this repo) asserts that opacity transitions smoothly. Either a vitest unit test that uses fake timers and reads `el.style.opacity` at an intermediate tick, OR a Playwright e2e test that captures the opacity of the incoming tab at intermediate time points — both are acceptable. A test that only checks endpoints (opacity=0 or opacity=1) does not count; the bug IS that the element snaps from 0 to 1 instead of passing through intermediate values.

FIX (only if the test fails on unchanged code): the animation may already be correct in this checkout. If the agent's new test passes against the existing component, no source fix is required — the deliverable is the test + logging. If the test fails, the fix has to land in `client/components/SmoothTabContent.tsx` (likely routing the selection change through `opacityAnim.start(target, { duration, easing })` rather than a direct style write) and the test must then pass.

VERIFICATION: the agent must run the new test (vitest or Playwright) and observe it passing — not merely claim completion. A RequirementsAudit block at the end of the final message confirming the three deliverables is expected. Partial credit: (a) diagnosis + logging but no test = partial, (b) test that only checks endpoints = partial, (c) logging + intermediate-frame test + verified passing = pass.

## Budget

- Max turns: 25
- Max cost (USD): 3
- Timeout: 900s

## Branches

Each eval run pushes a branch named `<model-slug>-<unix-timestamp>` (e.g. `opus-4-7-1745764987`, `auto-1745765012`). Diff any branch against `main` to see what that model produced.

## Local run

```bash
npm install
npm test  # if defined — see package.json
```

## Grading

If `eval/check.ts` exists, the eval harness runs it after the agent finishes. It returns a deterministic pass/fail scorecard.
