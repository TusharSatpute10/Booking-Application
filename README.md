# Icon Steel booking application

Create a booking, then select **Place order** to use some or all of its pending quantity. This button becomes available when a booking has a positive balance. The dashboard updates after each save.

[Read the phase report](REPORT.md)

## Run locally

Use Node.js 22 or newer, Python 3.11 or newer, JDK 21 and a running Microsoft SQL Server with SQL authentication. Run these commands from the repository root in Bash. Set the host, port and login to match your server. The setup account needs permission to create the database and tables.

```bash
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r requirements.txt
npm ci
export DB_HOST=localhost DB_PORT=1433 DB_NAME=IconSteel
read -rp 'SQL Server login: ' DB_USER
read -rsp 'SQL Server password: ' DB_PASSWORD
export DB_USER DB_PASSWORD
python3 database.py init
npm start
```

Open http://127.0.0.1:3000. The setup command preserves existing tables. Keep credentials outside Git. A runtime account only needs SELECT and INSERT on the two tables.

## Verify

With the same environment variables and a test login allowed to create and drop databases, run `npm run build && npm test`. The suite runs a local server on port 3131 and creates and removes a uniquely named test database. It checks validation, saved data, competing orders, totals and schema setup.

## How it works

React renders the HTML forms and dashboard with responsive CSS. Node.js serves the page and API, Java validates positive decimal quantities, and Python uses pymssql to read and write SQL Server. Each order locks its booking until the transaction finishes, so simultaneous requests cannot spend the same balance twice.
