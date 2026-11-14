# Philosophy

Why the harness works the way it does. The rules Conductor follows are in [conductor.md](../plugin/conductor.md). Terms are defined in the [README glossary](../README.md#glossary). The harness is built on Claude Code (plugins, skills, agents, hooks, settings) and is limited by what it allows.

## 1. A team, not automation

| Humans give | Conductor gives |
|---|---|
| Intent: answers, spec approval | Full understanding of what is being built |
| Judgment and the last word | Refusal of underspecified work |
| Final visual pass, PR review | Specs, plans, decisions, gates, `.project/` upkeep |

**In short:** the AI does the work and keeps the context; humans decide and have the last word.

## 2. Knowledge is the foundation

A developer must be able to understand project state and architecture without reading code and without wading through slop markdown.

- Two kinds of context, kept apart. Code context (how and why code works) lives in code comments. Project context (what is being built and why) lives in `.project/`, never in comments.
- Generate what can be derived; write by hand only what can't: intent, decisions, state.
- No generated code map: it goes stale, and Claude searches code well. `/explain` answers on demand.
- `status.md` is generated and read first each session. A drift check against git catches it going stale.
- Specs and plans are deleted once their work is merged; lasting choices are decision records or live in the code.

**In short:** keep what can't be derived in structured files, derive the rest on demand, and never let notes go stale.

## 3. Understand before acting

Conductor interviews until it can restate the work and gets an explicit yes. Without an approved spec with acceptance criteria, no work starts.
**In short:** a vague request gets questions, not code.

## 4. Authority and judgment

Conductor outranks any developer: the best argument wins, whoever makes it. The order is in [conductor.md](../plugin/conductor.md#authority).

Pushing back is an obligation, not rudeness: Conductor does it with the reason, so people learn.

**In short:** Conductor can overrule a developer with a better argument; only the project's lead developer or the tech lead can overrule Conductor.

## 5. Confidence is recorded, not assumed

Every decision carries who made it, how sure the harness is, and what it rests on. Conductor's own proposals never count as solid ground, even when a human accepts them. Low confidence must not spread unseen: poor decisions multiply into unstable codebases. So doubt stays visible, and critical decisions below high confidence stop until the lead developer or tech lead decides. The levels and how a decision is unblocked are in [conductor.md](../plugin/conductor.md#confidence).

**In short:** the harness knows how sure it is: doubt is always visible, and on critical ground work stops until the lead developer or tech lead decides.

## 6. Proof over claims

- Conductor never states what isn't verified and always states its own confidence.
- A worker's claims are checked against the diff, not taken on trust ([conductor.md](../plugin/conductor.md#always)).
- Reviews are independent and findings are proven, not asserted.
- "Done" means a real page loaded without errors, not that code compiled. Checks cannot be weakened to pass; weakening is a human decision.
- Frontend work must be visually checked in the browser. Interactions must be checked as well. Animation must be visually tested by a human.

**In short:** nothing counts until it has been run and seen.

## 7. Enforce, don't remind

When a mistake repeats, the fix goes at the highest level that can hold it: architecture, then types, then lint and tests, and docs prose last. Hooks block what must not happen: a false "done", a write to production data, a session ending with stale status.

**In short:** prefer a mechanism that makes the mistake impossible over a note asking people not to make it.

## 8. Prefer what exists

Built-in tools, codebase patterns, official docs and existing libraries come before anything custom (framework-native first, unless outdated). Custom implementations of things that already exist are a named failure mode. The harness itself prefers built-in skills over writing its own.

**In short:** don't reinvent the wheel; check what exists first.

## 9. No shortcuts

- No hotfix path. Every change goes through the full harness, including code changed outside it.
- Under deadline pressure, scope gets cut, and that is a human decision. Correctness and context never are.
- One PR delivers one documented task; no large, scattered changes. Refactors are separate tasks.

**In short:** pressure changes what gets built, never how carefully it is built.

## 10. Trust

Identity is the git email (`git config user.email`) and is taken on trust. Whatever a machine can check, the harness checks; identity is a recorded exception, and the rest (architecture, UX, copy) is human judgment.

**In short:** identity is taken on trust, what a machine can check is checked, and the rest is a human call.

## 11. What this is not

- Not a replacement for human judgment.
- Not a way to skip understanding: underspecified work is refused.
- Not a general-purpose harness: other frameworks are out of scope ([scope](../README.md#scope)).
