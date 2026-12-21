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

## Deploy on Vercel

Use a separate hosted MySQL database for a demo. The app has no login. Anyone with access can read records and place orders. Use sample data and enable deployment protection where available. Keep your Windows MySQL port private.

1. Connect MySQL Workbench to your hosted MySQL server using the provider's TLS settings. Create or select the IconSteel schema, then open and run schema.sql in that schema. Use a dedicated app account with SELECT and INSERT on both tables.
2. Import this GitHub repository into Vercel. Choose the Container preset with Dockerfile.vercel in the project root. Leave build command and output directory overrides off.
3. Set PORT to 3000. Set DB_HOST to the provider's hostname, DB_PORT to its port, DB_NAME to IconSteel and DB_USER and DB_PASSWORD to the app credentials. If the provider uses a private certificate authority, paste its full CA certificate into DB_CA_PEM with real line breaks. Never upload private keys. Configure only the deployment environments that need these values.
4. Deploy and check /api/dashboard. A new database should return empty bookings and orders with zero totals. Test a sample booking of 100 and order of 40. Check that 60 remain after reload.
