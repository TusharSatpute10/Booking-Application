# Icon Steel booking application

Create a booking, then select **Place order** to use some or all of its pending quantity. This button becomes available when a booking has a positive balance. The dashboard updates after each save.

[Read the phase report](REPORT.md)

## Run locally

Use Node.js 22+, Python 3.11 or 3.12, JDK 21 and Microsoft SQL Server 2022 Developer for local development. Install the Database Engine and enable mixed authentication for SQL logins. In SQL Server Configuration Manager enable TCP/IP for your instance, set a fixed TCP port (typically 1433), clear dynamic ports and restart the SQL Server service. Test the SQL login in SSMS using tcp:localhost,1433. Use a setup login allowed to create the database and tables.

Create or update the ignored .env file beside database.py using your SQL Server login. Replace both placeholders. Existing shell variables take priority, so start a fresh PowerShell window if you previously exported MySQL settings.

```dotenv
DB_HOST=localhost
DB_PORT=1433
DB_NAME=IconSteel
DB_USER=your_sql_login
DB_PASSWORD='your_sql_password'
```

From the project folder in PowerShell, skip the first line if you already have a virtual environment.

```powershell
py -3 -m venv .venv
$env:Path = "$PWD\.venv\Scripts;$env:Path"
python -m pip install -r requirements.txt
npm.cmd ci
python database.py init
npm.cmd start
```

Initialization creates missing SQL Server tables and leaves MySQL records untouched. For subsequent sessions activate the virtual environment and run npm.cmd start.

Open http://127.0.0.1:3000. The setup command preserves existing tables. Keep credentials outside Git. A runtime account only needs SELECT and INSERT on the two tables.

## Verify

With the same environment variables and a test login allowed to create and drop databases, run `npm.cmd run build` followed by `npm.cmd test`. The suite runs a local server on port 3131 and creates and removes a uniquely named test database. It checks validation, saved data, competing orders, totals and schema setup.

## How it works

React renders the HTML forms and dashboard with responsive CSS. Node.js serves the page and API, Java validates positive decimal quantities, and Python uses pymssql to read and write SQL Server. Each order uses UPDLOCK and HOLDLOCK to lock its booking until the transaction finishes, so simultaneous requests cannot spend the same balance twice.
