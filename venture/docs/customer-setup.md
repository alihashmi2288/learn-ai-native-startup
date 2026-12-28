# Customer Setup, Approval & Update Walkthrough — ScopeBrim (`venture/docs/customer-setup.md`)

> **Status:** Draft ready for first live staging walkthrough (`[PENDING live staging run with pilot or synthetic company]`).

## 1. Install (4 Routes)
- **Claude Plugin:** Install `scopebrim` (`v0.1.0`) from `venture/plugin/`.
- **Claude Connector Directory / ChatGPT Apps:** Select ScopeBrim once listed (`[PENDING approval]`).
- **Direct URL Install:** Add `https://api.scopebrim.example/mcp` directly in your MCP client.

## 2. Administrator Organization Approval
1. The agency **`owner`** signs into ScopeBrim (Better Auth organization).
2. Owner reviews allowed roles/users under **Connection Rules** (`SkillsOverMcpRegistry`).
3. Owner confirms an active plan on ScopeBrim's external payment page (**never in chat**).

## 3. First Job
- Member runs `/proposal-status` (read-only) then `/triage-brief` (paid check runs on server).
- Unpaid workspaces stay read-only and receive the external payment URL.

## 4. Updates (`v0.1.0` → `v0.1.1+`)
- Server-side tools, skills, and screens update automatically for remote `/mcp` clients (zero reinstall!).
- Plugin updates bump `version` in `plugin.json` + `CHANGELOG.md`. If any customer hits an update error during walkthrough, **fix and re-run the update walkthrough** before directory submission!
