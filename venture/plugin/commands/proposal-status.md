---
description: Show current proposal statuses and active background jobs for your signed-in workspace (read-only).
---

Call `list_proposals` (or `show_dashboard` with `status_board` + `action_list`) on the `scopebrim` connector for the signed-in workspace only. Return a concise status summary and links to review any awaiting proposal. Never ask for or accept a `company_id` argument.
