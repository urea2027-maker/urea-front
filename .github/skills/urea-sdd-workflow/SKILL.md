---
name: urea-sdd-workflow
description: Drive Spec-Driven Development with GitHub Spec Kit in a Urea project (constitution, specify, clarify, plan, tasks, implement). Use before building any new feature or when a requirement changes.
---

# Spec-Driven Development (Spec Kit)

Spec Kit lives in `.specify/` and its agent skills in `.github/skills/speckit-*`. The project's
rules are in `.specify/memory/constitution.md`; read them first.

## Flow for a new feature

1. `/speckit-specify <what and why, not how>`: creates `specs/NNN-name/spec.md` (user stories with priorities, acceptance scenarios, FR-xxx requirements, success criteria).
2. `/speckit-clarify` (optional): resolves `[NEEDS CLARIFICATION]` markers. **Ask the user; do not guess.**
3. `/speckit-plan`: technical decisions, structure, constitution check → `plan.md` (+ `contracts/`, `data-model.md` when needed).
4. `/speckit-tasks`: ordered tasks grouped by user story → `tasks.md`.
5. `/speckit-analyze` (optional): consistency check between spec, plan and tasks.
6. `/speckit-implement`: execute tasks, ticking them off; every task ends with tests passing.

## Rules

- No code without a requirement in a spec; if behavior changes, update the spec first.
- Specs describe behavior and outcomes, not libraries. Technology choices go in the plan.
- Each user story must be independently testable and deliverable.
- Keep specs in `specs/`, one folder per feature, numbered sequentially (`001-login`, `002-...`).
- Do not commit or push on behalf of the team; leave changes in the working tree for review.
- Update the constitution only through a PR with a version bump and a reason.

## Updating Spec Kit

```bash
uvx --from git+https://github.com/github/spec-kit.git specify init --here --force --integration copilot --script ps
```

Review the diff afterwards (`git diff`): `--force` can overwrite templates and the constitution.

## Example

`specs/001-login/` is the reference for how a finished spec, plan, contract and tasks look.
