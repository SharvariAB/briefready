import { useState } from 'react';
import { InputPanel } from './components/InputPanel';
import { ReviewPanel } from './components/ReviewPanel';
import { defaultAnalyzer } from './engine/analyzer';
import type { AnalysisResult } from './types/brief';

export default function App() {
  const [requestText, setRequestText] = useState('');
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  const handleAnalyse = (textOverride?: string) => {
    const target = typeof textOverride === 'string' ? textOverride : requestText;
    const result = defaultAnalyzer.analyze(target);
    setAnalysis(result);
    setSelectedItemId(result.items[0]?.id ?? null);
  };

  const handleClear = () => {
    setRequestText('');
    setAnalysis(null);
    setSelectedItemId(null);
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <h1 className="app-title">BriefReady</h1>
          <p className="app-subtitle">
            Separate confirmed client requirements from vague wording and missing decisions.
          </p>
        </div>
        <span className="privacy-pill">100% in-browser · No storage · Quote-Locked</span>
      </header>

      <main className="app-main">
        <InputPanel
          value={requestText}
          onChange={setRequestText}
          onAnalyse={handleAnalyse}
          onClear={handleClear}
        />

        {analysis?.notice && (
          <div
            className={`inline-alert inline-alert-${analysis.notice.level}`}
            role={analysis.notice.level === 'error' ? 'alert' : 'status'}
          >
            {analysis.notice.message}
          </div>
        )}

        {analysis && analysis.items.length > 0 && (
          <ReviewPanel
            sourceText={analysis.sourceText}
            items={analysis.items}
            rejectedCount={analysis.rejectedCount}
            selectedItemId={selectedItemId}
            onSelectItem={setSelectedItemId}
          />
        )}
      </main>
    </div>
  );
}
