# FraudShield — Project Documentation & Engineering Changelog

**Project:** PROJECT 04 | FraudShield (Digital Wallet & Fraud Investigation Console)  
**Industry / Domain:** FinTech / Security  
**Last Updated:** November 25, 2026  
**Status:** Operational (Frontend + Backend + Database + Role-Based Consoles)

---

## 1. System Architecture & Capabilities Overview

FraudShield is a full-stack digital wallet and automated fraud detection platform with server-enforced Role-Based Access Control (RBAC) across three distinct user roles:

1. **Customer**:
   - Manages personal simulated digital wallet (`balance`, `accountNumber`).
   - Initiates instant transfers to counterparties with pre-transaction confirmation dialogues.
   - Views immediate transaction outcome dialogues (Success checkmark or Red cross failure alert).
   - Monitors an immutable transaction history ledger with search by reference and status filters.
2. **Analyst**:
   - Monitors real-time KPI metrics (Total alerts, open cases, system-wide flagged transaction rate %, flagged capital volume).
   - Reviews raw rule alerts and active investigation case dossiers (`CASE-XXXXXX`).
   - Appends chronological investigation notes and updates statuses (`open`, `under_review`, `resolved`, `escalated`).
   - Enforces resolution outcomes (`cleared`, `false_positive`, `account_locked`).
3. **Admin**:
   - Manages global user directory and system accounts (Activate/Suspend accounts, Freeze/Unfreeze wallets).
   - Holds exclusive permissions to credit simulated balance to user wallets.
   - Monitors immutable system-wide security audit log trail.
   - Inspects the dedicated **Customer Intelligence & Demographics** portal (total customers, daily onboarded customers, regional breakdown charts, and fraud-flagged customer exposure).

---

## 2. Technical Stack & File Directory Structure

### Backend (`/server`)
- **Runtime & Framework:** Node.js (ESM), Express.js
- **Database & Modeling:** MongoDB / Mongoose with automated in-memory fallback (`mongodb-memory-server`)
- **Security & RBAC:** bcryptjs (password hashing), jsonwebtoken (JWT token authentication & route guards), CORS
- **Directory Breakdown:**
  - `server/src/models/`: `User.js`, `Wallet.js`, `Transaction.js`, `Alert.js`, `InvestigationCase.js`, `AuditLog.js`
  - `server/src/controllers/`: `authController.js`, `walletController.js`, `transactionController.js`, `alertController.js`, `caseController.js`, `adminController.js`
  - `server/src/routes/`: `authRoutes.js`, `walletRoutes.js`, `transactionRoutes.js`, `alertRoutes.js`, `caseRoutes.js`, `adminRoutes.js`
  - `server/src/services/`: `fraudEngine.js` (rule evaluation & auto case spawning), `auditService.js` (audit logging)
  - `server/src/seed.js`: Database seeding script for demo accounts

### Frontend (`/src`)
- **Runtime & Bundler:** React 19, Vite, TypeScript
- **Styling:** Tailwind CSS v4, Lucide React icons
- **State & Communication:** `AuthContext.tsx` (token & session management), Axios instance with auth interceptors (`api.ts`)
- **Component Architecture:**
  - `src/components/Navbar.tsx`: Role-aware compact header navigation
  - `src/components/ProtectedRoute.tsx`: Route access guards enforcing role boundaries
  - `src/components/dialogs/`: `TransferConfirmModal.tsx`, `TransferResultModal.tsx`
  - `src/components/wallet/`: `WalletBalanceCard.tsx`, `TransferFormCard.tsx`, `TransactionLedger.tsx`
  - `src/components/analyst/`: `AnalystKpiStrip.tsx`, `CaseAndAlertQueue.tsx`, `CaseDossier.tsx`
  - `src/components/admin/`: `UserDirectoryTable.tsx`, `AuditLogTable.tsx`, `CustomerKpiCards.tsx`, `RegionDistributionChart.tsx`, `CustomerDataTable.tsx`
  - `src/pages/`: `LoginPage.tsx`, `RegisterPage.tsx`, `CustomerDashboard.tsx`, `AnalystDashboard.tsx`, `AdminDashboard.tsx`, `CustomerAnalyticsPage.tsx`

---

## 3. Incident History, Errors Encountered & Exact Resolutions

Below is the complete audit of errors encountered during development, the root causes identified, and the exact files and lines modified to resolve them:

---

### Incident 1: Unused Variable Errors During Production TypeScript Compilation
- **Error Observed:**
  ```text
  error TS6133: 'ShieldAlert' is declared but its value is never read.
  error TS6133: 'Lock' is declared but its value is never read.
  error TS6133: 'setLoading' is declared but its value is never read.
  ```
- **Root Cause:**
  Vite/TypeScript compiler (`tsc -b`) enforces strict no-unused-locals checks. Several Lucide icons and local state variables imported or drafted in dashboard prototypes were left unused.
- **Resolution:**
  - Cleaned unused imports in `src/components/Navbar.tsx` (lines 4-5)
  - Cleaned unused icon imports in `src/pages/AdminDashboard.tsx` (lines 3-5)
  - Removed dead declarations in `src/pages/AnalystDashboard.tsx` (lines 3-15) and ensured `setLoading` had a corresponding consumer in the fetch hook and UI loading guard (lines 130-135).

---

### Incident 2: "Yes, Transfer" Button Overflow in Confirmation Modal
- **Error Observed:**
  In the pre-transfer confirmation modal, the primary confirmation button ("Yes, Transfer") was pushed out of the right boundary of the dialogue card on standard viewport widths.
- **Root Cause:**
  The button container inside the modal lacked a disciplined flexbox layout with equal flex basis. Buttons with long text strings overflowed when wrapped in standard inline blocks without flex shrink/grow constraints.
- **Resolution:**
  - Extracted the dialogue logic into a dedicated component: `src/components/dialogs/TransferConfirmModal.tsx`.
  - At line 59: Structured the container with `flex flex-row items-center gap-3 pt-2`.
  - At lines 60-78: Configured both `Cancel` and `Yes, Transfer` buttons with `flex-1 w-full h-9`, guaranteeing equal 50% split within the dialog padding.

---

### Incident 3: Blank White Screen on Application Root & Routes (`http://localhost:5173`)
- **Error Observed:**
  Navigating to `http://localhost:5173/`, `/customer`, or `/register` produced a blank white screen with no React component mounted into `#root`.
- **Root Cause:**
  1. `src/context/AuthContext.tsx` contained an uncaught token refresh failure mode. When an expired token was in `localStorage` and the backend was restarting, `api.get("/auth/me")` failed. The `catch` block invoked `logout()`, but `isLoading` remained `true`.
  2. Because `isLoading` was never flipped to `false`, `ProtectedRoute.tsx` (lines 13-19) was permanently stuck returning a loading spinner or an unmounted screen.
  3. Non-standard Tailwind v4 class `backdrop-blur-xs` was used on modal overlays.
- **Resolution:**
  - File modified: `src/context/AuthContext.tsx` (lines 42-57).
  - Added an unconditional `finally { setIsLoading(false); }` and ensured `logout()` explicitly sets `setIsLoading(false);` (line 94).
  - File modified: `src/components/dialogs/TransferConfirmModal.tsx` (line 26) & `TransferResultModal.tsx` (line 27) — converted `backdrop-blur-xs` to the valid utility `backdrop-blur-sm`.

---

### Incident 4: TypeScript Interface Runtime Export Error (`Wallet`)
- **Error Observed:**
  ```text
  Uncaught SyntaxError: The requested module '/src/context/AuthContext.tsx' does not provide an export named 'Wallet' (at WalletBalanceCard.tsx:2:10)
  ```
- **Root Cause:**
  In `src/context/AuthContext.tsx`, `Wallet` is declared as a TypeScript `interface`:
  ```ts
  export interface Wallet { ... }
  ```
  In `src/components/wallet/WalletBalanceCard.tsx`, it was imported as a runtime JavaScript variable:
  ```ts
  import { Wallet } from "@/context/AuthContext";
  ```
  Because TypeScript interfaces are erased during Vite's ES module compilation, the browser looked for a runtime object export named `Wallet` and crashed the script execution.
- **Resolution:**
  - File modified: `src/components/wallet/WalletBalanceCard.tsx` (line 2).
  - Changed to an explicit type-only import:
    ```tsx
    import type { Wallet } from "@/context/AuthContext";
    ```

---

### Incident 5: TypeScript Interface Runtime Export Error (`CustomerRow` & `RegionData`)
- **Error Observed:**
  ```text
  Uncaught SyntaxError: The requested module '/src/components/admin/CustomerDataTable.tsx' does not provide an export named 'CustomerRow' (at CustomerAnalyticsPage.tsx:8:29)
  ```
- **Root Cause:**
  Identical mechanism to Incident 4: `CustomerRow` and `RegionData` were declared as TypeScript interfaces in `CustomerDataTable.tsx` and `RegionDistributionChart.tsx` respectively, but imported as standard JavaScript runtime values in `CustomerAnalyticsPage.tsx`.
- **Resolution:**
  - File modified: `src/pages/CustomerAnalyticsPage.tsx` (lines 7-10).
  - Separated the component imports from the type definitions using `type`:
    ```tsx
    import { RegionDistributionChart } from "@/components/admin/RegionDistributionChart";
    import type { RegionData } from "@/components/admin/RegionDistributionChart";
    import { CustomerDataTable } from "@/components/admin/CustomerDataTable";
    import type { CustomerRow } from "@/components/admin/CustomerDataTable";
    ```

---

## 4. Current Test Credentials & Verification

| Role | Email | Password | Allowed Access |
|---|---|---|---|
| **Customer** | `customer@fraudshield.demo` | `Password123!` | `/customer` |
| **Analyst** | `analyst@fraudshield.demo` | `Password123!` | `/analyst` |
| **Admin** | `admin@fraudshield.demo` | `Password123!` | `/admin`, `/admin/customers` |


---

## SESSION: November 25, 2026 — Feature Update Changelog

### Change 1: Auto-Location Detection on Registration (Removed Manual Region Selection)
**Files modified:**
- `src/pages/RegisterPage.tsx` — Removed the region `<select>` dropdown. The form now only shows Role, Full Name, Email, Password.
- `src/context/AuthContext.tsx` — `register()` function now silently reads `Intl.DateTimeFormat().resolvedOptions().timeZone` from the browser (no permission popup) and sends it as `timezone` to the backend. The `region` parameter was removed from the function signature.
- `server/src/controllers/authController.js` — Added a `detectRegionFromTimezone(timezone)` function that maps IANA timezone strings to one of the 5 valid User.region enum values: `North America`, `Europe`, `Asia Pacific`, `Latin America`, `Middle East & Africa`. The backend now derives region from the client's timezone, never from user input.

### Change 2: Auto-Refresh Customer Analytics Dashboard (Removed Manual Refresh Button)
**Files modified:**
- `src/pages/CustomerAnalyticsPage.tsx` — Removed the `Refresh Data` button and `Button`/`RefreshCw` imports. Added `setInterval(10000)` with `useCallback`-memoized `fetchAnalytics`. Background refresh uses an `isBackground` flag so the KPI cards/table don't flash a loading spinner on each tick. Polling is skipped when `document.hidden === true` (tab not visible).

### Change 3: Escrow Hold on Flagged Transfers + Analyst → Admin Escalation Flow
**New files created:**
- `server/src/models/EscalationRequest.js` — New Mongoose model: `requestNumber` (ESC-XXXXXX), `caseId` (ref InvestigationCase), `transactionId` (ref Transaction), `targetUserId`, `requestedBy` (analyst), `recommendedAction` enum (`freeze_wallet` | `suspend_account` | `freeze_and_refund`), `reason`, `status` (`pending` | `approved` | `rejected`), `reviewedBy` (admin), `adminNotes`, `reviewedAt`.
- `src/components/admin/EscalationQueue.tsx` — New React component displayed in Admin Dashboard's Escalations tab. Shows each escalation ticket with: request number, case number, target user, analyst who filed it, recommended action badge, linked flagged transaction details, analyst investigation notes from the case, and Approve/Reject buttons with optional admin notes input.

**Files modified:**
- `server/src/models/Transaction.js` — Added `"refund"` to the `type` enum and `"reversed"` to the `status` enum.
- `server/src/controllers/transactionController.js` — **Escrow hold implemented**: When a transfer is flagged, the sender's wallet is debited but the receiver's wallet is NOT credited. The funds are held in escrow (the deducted amount sits unallocated until analyst/admin decision). Also added a check that blocks transfers to suspended accounts or frozen wallets.
- `server/src/controllers/caseController.js` — Major refactor:
  - Added deep transaction population (senderUserId, receiverUserId) so analysts see both sides of flagged transfers.
  - `updateCase`: When outcome is `cleared` or `false_positive`, the escrow-held funds are automatically released to the receiver wallet and the transaction status is updated to `completed`. Direct `account_locked` outcome is now **blocked for analysts** (returns 403) — analysts must use the escalation flow.
  - New exported function `escalateCase` (POST `/api/cases/:id/escalate`): Creates an `EscalationRequest` document, appends the analyst's reason as a note to the case, sets case status to `escalated`.
- `server/src/routes/caseRoutes.js` — Added `POST /api/cases/:id/escalate` route.
- `server/src/controllers/adminController.js` — Added two new exported functions:
  - `getEscalations` (GET `/api/admin/escalations`): Returns all escalation requests with deep population.
  - `reviewEscalation` (PATCH `/api/admin/escalations/:id`): Admin approves or rejects. On approval: executes the recommended action (freeze wallet, suspend account + freeze, or freeze + reverse the escrow transaction + create a `refund` transaction crediting the original sender). Updates case status and appends admin note to case notes. On rejection: returns case to `under_review`.
- `server/src/routes/adminRoutes.js` — Added `GET /admin/escalations` and `PATCH /admin/escalations/:id` routes.
- `src/components/analyst/CaseDossier.tsx` — Redesigned UI:
  - Added a "Flagged Transactions (Escrow)" section showing linked flagged transactions with sender → receiver names, amount, and escrow status badge.
  - Outcome options changed: removed `Lock Account`, added labels `Cleared (Release Escrow)` and `False Positive (Release Escrow)` to make the escrow release explicit.
  - Added a new "Escalate to Admin" panel (red-bordered) with action selector (`freeze_wallet`, `suspend_account`, `freeze_and_refund`), reason textarea, feedback message, and Submit button. Button is disabled if case is already escalated.
- `src/pages/AnalystDashboard.tsx` — Added state for `escalationAction`, `escalationReason`, `escalationFeedback`. Added `handleEscalateCase` async handler. Passes all escalation props to `CaseDossier`.
- `src/pages/AdminDashboard.tsx` — Added `escalations` and `tickets` state. Fetches `/admin/escalations` and `/tickets` on load. Added "Escalations" tab (with pending count badge) rendering `EscalationQueue`. Added `handleReviewEscalation` handler.

### Change 4: Complaint Ticket System (Customer & Analyst → Admin)
**New files created:**
- `server/src/models/ComplaintTicket.js` — New Mongoose model: `ticketNumber` (TKT-XXXXXX), `createdBy` (ref User), `creatorRole` (`customer` | `analyst`), `category` enum (`fraud_dispute` | `account_access` | `transaction_issue` | `system_bug` | `other`), `subject`, `description`, `priority` (`low` | `medium` | `high`), `status` (`open` | `in_progress` | `resolved` | `closed`), `adminResponse`, `resolvedBy`.
- `server/src/controllers/ticketController.js` — Four exported functions: `createTicket` (POST, customer/analyst), `getMyTickets` (GET /tickets/me, customer/analyst), `getAllTickets` (GET /tickets, admin — filterable by role and status), `updateTicket` (PATCH /tickets/:id, admin — updates status and adminResponse, sets resolvedBy).
- `server/src/routes/ticketRoutes.js` — Express router with role-guarded routes: `POST /api/tickets`, `GET /api/tickets/me` (customer/analyst); `GET /api/tickets`, `PATCH /api/tickets/:id` (admin).
- `src/pages/TicketsPage.tsx` — New page at `/tickets` (accessible to customer and analyst roles). Two-column layout: left panel is a complaint submission form (category, priority, subject, description) with success/error feedback; right panel shows the user's ticket history with status badges and Admin response display.
- `src/components/admin/ComplaintTicketsPanel.tsx` — New React component rendered in Admin Dashboard's "Complaint Tickets" tab. Includes role filter buttons (All / Customers / Analysts). Each ticket card shows ticket number, creator role badge, category, subject, description, timestamp, and inline controls for updating status + writing an admin response.

**Files modified:**
- `server/src/index.js` — Imported `ticketRoutes` and mounted at `/api/tickets`.
- `src/App.tsx` — Imported `TicketsPage` and added `/tickets` route inside `ProtectedRoute allowedRoles={["customer", "analyst"]}`.
- `src/components/Navbar.tsx` — Added `LifeBuoy` icon import and "Support Tickets" nav link visible to `customer` and `analyst` roles.
- `src/pages/AdminDashboard.tsx` — Added "Complaint Tickets" tab (with open count badge) rendering `ComplaintTicketsPanel`, `handleUpdateTicket` handler, and fetching `/tickets` in `fetchData`.

### New API Endpoints Summary
| Method | Path | Access | Description |
|--------|------|--------|-------------|
| POST | `/api/cases/:id/escalate` | Analyst, Admin | Submit escalation ticket to admin |
| GET | `/api/admin/escalations` | Admin | Get all escalation requests |
| PATCH | `/api/admin/escalations/:id` | Admin | Approve or reject an escalation |
| POST | `/api/tickets` | Customer, Analyst | File a complaint ticket |
| GET | `/api/tickets/me` | Customer, Analyst | View own tickets |
| GET | `/api/tickets` | Admin | View all tickets (filterable) |
| PATCH | `/api/tickets/:id` | Admin | Update ticket status and respond |

### New MongoDB Collections
- **`EscalationRequest`**: Tracks analyst → admin enforcement requests with full case linkage.
- **`ComplaintTicket`**: Tracks customer and analyst support complaints with admin response thread.

### Build Verification
- TypeScript strict check (`tsc -b --noEmit`) passed with **0 errors**.
- Vite production build (`npm run build`) passed: **2211 modules transformed, built in 6.83s, exit code 0**.
