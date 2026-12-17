---
name: create-pr
description: Ship the current uncommitted changes in this repo through a pull request - branch from latest main, commit, push, open the PR, merge it, switch back to main and pull. Use when the user types /create-pr, or says to merge the current work.
argument-hint: "[branch-name] [commit message]"
---

# create-pr

Ships whatever is changed in the working tree of this repo
(`vivekmishracoditas/claude_practice_evaluation`) through a pull request,
following the Git workflow in `CLAUDE.md`.

Optional arguments: a branch name and/or a commit message. If not given,
choose them yourself from the changes.

## When to merge

- **The user typed `/create-pr`, or said "merge it" for this work:** that is
  the approval. Run every step, including the merge.
- **You started this on your own** (for example after writing a doc): run
  steps 1–8, then stop. Give the user the PR link and ask for the go-ahead.
  Run steps 9–10 only after they approve.

## Steps

1. **Check what changed.**
   `git status --porcelain`
   - Nothing changed: stop and say so.
   - Only `conversations/*.txt` and/or `CLAUDE.md` changed: **do not open a
     PR.** These ride along with the next PR that changes another file.
     Leave them uncommitted, tell the user, and stop.
   - Never commit `.DS_Store`, `.env`, credentials, or other secrets.

2. **Write this turn's conversation log** if it isn't written yet: the next
   `conversations/N.txt`, in the format in `CLAUDE.md`. Describe the PR and
   merge you are about to do in past tense (as the result of this turn).

3. **Update main, keeping the changes.**
   ```bash
   git switch main          # uncommitted changes come along
   git pull --ff-only origin main
   ```
   If the switch or pull refuses because of local changes:
   `git stash -u`, switch and pull, then `git stash pop`. If `stash pop`
   conflicts, stop and show the user.

4. **Name the branch** `<type>/<short-kebab-description>`, where type is one
   of `feat`, `fix`, `docs`, `chore`, `refactor`, `test`
   (e.g. `docs/architecture-inputs`, `feat/slack-declare`).
   If it already exists locally or on origin, add `-2`, `-3`, ...
   ```bash
   git switch -c <branch>
   ```

5. **Stage the changes by path** (not a blind `git add -A`), then check:
   ```bash
   git add <paths>
   git status --short
   ```

6. **Commit** with a message of **1–2 lines max**, imperative mood, no
   trailers. Example: `Add architecture inputs to PRD`.
   ```bash
   git commit -m "<message>"
   ```

7. **Push.**
   ```bash
   git push -u origin <branch>
   ```

8. **Open the PR** against `main`:
   ```bash
   gh pr create --base main --head <branch> --title "<title>" --body "<body>"
   ```
   Body: a short `## Summary` with one bullet per file or change, then the
   line `🤖 Generated with [Claude Code](https://claude.com/claude-code)`.
   Then bind it in the app (`mcp__ccd_pr__get_status`; `bind_pr` if it isn't
   shown).

9. **Merge** (only with approval, see above). First check it can merge:
   ```bash
   gh pr view <number> --json mergeable,mergeStateStatus
   gh pr merge <number> --merge
   ```
   If it isn't mergeable (conflicts, failing required checks), stop and
   report; do not force it.

10. **Return to main and pull.**
    ```bash
    git switch main
    git pull --ff-only origin main
    ```

11. **Report:** PR link, branch, merge commit, and that local `main` is up
    to date. If a step failed, say which and what state the repo is in.
