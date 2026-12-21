# Icon Steel booking application

Create a booking, then select **Place order** to use some or all of its pending quantity. This button becomes available when a booking has a positive balance. The dashboard updates after each save.

[Read the phase report](REPORT.md)

## Run locally

Use Node.js 22+, Python 3.11+, JDK 21 and a running MySQL 8.0 server (8.0.16+ for enforced CHECK constraints). Run in PowerShell from the repository root with a MySQL account allowed to create databases and tables.

```powershell
py -3 -m venv .venv
$env:Path = "$PWD\.venv\Scripts;$env:Path"
python -m pip install -r requirements.txt
npm.cmd ci
$env:DB_HOST = "localhost"
$env:DB_PORT = "3306"
$env:DB_NAME = "IconSteel"
$env:DB_USER = Read-Host "MySQL username"
$env:DB_PASSWORD = [System.Net.NetworkCredential]::new("", (Read-Host "MySQL password" -AsSecureString)).Password
python database.py init
npm.cmd start
```

Initialization creates missing MySQL tables. It does not import data from SQL Server. In a new PowerShell session, repeat the environment settings including Path before starting.

Open http://127.0.0.1:3000. The setup command preserves existing tables. Keep credentials outside Git. A runtime account only needs SELECT and INSERT on the two tables.

## Verify

With the same environment variables and a test login allowed to create and drop databases, run `npm.cmd run build` followed by `npm.cmd test`. The suite runs a local server on port 3131 and creates and removes a uniquely named test database. It checks validation, saved data, competing orders, totals and schema setup.

## How it works

React renders the HTML forms and dashboard with responsive CSS. Node.js serves the page and API, Java validates positive decimal quantities, and Python uses mysql-connector-python to read and write MySQL. Each order locks its booking until the transaction finishes, so simultaneous requests cannot spend the same balance twice.
