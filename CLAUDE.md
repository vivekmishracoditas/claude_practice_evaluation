# claude_practice_evaluation

## Conversation log (always do this)

Every exchange with the user is recorded in `conversations/` at the root
of this repo (`/Users/coditas-p/Desktop/AIPractice/conversations/`), one
file per exchange, numbered in order: `1.txt`, `2.txt`, `3.txt`, ...

At the end of every turn:

1. Find the highest existing number in `conversations/` and write the
   next one (`N+1.txt`). Never overwrite or renumber an existing file.
2. Use this format:

   ```
   =====================================================================
   Conversation N
   Date: YYYY-MM-DD
   Topic: <short topic>
   =====================================================================

   USER:
   <the user's message, verbatim>

   CLAUDE:
   <a faithful summary of the reply: what was done, actions/commands
   taken, results, and anything left open>
   ```

3. Never give it a pull request of its own. If the turn changes other
   files, include it in that turn's pull request. Otherwise leave it
   uncommitted on `main`; it ships with the next pull request that
   changes another file. In a turn that only merges a PR, add the log to
   the PR being merged. Never push it directly to `main`.

This applies even when the session's working directory is a subfolder
(for example `dabba_food_project/`, which is a separate repo with its own
`conversations/` folder - do not mix the two logs).

## Git workflow (always do this)

- Never push directly to `main`.
- For each change, create a branch with a descriptive name (for example
  `docs/incident-prd`, `feat/slack-declare`, `fix/timeline-order`).
- Commit messages are short: 1-2 lines max.
- Push the branch and open a pull request against `main`.
- Conversation logs and changes to this `CLAUDE.md` never get a pull
  request of their own: they wait, uncommitted on `main`, and go into the
  next pull request that changes any other file.
- Merge the pull request only after the user explicitly says to merge it,
  or when the user runs `/create-pr`.
- Follow the steps in the `create-pr` skill
  (`.claude/skills/create-pr/SKILL.md`): branch from latest `main`,
  commit, push, open the PR, merge, switch back to `main` and pull.
