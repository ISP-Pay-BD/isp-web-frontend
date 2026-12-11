# Permission v2 (pointer)

The plan and task tracker live in the backend repo:
- /Users/bluebayit/Documents/GitHub/isppaybd_rust/docs/permission-v2/PLAN.md
- /Users/bluebayit/Documents/GitHub/isppaybd_rust/docs/permission-v2/TRACKER.md

Rule: everything is gated by permission codes (`Module.Action`) from `GET /v1/me/access`; never by role.
