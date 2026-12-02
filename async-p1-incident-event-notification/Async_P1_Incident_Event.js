# P1 Critical Incident Alerting — Event Registry, Async Business Rule & Notification (`incident`)

## Business Problem
When a Priority 1 (Critical) Incident is logged, rapid alerting to the responsible Assignment Group and Assigned Technician is critical to meet Major Incident SLAs—without slowing down the initial record save for the Service Desk agent.

## Solution Architecture
Implemented a decoupled, three-part **Event-Driven Notification** pattern on the `incident` table using the Event Registry, an Async Insert Business Rule, and an Event-Triggered Email Notification.

### 1. Event Registry (`sysevent_register`)
- **Event Name:** `incident.p1.inserted`
- **Table:** Incident (`incident`)
- **Fired by:** `LAB_Async_P1_Incident_Event` Business Rule

### 2. Business Rule (`sys_script`)
- **Name:** `LAB_Async_P1_Incident_Event`
- **Table:** Incident (`incident`)
- **When:** `async` (`Insert` checked) | **Order:** `100`
- **Filter Condition:** `Priority` is `1 - Critical`

### 3. Notification (`sysevent_email_action`)
- **Table:** Incident (`incident`)
- **Send when:** `Event is fired` (`incident.p1.inserted`)
- **Who will receive:** `Event parm 1 contains recipient` (Assignment Group) and `Event parm 2 contains recipient` (Assigned To)

### Key Engineering Decisions
- **Why Event-Driven (`gs.eventQueue`) + Async?** Keeps notification generation off the user's synchronous save transaction, provides an audit trail in `sysevent.list`, and allows dynamic recipient routing via `parm1` and `parm2`.
- **Clean `.getValue()` Parameters:** Passed `current.getValue('assignment_group')` and `current.getValue('assigned_to')` so the event queue receives clean `sys_id` strings rather than raw `GlideElement` objects.

## Verification (PDI Test)
1. Created a test `incident` with `Impact = 1 - High`, `Urgency = 1 - High` (`Priority = 1 - Critical`), and an `Assignment group` populated.
2. Verified in **System Logs > Events (`sysevent.list`)** that `incident.p1.inserted` fired and moved to `processed` with `parm1`/`parm2` populated.
3. Verified in **System Logs > Emails (`sys_email.list`)** that the P1 Notification email record generated cleanly.
