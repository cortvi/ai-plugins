# Approval

For `.project/brief.md` and `.project/harness-fit.md`. Both have flat frontmatter: `approved-by` is one lead developer's git email, `approved` the date (`YYYY-MM-DD`). Both are empty when you write the file.

Only a lead developer approves: any one of the `leadDeveloper` list in `.project/config.json`, matched against the git email the SessionStart hook gave this session. If `leadDeveloper` names nobody (an empty list, or a value that is not a list), ask the developer to name the lead developers (an edit of the config) before going on.

1. The developer is a lead: show the file and ask for approval. Only an explicit yes in chat counts. Then fill both fields, the developer's git email and today's date, and commit.
2. The developer is not a lead: commit the file unapproved, so a lead finds it in the repo, and stop. A lead approves it by running `/kickoff` in their own session.

Stage the file with the records written with it (the stack ADRs and questions). Run the status command before the commit and stage `status.md` and `coverage.md` when they changed. The commit carries the trailer `Setup: kickoff`, so it may land on the default branch.

## After approval

Any later change to the file clears both fields and needs the lead developer's approval again. Conductor refuses change work until the brief and the harness fit are both approved and the config names a tech lead, and a hook prompts on edits outside the setup files until then. An approval doesn't count while `leadDeveloper` names nobody.
