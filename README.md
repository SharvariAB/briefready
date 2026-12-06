# BriefReady

**Team:** ClariScope AI  
**Live URL:** `[Deploy on Vercel — see Vercel setup instructions]`

BriefReady turns a raw, ambiguous client project message into a **Quote-Locked** draft project brief, ambiguity breakdown, missing-decision checklist, and prioritised client questions. It never presents an assumption as a confirmed fact.

## Core Idea: Quote Lock

Every item marked **Confirmed** or **Unclear** must carry an exact substring quote from the client's pasted text, verified programmatically with character offsets (`start`, `end`). Any item whose quote cannot be matched in the source text is rejected by `applyQuoteLock` before reaching the UI. Missing decisions carry no quote and default to **"To be confirmed"**.

### Example Walkthrough

Input: `"Build a modern website quickly."`

- **Confirmed:** `A website is needed` (Quote: `"Build a modern website"`)
- **Unclear:** `"modern"` (style undefined — 2 readings shown) and `"quickly"` (deadline undefined — 2 readings shown)
- **Missing:** Number of pages, Required features, Content provider, Target deadline, Budget, Definition of done, Hosting & domain, Target audience — all marked **"To be confirmed"**
- **Draft Brief:** Populated only from Confirmed items; unsettled fields read `"To be confirmed"`.

## Features

1. **Client Request Input + Dictation:** Paste a request, click **Load example** (`"Build a modern website quickly."`) or sample requests, or dictate via the browser Web Speech API (with graceful fallback and vendor-audio notice).
2. **Rule-Based Extraction (`src/engine/extract.ts`):** Detects deliverables, features, concrete dates, constraints (budgets, must/only/without, platforms), and responsibilities.
3. **Quote Lock (`src/engine/quoteLock.ts`):** Normalises whitespace and case while mapping back to exact `[start, end]` offsets in the original text; rejects unverified quotes.
4. **Vague-Term Detector (`src/engine/vague.ts`):** Flags 42 vague terms (`modern`, `quickly`, `simple`, `ASAP`, `user-friendly`, `scalable`, etc.) with reasons and two side-by-side interpretations.
5. **Missing-Decision Checklist (`src/engine/missing.ts`):** Detects project type (`website`, `mobile_app`, `other`) and flags unsettled decisions (`To be confirmed`).
6. **Two-Panel Review UI:** Highlighted original text on the left and status-badged items (`✓ Confirmed`, `? Unclear`, `○ Missing` — icons + text, never colour alone) on the right, with click-to-highlight.
7. **Editable Draft Brief & Checklist:** Directly editable brief and verification checklist with **Copy brief** and **Copy checklist** buttons.
8. **Prioritised Client Questions:** Grouped into **Must ask first**, **Ask this week**, and **Can decide later**, with checkbox selection and **Copy questions** formatted for WhatsApp/email.
9. **Edge-Case Handling:** Clear notices for empty, very short, unparseable, 5,000+ character, and non-English inputs.

## How to Run Locally

```bash
npm install
npm run dev
```

## How to Test & Build

```bash
npm test       # Runs Vitest unit tests in src/engine/__tests__/
npm run build  # Type-checks and outputs production static bundle to dist/
```

## Limitations

- **English rule-based extraction:** Extraction and vague-term rules currently target English client messages; non-English inputs trigger a warning and fall back to the missing-decision checklist.
- **Zero persistence by design:** Client text is kept strictly in memory and never saved to `localStorage`, cookies, or any server; refreshing the page clears the draft.
- **Browser speech support:** Microphone dictation depends on browser support for `SpeechRecognition` / `webkitSpeechRecognition`.
