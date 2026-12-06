# Approval

For `.project/brief.md` and `.project/harness-remodel.md`. Both have flat frontmatter: `approved-by` is the lead developer's git email, `approved` the date (`YYYY-MM-DD`). Both are empty when you write the file.

Only the lead developer approves: `leadDeveloper` in `.project/config.json`, matched against the git email the SessionStart hook gave this session. If `leadDeveloper` is empty, ask the developer to name the lead (a one-value edit of the config) before going on.

1. The developer is the lead: show the file and ask for approval. Only an explicit yes in chat counts. Then fill both fields, the lead's git email and today's date, and commit.
2. The developer is not the lead: commit the file unapproved, so the lead finds it in the repo, and stop. The lead approves it by running `/kickoff` in their own session.

Stage the file with the records written with it (the stack ADRs and questions). Run the status command before the commit and stage `status.md` and `coverage.md` when they changed. The commit carries the trailer `Setup: kickoff`, so it may land on the default branch.

## After approval

Any later change to the file clears both fields and needs the lead developer's approval again. Conductor refuses change work until the brief and the harness remodel are both approved and the config names a tech lead, and a hook prompts on edits outside the setup files until then. An approval doesn't count while `leadDeveloper` is empty.
