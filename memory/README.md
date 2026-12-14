# Project memory

This folder holds the project memory that agents and humans share. Git tracks
it, so every change is reviewed in a commit.

## Files

| File | Purpose | Update rule |
| --- | --- | --- |
| `progress.md` | Current state, next steps, open questions | Replace the state section each session. Keep it under 100 lines. |
| `decisions.md` | Dated log of decisions (ADR-style) | Append only. Supersede an old decision with a new entry. Never edit or delete past entries. |
| `glossary.md` | Project terms and their meanings | Add terms as they come up. Correct wrong entries in place. |
| `plans/*.md` | Multi-task implementation plans | Written when a plan is approved. Update the status line as tasks finish. Link the ADR that approved it. |

## Session protocol

1. At session start, read `AGENTS.md`, then `progress.md`, then the newest
   entries in `decisions.md`.
2. Do the work. Record each new decision in `decisions.md` with the date,
   context, decision, and consequences.
3. At session end, update `progress.md` with what changed, what is blocked,
   and the next step.

## Rules

- Keep entries short and factual. Link to files instead of copying them.
- Never store secrets, API keys, passwords, or personal data in these files.
- Memory is context, not configuration. Rules that must always hold belong
  in `AGENTS.md`.
