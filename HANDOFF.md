# Procurement Monitoring System — Adviser Handoff Guide

## 1. Repository

GitHub repository: `<GITHUB_REPOSITORY_URL>`

Replace the placeholder above with the final repository URL after the repository has been created and pushed successfully.

## 2. Requirements

- Node.js and npm
- MySQL
- LibreOffice installed at `C:\Program Files\LibreOffice\program\soffice.exe` for official PDF generation

## 3. Setup

1. Clone the repository and enter the project directory:

   ```bash
   git clone <GITHUB_REPOSITORY_URL>
   cd procurement-monitoring-system
   ```

2. Install and configure the backend:

   ```bash
   cd backend
   npm install
   ```

   Copy `backend/.env.example` to `backend/.env`, then replace the placeholder database credentials and JWT secret with local values. On Windows Command Prompt:

   ```bat
   copy .env.example .env
   ```

3. Generate the Prisma client:

   ```bash
   npx prisma generate
   ```

4. Restore the provided SQL backup by following section 4 below. For a new empty database without the provided backup, apply the committed migrations instead:

   ```bash
   npx prisma migrate deploy
   ```

5. Start the backend:

   ```bash
   npm run dev
   ```

   The backend uses port `5000` by default.

6. In another terminal, install and start the frontend:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

## 4. Database Restore

The database backup is supplied separately as `procurement_monitoring_database.sql` and must not be committed to Git.

### MySQL command line

Create the target database if it does not exist:

```sql
CREATE DATABASE accounting_monitoring;
```

From the directory containing the backup, import it with:

```bash
mysql -u root -p accounting_monitoring < procurement_monitoring_database.sql
```

Enter the local MySQL password when prompted. Update `backend/.env` so `DATABASE_URL` uses the same database name and credentials.

### phpMyAdmin

1. Open phpMyAdmin and create or select the `accounting_monitoring` database.
2. Select the **Import** tab.
3. Choose `procurement_monitoring_database.sql`.
4. Keep the SQL format selected and start the import.
5. Confirm that the tables and data appear after the import completes.

## 5. Important Notes

- Never commit `.env` files or expose database and JWT secrets.
- Send the `.sql` database backup separately from the GitHub repository.
- Official PDF generation requires LibreOffice at the Windows path listed above.
- Imported monitoring-workbook records may use one summary item when detailed item rows are unavailable.
- The frontend currently connects to the backend API at `http://localhost:5000/api`.

## 6. Main Features

- Dashboard monitoring
- Purchase Request records
- RIS, IAR, PCV, and Official Receipt tracking
- Excel import from the client master monitoring workbook
- Bulk deletion of Purchase Requests
- Official XLSX downloads
- Official PDF downloads
- Completed Documents dashboard KPI
