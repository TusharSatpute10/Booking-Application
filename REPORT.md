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

## Phase 3 · Passed

The order form shows pending bookings and fills in the party, item and balance. Chromium blocked 101 against 100 and showed 60 remaining after ordering 40. The four automated tests passed. Two simultaneous orders for the last 60 produced one success and one rejection. No quantity remained, and the remarks were saved.

## Phase 4 · Passed

The three cards and both tables updated after each save. With two bookings and three orders, the dashboard showed 1,350.125 booked, 350.125 ordered and 1,000 pending. The browser showed Pending, Partial and Completed at the right stages. A completed booking disappeared from the order dropdown. Reloading preserved the data.

Chromium checks passed at 1,280 and 390 pixels wide. On a phone each row stacks with field labels. All five automated SQL Server and API tests passed.

## Implementation choices

The PDF specifies positive quantities without a unit or precision. The app uses up to 15 whole digits and three decimal places. SQL Server assigns IDs on save, starting at BK-101 and OR-101. Browser checks used a separate database, so the application starts empty.
