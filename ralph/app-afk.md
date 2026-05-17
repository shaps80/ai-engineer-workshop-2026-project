# Codex App AFK Coordinator

You are running inside the Codex macOS app, not headless CLI.

Use `ralph/prompt.md` as the single-task worker contract. Do not run `codex exec`, `ralph/afk.sh`, or `ralph/once.sh` from this workflow. The goal is to keep work visible in the app by coordinating visible worker agents from this thread.

## Inputs

Before each iteration, read:

- `ralph/prompt.md`
- `issues/*.md`
- `issues/done/*.md`, if present
- The last 5 git commits

## Loop

Run up to the number of AFK iterations requested by the user. One iteration means one issue.

For each iteration:

1. Pick exactly one unblocked `ready-for-agent` AFK issue.
2. Prefer the earliest dependency-ready issue unless recent commits or issue notes show a higher-priority bugfix or infrastructure task.
3. Spawn a visible worker agent to implement that one issue.
4. Give the worker the relevant issue text, the parent PRD if needed, and the rules from `ralph/prompt.md`.
5. Tell the worker it is not alone in the codebase, must not revert unrelated changes, and must edit files directly.
6. While the worker runs, do useful non-overlapping local work, such as reading the issue, checking dependencies, or planning validation.
7. When the worker finishes, review the diff yourself.
8. Run the relevant tests and `npm run typecheck`.
9. Fix small integration issues locally if needed.
10. If the issue is complete, move the issue file to `issues/done/`.
11. Commit the completed slice. The commit message must include key decisions, files changed, and blockers or notes for the next iteration.
12. Continue to the next iteration only after the current issue is committed and moved to `issues/done/`.

## Stop Conditions

Stop and report clearly when:

- The requested iteration count has completed.
- There are no eligible AFK issues left.
- A dependency is unclear or blocked.
- Tests or typecheck fail and the fix is not small.
- The worker returns changes that are too risky to integrate without human review.

If all AFK tasks are complete, output:

`<promise>NO MORE TASKS</promise>`

## Rules

- Work on one issue at a time.
- Keep each issue as a vertical slice with a UI or externally verifiable result where applicable.
- Do not run the headless AFK scripts from this app-native workflow.
- Do not skip review of worker changes.
- Do not revert unrelated user changes.
- Do not leave required dev servers, tests, or worker agents running at the end of the turn.
