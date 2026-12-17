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

3. Commit it with the turn's other changes (or on its own) and push to
   `origin main`, so the log on GitHub stays current.

This applies even when the session's working directory is a subfolder
(for example `dabba_food_project/`, which is a separate repo with its own
`conversations/` folder - do not mix the two logs).
