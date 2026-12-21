# Icon Steel phase report

The scope comes from both pages of task.pdf. Each phase has a check before the next one starts.

| Phase | Work | Check |
| --- | --- | --- |
| 1 | Set up SQL Server and the three backend languages | Create the tables twice safely and reject invalid quantities |
| 2 | Save a booking with its own ID | Check required fields, today’s date and saved data |
| 3 | Place orders against available bookings | Try partial, excessive, concurrent and final orders |
| 4 | Show totals, bookings and orders | Verify both tables and totals through the browser on desktop and mobile |

## Phase 1 · Passed

SQL Server 2022 created both tables and their relationship. Running setup again preserved them. The JavaScript server and Java validator rejected zero, negative, blank and over-precision quantities. Both automated checks passed.

## Phase 2 · Passed

The form fills in today’s date and assigns an ID on save. Chromium blocked missing fields and confirmed BK-101. Three automated tests passed, including checks for distinct IDs and saved party, material, date and decimal quantity.
