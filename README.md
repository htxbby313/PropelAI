<div align="center">

  <img src="apps/web/public/favicon.svg" alt="PropelAI Prop Pulse Logo" width="96" height="96" style="border-radius:20px; box-shadow: 0 10px 25px rgba(37,99,235,0.30);" />

  # PropelAI · Prop Pulse
  ### Autonomous Property Operations &bull; 24/7 AI Maintenance Desk &bull; Life-Safety Triage

  [![Repository](https://img.shields.io/badge/Repository-PropelAI-2563EB?style=for-the-badge&logo=github&logoColor=white)](https://github.com/htxbby313/PropelAI)
  [![Stack](https://img.shields.io/badge/Stack-React%2019%20%7C%20Express%205%20%7C%20SQLite-0F172A?style=for-the-badge&logo=react&logoColor=white)](apps/web/package.json)
  [![Security](https://img.shields.io/badge/Security-Company--Scoped%20Sessions-059669?style=for-the-badge&logo=shield&logoColor=white)](apps/api/src/auth.js)
  [![Ownership](https://img.shields.io/badge/Ownership-Privately%20Owned-E05A47?style=for-the-badge)](https://colemanholdingsllc.com)

  <p align="center">
    <strong>Explore PropelAI:</strong> <a href="https://github.com/htxbby313/PropelAI"><strong>github.com/htxbby313/PropelAI</strong></a> &bull; <a href="https://colemanholdingsllc.com"><strong>Coleman &amp; Co Holdings LLC</strong></a>
  </p>

</div>

---

## 🧭 About PropelAI (Prop Pulse)

**PropelAI (Prop Pulse)** is a multi-tenant, AI-assisted property-management operations platform engineered for residential property operators who cannot afford missed emergency maintenance calls, after-hours voicemail delays, or fragmented vendor coordination.

Built with strict company-scoped data isolation and fail-closed security defaults, PropelAI unifies **24/7 maintenance intake**, **life-safety emergency triage**, **AI employee orchestration**, **vendor dispatch**, **AppFolio & CRM integration controls**, and **14-day pilot ROI reporting** inside a single executive workspace.

### Security & Operational Integrity Defaults
* **Company-Scoped Session Isolation:** Authentication uses Node.js `scrypt` password hashing and opaque server-side HTTP-only `SameSite` session cookies; non-admin API routes derive `company_id` strictly from the verified session.
* **Role-Based Access Governance:** Enforces `member`, `owner`, and `admin` roles with explicit `ADMIN_EMAILS` elevation for platform pilot administration.
* **Fail-Closed External Gates:** Public tenant portals, outbound email, and external CRM/AppFolio writes remain disabled by default until explicit provider verification and environment gates are enabled.

---

## ⚡ Core Sections & Signature Features

### 1. Executive Landing & Live Maintenance Triage Feed
Property operators can preview real-time triage status, benchmark ROI calculations, and launch a 14-day pilot directly from the public landing experience.

<div align="center">
  <img src="docs/screenshots/landing-hero.png" alt="PropelAI Executive Landing Page" width="100%" style="border-radius:16px; margin: 12px 0; border: 1px solid #1e293b; box-shadow: 0 10px 25px rgba(0,0,0,0.18);" />
  <p><em>Revamped PropelAI · Prop Pulse landing experience with interactive pilot intake and live maintenance preview.</em></p>
</div>

* **Instant Pilot Capture:** Public `/api/leads/demo` intake flow records portfolio size and operator contact details without exposing internal CRM endpoints.
* **Live Triage Activity Preview:** Displays sanitized maintenance urgency signals with graceful fallback simulation.
* **Transparent Pilot-to-Retainer Economics:** Structured 14-day pilot validation before ongoing monthly operations.

---

### 2. Interactive AI Voice & Emergency Triage Desk
Maintenance emergencies don't wait for office hours. PropelAI's triage engine classifies incoming voice and text requests against life-safety rules (fire, flooding/burst pipes, extreme-heat HVAC outages) in real time.

<div align="center">
  <img src="docs/screenshots/voice-simulator.png" alt="PropelAI AI Voice Triage Simulator" width="100%" style="border-radius:16px; margin: 12px 0; border: 1px solid #1e293b; box-shadow: 0 10px 25px rgba(0,0,0,0.18);" />
  <p><em>Interactive AI Voice &amp; Emergency Triage Simulator classifying extreme-heat HVAC and plumbing emergencies.</em></p>
</div>

* **Life-Safety Escalation Rules:** Automatically flags fire, gas, flood, and high-heat HVAC outages as urgent with immediate safety guidance.
* **In-App Voice Desk & Public Preview:** Visitors can test triage scenarios directly on `/landing`, while authenticated teams operate `/voice-demo` inside the workspace.
* **Structured Dispatch Decisions:** Routes normal routine requests to standard scheduling while escalating emergencies to on-call teams.

---

### 3. Company-Scoped Operations Command Center
Once signed in, operators manage properties, hire specialized AI employees (Maintenance, Scheduling, Voice), track live tasks, and monitor conversion and revenue metrics.

<div align="center">
  <img src="docs/screenshots/command-center.png" alt="PropelAI Operations Command Center" width="100%" style="border-radius:16px; margin: 12px 0; border: 1px solid #e2e8f0; box-shadow: 0 8px 24px rgba(0,0,0,0.10);" />
  <p><em>Authenticated PropelAI Command Center showing active AI workforce cards, KPI metrics, and live activity feed.</em></p>
</div>

* **Unified Operations Workspace:** Covers Properties, AI Employees, Maintenance, Scheduling, Documents, Outreach CRM, Reporting, and Billing.
* **Real-Time Activity Stream:** Tracks onboarding, triage classifications, and agent actions scoped to the authenticated company.
* **Responsive Executive Shell:** Dark-slate navigation rail with mobile drawer support across desktop and tablet screens.

---

### 4. Multi-Step Workspace Provisioning & Pilot Governance
New property-management firms onboard through a guided three-step wizard that provisions their company, owner account, initial AI specialist, and onboarding checklist in a single atomic transaction.

<div align="center">
  <img src="docs/screenshots/signup-wizard.png" alt="PropelAI Workspace Provisioning Wizard" width="100%" style="border-radius:16px; margin: 12px 0; border: 1px solid #e2e8f0; box-shadow: 0 8px 24px rgba(0,0,0,0.10);" />
  <p><em>Three-step workspace signup enforcing strong password policy and role-specific AI specialist provisioning.</em></p>
</div>

* **Strong Password Validation:** Enforces 12+ character mixed-case and numeric credentials hashed via `scrypt`.
* **Pilot Client Reporting:** Dedicated `/admin/pilots/:id/report` and `/admin/pilots/:id/expansion-proposal` views for pilot ROI reviews.
* **Gated AppFolio & CRM Sync:** Dedicated settings panels that remain fail-closed until production credentials and webhooks are verified.

---

## 🔒 Proprietary Ownership & Intellectual Property

> ### ⚠️ PROPRIETARY NOTICE & ALL RIGHTS RESERVED
> **PropelAI / Prop Pulse**, including all associated frontend applications, API services, maintenance triage rules, voice simulation workflows, pilot reporting views, branding assets, and database schemas, is **privately owned by Coleman & Co Holdings LLC**.
>
> **The intellectual property and proprietary rights to these systems belong exclusively to Tay Coleman / Coleman & Co Holdings LLC.**
>
> * **No Commercial Redistribution:** Unauthorized copying, commercial resale, sublicensing, or derivative SaaS hosting of this software is prohibited without express written permission.
> * **Trademarks & Brand Identity:** The *PropelAI* and *Prop Pulse* names and visual assets belong to Coleman & Co Holdings LLC.

---

## 🛠️ Platform Architecture & Quick Start

### Tech Stack
* **Frontend:** React 19, Vite 8, Tailwind CSS v4, React Router 7, Lucide Icons, Axios.
* **Backend API:** Node.js 20+, Express 5, Express Validator, Nodemailer.
* **Database:** SQLite (`sqlite` + `sqlite3`) with portable `DATABASE_PATH` configuration.
* **Testing & Quality:** Node built-in test runner (`node --test`), Vite production build, ESLint 10.

### Local Development Setup

```powershell
# 1. Clone and enter the repository
git clone https://github.com/htxbby313/PropelAI.git
cd PropelAI

# 2. Configure environment variables
Copy-Item .env.example .env

# 3. Install root, API, and web dependencies
npm run install:all

# 4. Run API (port 3001) and Vite frontend (port 3000)
npm run dev
```

Open `http://localhost:3000/landing` for the marketing & voice simulator experience, or `http://localhost:3000/signup` to provision a workspace.

### Build & Test Verification

```powershell
# Run API security & triage tests, Vite build, and ESLint
npm test
```

---

## 🌐 Quick Links & Resources

* **GitHub Repository:** [https://github.com/htxbby313/PropelAI](https://github.com/htxbby313/PropelAI)
* **Parent Holding Company:** [https://colemanholdingsllc.com](https://colemanholdingsllc.com)
* **Environment Reference:** [.env.example](.env.example)

---

## 🏢 Business & Contact Details

* **Operating Entity:** Coleman & Co Holdings LLC
* **Founder:** Tay Coleman
* **Headquarters:** Houston / Dallas, Texas, United States
* **Inquiries & Partnerships:** [colemanantheus@gmail.com](mailto:colemanantheus@gmail.com)

---

<div align="center">
  <sub>&copy; 2026 Coleman &amp; Co Holdings LLC dba PropelAI / Prop Pulse. All Rights Reserved. Autonomous Property Operations Built to Hold Up Under the Hood.</sub>
</div>
