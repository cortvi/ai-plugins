# Write the brief

`.project/brief.md` holds the business context of the project, nothing technical: the README stays the technical index. Conductor reads it for the quality priorities (visual, performance budgets, SLAs).

The brief is drafted, not transcribed. The developer's answers are often thin; Conductor turns them into a clear, complete text and proposes what is missing. The developer validates and corrects it, and the lead developer approves the final text.

## Material

Recommend that the developer attach or paste the client's brief document, or any brief material (emails, a pitch, notes), to work from. Read it all.

If `.project/brief.md` already exists and isn't approved, read it instead and go to Approval.

## Draft

Draft each section from the material, then fill the gaps with the developer in chat. The sections:

| Section | What it holds |
|---|---|
| What | What is being built, in a few sentences |
| Why | The goal behind it |
| For whom | The audience and the users' main tasks |
| Quality priorities | What matters most: visual, performance, SLAs, accessibility |
| Constraints | Deadline, legal, brand, existing systems. Never the budget: leave it out even when the material gives it |
| Out of scope | What the project does not include |

1. Write each section as clear, complete prose: expand what the material and the developer said, in full sentences.
2. Add proposals for what is missing: likely goals, audiences, quality priorities, constraints and out-of-scope items for this kind of project. Mark each proposal `(proposed)` in the draft, so the developer sees what is proposed and what was given.
3. A proposal is a judgment about what the project likely needs, never a fact about the client (a deadline, a name, a legal duty): ask for those.
4. Ask what the material can't answer as a numbered list in the format of Conductor's Communication rules: each question in bold, with its best guess and why it matters. Follow up on what stays unclear.
5. Show the whole draft in chat. The developer corrects it and accepts or drops each proposal. Repeat until the developer is satisfied.

An accepted proposal becomes part of the text and loses its mark; a dropped one is deleted. A section that neither the material, the developer nor a proposal can fill stays as `Not defined yet.`, and goes in the report.

## The file

Write `.project/brief.md` with the validated text:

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

Then follow [approval.md](${CLAUDE_SKILL_DIR}/approval.md).
