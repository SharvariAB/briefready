import { useState } from 'react';
import { InputPanel } from './components/InputPanel';

export default function App() {
  const [requestText, setRequestText] = useState('');
  const [submittedText, setSubmittedText] = useState<string | null>(null);

  const handleAnalyse = (textOverride?: string) => {
    const target = typeof textOverride === 'string' ? textOverride : requestText;
    setSubmittedText(target);
  };

  const handleClear = () => {
    setRequestText('');
    setSubmittedText(null);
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

        {submittedText !== null && (
          <section className="card" aria-live="polite">
            <p className="panel-hint">
              Ready to analyse {submittedText.length} characters.
            </p>
          </section>
        )}
      </main>
    </div>
  );
}
