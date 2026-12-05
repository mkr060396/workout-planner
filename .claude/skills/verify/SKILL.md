---
name: verify
description: Step 3 of the feature workflow. Runs all checks, verifies every done-criterion with evidence, gets an independent review, and gives a short manual test list. Use after /implement.
disable-model-invocation: true
---

# Verify

Be strict: this, plus the reviewer, is the only review this code gets.

1. Find the newest folder in `docs/features/` and read `spec.md`.
2. Run, and report the result of each:
   `npx tsc --noEmit` · `npm run lint` · `npm test` · `npm run build`
3. For each "Done when" criterion, give a verdict (✅ / ❌ / ⚠️) and the evidence: the
   test that covers it, the code path, or "needs manual check".
4. Ask the `reviewer` subagent to review `git diff master...HEAD` and include its findings.
5. Write a **manual test list** of at most 5 checks for me to do by hand. Include
   reloading the page (persistence), and one check on my phone via the Vercel preview
   deploy once the branch is pushed.
6. Write all of the above to `verify.md` in the feature folder.
7. If anything is red, ❌ or a "must fix" from the reviewer, list it and suggest going
   back to `/implement`. Never call the feature done while a check fails. If everything
   is green, say the next step is `/finish`.
