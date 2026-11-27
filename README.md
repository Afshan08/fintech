# FraudShield — Full-Stack FinTech Digital Wallet & Threat Operations Console

FraudShield is an enterprise-grade digital wallet and autonomous fraud operations platform. Built with **React 19**, **TypeScript**, **Tailwind CSS v4**, **Node.js (ESM)**, and **MongoDB Atlas**, it models the complete operational architecture of modern neobanks (Revolut, Monzo, Wise) alongside a specialized Security Operations Center (SOC) console.

---

## 🏛️ System Architecture

- **Frontend:** React 19, TypeScript (strict zero-any), Vite 8, Tailwind CSS v4, Lucide React, React Router v7.
- **Backend:** Node.js (ESM), Express.js REST API, Server-Sent Events (SSE) telemetry.
- **Database:** MongoDB Atlas / Mongoose with atomic balance mutations and automated fallback to `mongodb-memory-server`.
- **Security & Cryptography:** bcryptjs (10 salt rounds), JWT authentication, PCI-DSS card rejection filters, 3-attempt IP lockout with 72-hour blacklist.
- **Communications:** Nodemailer Gmail SMTP delivery with offline fallback logging.

---

## 🚀 Key Features

### 1. Consumer Neobank Portal (`/customer`)
- **Virtual Debit Card:** Glassmorphic card with flip-to-view CVV, instant 1-click Freeze toggle, and dynamic daily spend limit slider ($100–$25,000).
- **Dedicated Transfer Flow (`/customer/transfer`):** 
  - **Confirmation of Payee (CoP):** Real-time verification resolving recipient email/account to a masked name (`J*** D**`), eliminating misdirected payments.
  - **PCI-DSS Filter:** Hard-blocks 13–19 digit raw card numbers from P2P transfer inputs.
- **Savings Vaults (`/customer/vaults`):** Ring-fenced goal pots protected from daily spending and card debit attacks until withdrawn.
- **Pay-Link & Deterministic QR:** Shareable payment URLs with inline SVG QR codes generated from account identifiers.
- **Escrow Hold:** Flagged transfers debit the sender to prevent double-spending while isolating funds in escrow until security review.

### 2. Autonomous Account Defense & Auth Security
- **3-Attempt Lockout & 3-Day IP Blacklist:** Tracks failed logins per IP+email. After 3 failures, the IP is blacklisted for 72 hours (`HTTP 429`).
- **Automatic Defense:** Target virtual card is auto-frozen, and an alert email is dispatched via SMTP detailing the offending IP.
- **Forgot Password with Email OTP (`/forgot-password`):** Secure 6-digit one-time code delivered to Gmail with 15-minute TTL.
- **Strong Password Policy:** Enforced 8+ chars, uppercase, lowercase, digit, and special character with live strength meters.

### 3. Analyst SOC & Threat Operations (`/analyst`)
- **Clean Action Console:** Streamlined triage view with high-level KPI strip (Alerts, Cases, Flagged Rate %, Escrow Volume $).
- **Dedicated Threat Ops Page (`/analyst/simulator`):**
  - **Brute-Force Simulator:** 5 attack scenarios (Structuring, High-Value Drain, Mule Ring, Velocity Burst, Coordinated Multi-Actor) injecting 15–35 mixed legitimate and fraudulent transactions.
  - **Self-Defending Engine:** Automatically triggers wallet freezes, card locks, limit reductions, and Admin Escalation Requests based on severity.
  - **Interactive Network Graph:** SVG money-flow visualizer showing accounts (nodes) and transaction transfers (edges) with risk color-coding.
- **Dedicated Live Feed (`/analyst/live-feed`):** Real-time Server-Sent Events (SSE) stream broadcasting threat telemetry.

### 4. Admin Governance Console (`/admin`)
- **Dynamic Rule Builder:** Live toggling, threshold editing, and velocity window adjustments without server restarts.
- **Escalation Queue:** Adjudicate analyst enforcement tickets (Freeze & Refund, Suspend Account).
- **Customer Intelligence:** Regional distribution charts and demographic analytics.
- **Immutable Audit Trail:** Chronological log tracking all administrative, security, and financial events.

---

## 🧠 Real-World Banking Realities

### Rules vs. Machine Learning
Modern Tier-1 banks (Chase, Citi, Revolut) utilize a **hybrid tiered architecture**:
1. **Deterministic Rule Engine (First Line):** Sub-millisecond boundary checks (sanctions, card-frozen states, geographic blocklists).
2. **Supervised ML Models (LightGBM, XGBoost):** Continuous probability scoring (0–1000) factoring behavioral biometrics, device fingerprints, and geospatial velocity.
3. **Graph Neural Networks (GNNs):** Real-time cluster analysis across account topologies to identify synthetic identities and mule networks.

### The Cost of False Positives & High-Throughput Velocity
- **Velocity:** Payment networks operate at massive scale—VisaNet processes an average of **70,000+ transactions per second**, while India's UPI handles **450+ million transactions daily** (~5,200/sec).
- **The False Positive Paradox:** Research by Aite-Novarica shows financial institutions lose **over $443 Billion annually to false declines**—vastly exceeding the ~$32 Billion lost to actual fraud.
- **Customer Churn:** 33% of consumers permanently abandon a card or merchant after an unjustified false decline.
- **FraudShield's Approach:** Rather than aggressively freezing entire customer accounts, FraudShield uses **isolated transaction escrow** and **targeted virtual card freezing**, preserving routine account functionality while investigating anomalies.

---

## 💻 Getting Started

### 1. Unified Launch (Recommended)
Run the automated single-terminal script from the workspace root:
```cmd
start.bat
```
This installs dependencies if missing, starts the Express backend on `http://localhost:5000`, and launches the Vite frontend on `http://localhost:5173`.

### 2. Manual Launch
```bash
# Backend
cd server
npm install
npm run dev

# Frontend (in project root)
npm install
npm run dev
```

### 3. Environment Configuration (`server/.env`)
```env
PORT=5000
JWT_SECRET=your_secure_jwt_secret
MONGO_URI=mongodb+srv://...  # Optional: defaults to in-memory MongoDB if omitted

# Optional Gmail SMTP Configuration
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_gmail_app_password
```

---

## 🔑 Demo Access

| Role | Email | Password | Console |
|---|---|---|---|
| **Customer** | `customer@fraudshield.demo` | `Password123!` | `/customer` |
| **Analyst** | `analyst@fraudshield.demo` | `Password123!` | `/analyst` |
| **Admin** | `admin@fraudshield.demo` | `Password123!` | `/admin` |

*(Note: 1-click login is intentionally restricted to Customer on the login screen; Analyst and Admin credentials must be typed manually for security).*
