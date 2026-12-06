# Architecture — BriefReady

## Data Flow

```text
Client Input (textarea / Web Speech API)
   │
   ▼
RuleBasedAnalyzer.analyze(text)          [src/engine/analyzer.ts]
   ├── Edge checks (empty / short / long / non-English)
   ├── extractConfirmedItems(text)       [src/engine/extract.ts]
   ├── detectVagueTerms(text)            [src/engine/vague.ts]
   │
   ▼
applyQuoteLock(text, items)              [src/engine/quoteLock.ts]
   │  (verifies exact substring + [start, end] offsets; rejects mismatches)
   ▼
detectMissingDecisions(text, confirmed)  [src/engine/missing.ts]
   │
   ├──► ReviewPanel (2-panel highlights + badges)
   ├──► BriefPanel  (buildBriefDraft -> editable brief + checklist)
   └──► QuestionsPanel (ranked tiers -> WhatsApp/email copy)
```

## Key Technical Decisions

1. **Pure TypeScript Engine (`/src/engine`) Behind a Single `Analyzer` Interface:**  
   Keeping extraction, Quote Lock, vague detection, and missing-decision logic completely decoupled from React allows deterministic Vitest unit testing and makes it straightforward to swap or augment `RuleBasedAnalyzer` with a future ML model without changing UI components.
2. **Code-Enforced Quote Lock:**  
   Even if a future analyzer or regex produces a malformed or hallucinated phrase, `applyQuoteLock` normalises whitespace/case, resolves exact `[start, end]` indices in the original text, and drops any `confirmed` or `unclear` item without a verified span.
3. **Client-Only Privacy:**  
   Zero backend, zero database, zero external API calls, and zero `localStorage` usage for pasted client requests. Everything runs locally in the browser and builds to a static `dist/` bundle.
