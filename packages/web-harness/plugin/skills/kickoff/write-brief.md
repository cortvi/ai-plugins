# Write the brief

`.project/brief.md` holds the business context of the project, nothing technical: the README stays the technical index. Conductor reads it for the quality priorities (visual, performance budgets, SLAs).

## Material

Recommend that the developer attach or paste the client's brief document, or any brief material (emails, a pitch, notes), to work from. Read it all.

If `.project/brief.md` already exists and isn't approved, read it instead and go to Approval.

## Interview

Fill the gaps with the developer in chat, all together. Give each question its best guess from the material, or "not found". Follow up on what stays unclear. Cover the sections of the brief:

| Section | What it holds |
|---|---|
| What | What is being built, in a few sentences |
| Why | The goal behind it: what the client wants to change or achieve |
| For whom | The audience and the users' main tasks |
| Quality priorities | What matters most here: visual standard, performance budgets, SLAs, accessibility beyond the default |
| Constraints | Deadline, budget, legal, brand, existing systems, anything fixed |
| Out of scope | What the project does not include |

Write the answers in the developer's words, not yours. A section the material and the developer can't fill stays as `Not defined yet.`, and goes in the report.

## The file

Write `.project/brief.md`:

```markdown
---
approved-by:
approved:
---

# Brief

## What

## Why

## For whom

## Quality priorities

## Constraints

## Out of scope
```

The frontmatter is flat. `approved-by` is the lead developer's git email, `approved` the date (`YYYY-MM-DD`); both are empty when you write the file.

## Approval

Only the lead developer approves: `leadDeveloper` in `.project/config.json`, matched against the git email the SessionStart hook gave this session. If `leadDeveloper` is empty, ask the developer to name the lead (a one-value edit of the config) before going on.

1. The developer is the lead: show the brief and ask for approval. Only an explicit yes in chat counts. Then fill both fields, the lead's git email and today's date, and commit.
2. The developer is not the lead: commit the brief unapproved, so the lead finds it in the repo, and stop. The lead approves it by running `/kickoff` in their own session.

Run the status command before the commit and stage `status.md` and `coverage.md` when they changed. The commit carries the trailer `Setup: kickoff`, so it may land on the default branch.

## After approval

Any later change to the brief clears both fields and needs the lead developer's approval again. No hook enforces this: Conductor refuses change work while the brief is unapproved.
