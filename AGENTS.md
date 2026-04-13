# Agent Instructions (AGENTS.md)

This project uses **Get Shit Done (GSD)** and **Ralph** agentic frameworks.

## Frameworks Overview

### 1. Get Shit Done (GSD)
GSD is for multi-phase software projects. It uses a structured lifecycle: **Discuss → Plan → Execute → Verify → Ship**.
- **Commands**: Use `/gsd:help` (conceptually as skills) to see available actions.
- **Workflow**: Create a project with `/gsd:new-project`, then follow the roadmap.
- **Context**: Managed via the `.planning/` directory.

### 2. Ralph
Ralph is an autonomous iteration loop. It runs repeatedly until all requirements in `prd.json` are complete.
- **Core Loop**: `./scripts/ralph/ralph.sh`
- **Mechanism**: Reads `prd.json`, picks the highest priority story, implements it, updates `progress.txt`, and commits.
- **Learning**: `progress.txt` contains a `## Codebase Patterns` section that MUST be read before every iteration.

---

## Combined Strategy

1. **New Projects/Features**: Use GSD for the big picture (Roadmap, Phases).
2. **Autonomous Execution**: Use Ralph for the actual coding of individual stories/phases.
3. **Context Persistence**: Both systems use `AGENTS.md` and `progress.txt` for cross-iteration memory.

### Agent Workflow for Ralph Loop:
1. Read `prd.json`.
2. check `progress.txt` for patterns.
3. Implement 1 story.
4. Update `prd.json` and `progress.txt`.
5. Commit changes.

### Learning & Patterns:
If you discover a reusable pattern, add it to `progress.txt` under `## Codebase Patterns`.

## Important Rules:
- Commit often with descriptive messages.
- Always run tests/checks before committing.
- Keep the system green.
- If context window usage is high, summarize and start fresh.
