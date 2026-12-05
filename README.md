# WebMorph — Intent-Adaptive Payment Operations Console (`SNH-WD-02`)

**Theme:** *SNH-WD-02 — Interfaces That Reconfigure Around User Intent*  
**Domain:** Fintech Payments Operations & Real-Time Incident Intelligence  
**Live Stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS · Framer Motion · Recharts · Zod · Google GenAI SDK (`@google/genai`)

---

## Problem Statement

Operational consoles fail operators under pressure because every user—an on-call SRE mitigating a live gateway outage, a support specialist debugging a failed checkout, an executive checking revenue exposure, or an operator needing accessible low-cognitive-load guidance—is forced into the **same static 16-widget dashboard**.

**WebMorph** replaces static screens with an **Intent-to-Layout Compiler**:
- Instead of making the user hunt across cluttered panels, the interface inspects **operator intent, urgency, viewport context, accessibility needs, and learned personal preferences** to compile a strict `LayoutBlueprint` JSON contract.
- Persistent UI cards physically glide, resize, reorder, or prune out using Framer Motion `layoutId` spring transitions while the navigation shell itself morphs between a full sidebar (`sidebar-full`), guided task workflow (`stage-stepper`), and high-urgency action bar (`command-minimal`).

---

## Architecture

```mermaid
flowchart LR
    U["Operator Intent + Context<br/>(Prompt, Urgency, Viewport, Accessibility)"] --> API["POST /api/morph"]
    LS["Client localStorage<br/>(Synced UserPreferences)"] --> API

    API -->|"GEMINI_API_KEY present (<3s)"| GEM["Gemini Structured Output<br/>(@google/genai + JSON Schema)"]
    API -->|"Missing key / Timeout >3s / Offline"| FB["Deterministic Rule Engine<br/>(src/lib/layoutFallback.ts)"]

    GEM --> VAL["Zod LayoutBlueprintSchema<br/>Validation & Sanitization"]
    FB --> VAL

    VAL --> WT["Adaptation Weighting Engine<br/>(+3 Pin / -3 Downvote / Density)"]
    STORE["Server JSON Store<br/>(.webmorph-store / /tmp on Vercel)"] <--> WT

    WT --> CANVAS["MorphCanvas + LayoutGroup<br/>(layoutId Physics & Dynamic Nav)"]
    CANVAS --> WIDGETS["17-Widget Fintech Ops Registry<br/>(Interconnected mockOpsData + Recharts)"]
    WIDGETS -->|"Pin / Hide / Thumbs Up & Down"| FBACK["POST /api/feedback"]
    FBACK --> STORE
    FBACK --> LS
```

---

## Key Capabilities Mapped to Hackathon Criteria

1. **Intent-to-Layout Compilation (`POST /api/morph`)**
   - Compiles natural-language goals and context signals (`deviceContext`, `urgencyLevel`, `accessibilityMode`, `userPreferences`) into a strictly Zod-validated `LayoutBlueprint` (`src/types/morph.ts`).
   - Uses `@google/genai` structured JSON schema generation when `GEMINI_API_KEY` is configured, with a hard `3000ms` timeout guard and automatic zero-downtime fallback to `src/lib/layoutFallback.ts` (`engine: "local-fallback"`).

2. **5 Distinct Morph Topologies**
   - **Full Operations Overview (`overview-grid`):** Complete 16-widget baseline with `sidebar-full` navigation.
   - **Investigate Failed Transactions (`investigation-flow`):** Restructures into a 4-stage `stage-stepper` workflow (*Failed Transactions → Root Cause → Related Events → Resolution*), where clicking any failed transaction cross-filters correlated root causes, trace logs, and runbooks.
   - **Live Gateway Outage (`incident-war-room`):** Switches to `compact` density and `command-minimal` navigation, pinning critical incident alerts and one-click gateway failover controls to the top while pruning non-essential trend charts.
   - **Executive Revenue Summary (`executive-brief`):** Elevates financial KPIs, authorization recovery curves, merchant SLA impact, and one-click CSV/JSON brief export controls.
   - **Accessibility / Simplified Focus (`accessibility-wizard`):** Activates `spacious` density, enlarged hit-targets, plain-English step-by-step single-focus guidance (`guided-remediation-wizard`), and reduced cognitive load.

3. **Physics-Driven UI Morphing & 17-Widget Registry**
   - `src/components/MorphCanvas.tsx` wraps every widget in Framer Motion `<LayoutGroup>` with persistent `layoutId` transitions so surviving panels resize (`colSpan: 1 | 2 | 3`), change detail level (`variant: "compact" | "full" | "expanded"`), and reorder smoothly.
   - `src/components/widgets/WidgetRegistry.tsx` implements all 17 widgets in `WIDGET_CATALOG` backed by relational payment failure telemetry in `src/data/mockOpsData.ts` (`GATEWAY_TIMEOUT`, `3DS_AUTH_FAILED`, `ISSUER_UNAVAILABLE`, `INSUFFICIENT_FUNDS`, `RISK_HOLD`).

4. **Closed-Loop User Adaptation (`POST /api/feedback`)**
   - Per-widget **Pin (`+3`)**, **Upvote**, **Downvote (`-3`)**, **Dismiss**, and **Density Override** actions persist across both client `localStorage` and server JSON storage (`src/lib/adaptationStore.ts`, using `/tmp/.webmorph-store` on Vercel), visibly reordering future layouts with immediate learning toasts.

5. **Explainability & Pitch Demo Deck**
   - **"Why the UI Morphed" Inspector (`src/components/MorphInspector.tsx`):** Displays inferred intent, confidence score, compiler engine, Before vs. After cognitive load reduction metrics, ranked priority reasons, and active learned preferences.
   - **Compare Before/After & Collapsible Demo Bar (`src/components/HackathonDemoBar.tsx`):** Side-by-side comparison against the static 16-widget baseline plus one-click scenario presets.

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure optional Gemini API key (works 100% offline without it):**
   ```bash
   cp .env.example .env.local
   # Add your Google AI Studio key to .env.local:
   # GEMINI_API_KEY=your_key_here
   ```

3. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

4. **Production verification:**
   ```bash
   npx tsc --noEmit
   npm run lint
   npm run build
   ```
