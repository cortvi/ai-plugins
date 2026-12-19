# Emoji

The harness uses these emoji in the files it generates (`.project/status.md`, `.project/coverage.md`), in the question records (`.project/questions/`), in its reports and in what Conductor says in chat. Each emoji has one meaning across the repo. The list can be changed or extended, as long as each emoji stays unique in theme and its use stays consistent throughout the repo: change this file and every place that uses an emoji together. In a project this file is at `.claude/skills/web-harness/emoji.md`, the in-repo copy of the plugin.

| Emoji | Meaning |
|---|---|
| 🧭 | Heading: the kickoff, the brief's and the harness fit's approvals (`status.md`) |
| ⏳ | Heading: the questions waiting on humans (`status.md`) |
| 👤 | Heading: the recipient of those questions (`status.md`) |
| 🧩 | Heading: a monorepo package that records affect (`status.md`) |
| 🤔 | Heading: the open assumptions (`status.md`) |
| 📌 | Heading: the decisions (`status.md`) |
| 🔀 | Heading: the out-of-harness changes (`status.md`) |
| 🩺 | Heading: the checks (`status.md`) |
| 🕳️ | Heading: the gaps, the tests known to be missing (`coverage.md`) |
| 📁 | Heading: a folder of test files (`coverage.md`) |
| 🧪 | Heading: a test file (`coverage.md`) |
| 🚨 | A blocking question |
| ↪ | What a question is about (its `ref`), when it is not a file |
| 🟢 | Confidence high, wherever a confidence is stated (question options, Conductor's proposals, decisions and reports) |
| 🟡 | Confidence medium, wherever a confidence is stated (question options, Conductor's proposals, decisions and reports) |
| 🔴 | Confidence low, wherever a confidence is stated (question options, Conductor's proposals, decisions and reports) |
| 📄 | A project file an assumption touches |
| 📦 | The project files a test file imports |
| 📝 | A `todo` test: a case to write later |
| 🔧 | A `fixme` test: known to fail |
| ⏭️ | A skipped test |
| 🎯 | An `only` test |
| ✅ | All checks pass, and nothing else |
| ⚠️ | Any problem |
