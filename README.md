# FraudShield: Digital Wallet & Fraud Investigation Console

FraudShield is a full-stack FinTech and Security application engineered to simulate a modern digital wallet alongside an automated real-time fraud detection engine and an investigator console.

---

## 🏛️ Architecture & Tech Stack

### 1. Frontend
- **Framework:** React 19 + Vite (TypeScript)
- **Styling:** Tailwind CSS v4, Lucide React icons
- **State & Routing:** Context API (`AuthContext`), React Router v7 (`react-router-dom`)
- **HTTP Client:** Axios with JWT token interceptors

### 2. Backend
- **Runtime:** Node.js (ESM)
- **Server:** Express.js RESTful API
- **Security:** bcryptjs (password hashing), jsonwebtoken (JWT auth & RBAC), CORS
- **Database:** MongoDB Atlas / Mongoose (with automated fallback to `mongodb-memory-server` for instant local testing)

---

## 🗄️ MongoDB Collections (Data Model)

1. **`User`** (`_id`, `fullName`, `email`, `passwordHash`, `role`, `status`, `createdAt`)
   - Roles: `customer`, `analyst`, `admin`
2. **`Wallet`** (`_id`, `userId`, `currency`, `balance`, `accountNumber`, `isFrozen`, `updatedAt`)
   - Manages simulated balances with atomic balance updates.
3. **`Transaction`** (`_id`, `senderWalletId`, `receiverWalletId`, `senderUserId`, `receiverUserId`, `amount`, `type`, `status`, `reference`, `createdAt`)
   - Statuses: `completed`, `flagged`, `rejected`
4. **`Alert`** (`_id`, `transactionId`, `userId`, `severity`, `ruleTriggered`, `description`, `status`, `createdAt`)
   - Severities: `low`, `medium`, `high`, `critical`
5. **`InvestigationCase`** (`_id`, `caseNumber`, `targetUserId`, `assignedTo`, `status`, `priority`, `alerts`, `notes`, `outcome`, `createdAt`)
   - Statuses: `open`, `under_review`, `resolved`, `escalated`
   - Outcomes: `pending`, `cleared`, `account_locked`, `false_positive`
6. **`AuditLog`** (`_id`, `actorId`, `actorRole`, `action`, `targetEntity`, `targetId`, `ipAddress`, `metadata`, `timestamp`)
   - Immutable security trail.

---

## 🛡️ Rule-Based Fraud Detection Engine

When a customer executes a transfer (`POST /api/transfers`), the system executes a real-time policy evaluation:
1. **High Value Threshold:** Transfers $\ge$ $10,000 trigger a `CRITICAL` severity alert (`HIGH_VALUE_THRESHOLD`). Transfers $\ge$ $5,000 trigger an `ELEVATED_AMOUNT` alert.
2. **Velocity Spike Check:** Checks if sender completed $> 3$ transfers within the last 60 seconds (`RAPID_VELOCITY` alert).
3. **Account Enforcement:** If sender wallet is flagged as `isFrozen: true`, transfers are rejected immediately.
4. **Automated Case Generation:** Automatically spawns a tracked investigation dossier (`CASE-XXXXXX`) with linked alerts and audit logging.

---

## 🚀 REST API Endpoints

### Authentication
- `POST /api/auth/register` - Create customer, analyst, or admin account.
- `POST /api/auth/login` - Authenticate and receive JWT.
- `GET /api/auth/me` - Fetch profile & wallet details.

### Wallet & Transfers
- `GET /api/wallets/me` - Retrieve current customer wallet balance and status.
- `POST /api/wallets/deposit` - Deposit simulated funds into wallet.
- `POST /api/transfers` - Execute transfer (atomic debit/credit + rule evaluation).
- `GET /api/transactions/me` - Customer transaction ledger with search & pagination.
- `GET /api/transactions` - All system transactions (Analyst & Admin only).

### Alerts & Investigation Cases (Analyst / Admin)
- `GET /api/alerts` - Query flagged alerts with severity filters.
- `PATCH /api/alerts/:id` - Dismiss or reclassify alert.
- `GET /api/cases` - Investigation queue.
- `POST /api/cases` - Open new investigation case.
- `GET /api/cases/:id` - Complete case dossier with linked alerts & note logs.
- `PATCH /api/cases/:id` - Update status or outcome (e.g., `account_locked`).
- `POST /api/cases/:id/notes` - Append analyst findings note.

### Administration (Admin only)
- `GET /api/admin/users` - User directory with wallet balances and frozen states.
- `PATCH /api/admin/users/:id/status` - Freeze/unfreeze wallets or suspend accounts.
- `GET /api/admin/audit-logs` - Immutable system audit logs.
- `GET /api/admin/analytics/kpis` - Risk KPIs, flagged percentage, and flagged volume.

---

## 🔑 Demo Accounts (Pre-configured)

Use the 1-Click Quick Login buttons on `/login` or enter:

| Role | Email | Password |
|---|---|---|
| **Customer** | `customer@fraudshield.demo` | `Password123!` |
| **Analyst** | `analyst@fraudshield.demo` | `Password123!` |
| **Admin** | `admin@fraudshield.demo` | `Password123!` |

---

## 💻 How to Run Locally

### 1. Start the Backend API Server
```bash
cd server
npm install
npm run seed     # Seeds demo users, wallets, alerts, and cases
npm run dev      # Runs Express API on http://localhost:5000
```
*(Note: If `MONGO_URI` is omitted in `server/.env`, the server automatically starts an in-memory MongoDB instance).*

### 2. Start the Frontend Client
```bash
# In the repository root
npm install
npm run dev      # Runs Vite on http://localhost:5173
```
Open [http://localhost:5173](http://localhost:5173) in your browser.
