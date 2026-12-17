# FoodBridge – GitHub Pages Static Demo

> **Simulated Demo & Academic Prototype Notice:** This GitHub Pages edition of **FoodBridge** runs completely in the browser using fictional sample data and **`localStorage`** to simulate authentication, MongoDB-style collections, rule-based dietary matching, two-stage NGO inspections, QR verification codes, and meal sponsorships. It is **not** a production authentication server, certified food safety authority, or real payment platform.

---

## Key Features Preserved

- **Public Landing & Impact Page:** Editorial hero, FoodBridge leaf logo, illustrated workflow sections, live `localStorage`-computed Recharts analytics, and simulated contact inquiry form.
- **Role-Based Dashboards (4 Modules):**
  - **Donor Dashboard:** Donate Raw Food, Donate Cooked Food, track 7-stage lifecycle status, generate single-use Pickup QR codes, browse NGO grocery needs, submit simulated meal sponsorships (₹ INR), and file complaints.
  - **NGO Dashboard:** Browse city-matched donations with rule-based **Dietary Matching** (`Potential Match`, `Verification Required`, `Dietary Mismatch`, plus Unknown Allergen & Cooking Facility guards), record Initial & Final Food Inspections, generate Delivery QR codes, and manage grocery requirements.
  - **Volunteer Dashboard:** Claim approved delivery tasks, manually enter Pickup and Delivery QR confirmation codes (automatically invalidated after use), and view completed delivery history.
  - **Administrator Dashboard:** Verify or revoke Donor/NGO/Volunteer accounts, monitor all donations, audit simulated sponsorships, review and resolve complaints, and view live platform statistics.

---

## Demo Accounts (Fictional Data Only)

All pre-seeded demo accounts use the simulated demo password **`FoodBridge@2026`** (or click **Fill Login** on the Sign In page):

| Role | Email | Status | Notes |
| :--- | :--- | :--- | :--- |
| **Donor** | `donor@example.com` | Verified | Green Leaf Kitchen & Catering |
| **NGO (With Kitchen)** | `ngo@example.com` | Verified | Seva Senior Care & Community Kitchen |
| **NGO (No Kitchen)** | `carekitchen@example.com` | Verified | Demonstrates cooking-facility rule block |
| **Volunteer** | `volunteer@example.com` | Verified | Community Food Runners |
| **Administrator** | `admin@example.com` | Verified | Platform Oversight |
| **Donor (Unverified)** | `newdonor@example.com` | Pending | Demonstrates verification guard |

You can click **Reset Demo Data** on the Sign In page at any time to restore the initial `localStorage` dataset.

---

## GitHub Pages Configuration (`foodbridge` repository)

1. `vite.config.ts` sets `base: command === 'build' ? '/foodbridge/' : '/'` so all scripts, styles, and bundled illustrations resolve properly at `https://<username>.github.io/foodbridge/`.
2. `.github/workflows/deploy.yml` automatically builds and deploys `dist/` to GitHub Pages whenever you push to the `main` branch.
3. In your GitHub repository settings: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

### Local Development
```bash
npm install
npm run dev
```

### Build for GitHub Pages
```bash
npm run build
```
