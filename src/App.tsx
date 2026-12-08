import { useMemo, useState } from 'react';
import { DiscoveryChat } from './components/DiscoveryChat';
import { IntakeWorkspace } from './components/IntakeWorkspace';
import { LiveStudioPanel, type StudioTab } from './components/LiveStudioPanel';
import { PathwaySelector } from './components/PathwaySelector';
import { MAIN_DEMO_REQUEST } from './data/examples';
import { defaultAnalyzer } from './engine/analyzer';
import { buildFullProjectBrief, type FullProjectBrief } from './engine/briefBuilder';
import { generateDiscoveryQueue, synthesizeWithClarifications } from './engine/discovery';
import type {
  AnalysisResult,
  ClarificationAnswer,
  PathwayContext,
  ProjectPathway,
} from './types/brief';

type AppStage = 'pathway' | 'intake' | 'workspace';

export default function App() {
  const [stage, setStage] = useState<AppStage>('pathway');
  const [pathway, setPathway] = useState<ProjectPathway>('new_project');
  const [requestText, setRequestText] = useState('');
  const [pathwayContext, setPathwayContext] = useState<PathwayContext>({
    pathway: 'new_project',
    designAssets: [],
  });

  const [baseAnalysis, setBaseAnalysis] = useState<AnalysisResult | null>(null);
  const [answers, setAnswers] = useState<ClarificationAnswer[]>([]);
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);
  const [clientReplyText, setClientReplyText] = useState('');

  const [activeTab, setActiveTab] = useState<StudioTab>('requirements');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [manualBriefOverrides, setManualBriefOverrides] = useState<
    Partial<FullProjectBrief>
  >({});

  const startAnalysis = (textToAnalyse: string, targetPathway: ProjectPathway = pathway) => {
    const result = defaultAnalyzer.analyze(textToAnalyse);
    setBaseAnalysis(result);
    setAnswers([]);
    setActiveQuestionIndex(0);
    setClientReplyText('');
    setManualBriefOverrides({});
    setSelectedItemId(result.items[0]?.id ?? null);
    setActiveTab('requirements');

    if (result.items.length > 0) {
      setStage('workspace');
    } else {
      setStage('intake');
    }
    setPathway(targetPathway);
  };

  const handleSelectPathway = (nextPathway: ProjectPathway) => {
    setPathway(nextPathway);
    setPathwayContext({
      pathway: nextPathway,
      designAssets: [],
    });
    setBaseAnalysis(null);
    setStage('intake');
  };

  const handleRunQuickDemo = () => {
    setPathway('new_project');
    setPathwayContext({ pathway: 'new_project', designAssets: [] });
    setRequestText(MAIN_DEMO_REQUEST);
    startAnalysis(MAIN_DEMO_REQUEST, 'new_project');
  };

  const discoveryQueue = useMemo(() => {
    if (!baseAnalysis) return [];
    return generateDiscoveryQueue(baseAnalysis, answers);
  }, [baseAnalysis, answers]);

  const liveAnalysis = useMemo(() => {
    if (!baseAnalysis) return null;
    return synthesizeWithClarifications(
      baseAnalysis,
      answers,
      pathwayContext,
      clientReplyText,
    );
  }, [baseAnalysis, answers, pathwayContext, clientReplyText]);

  const computedBrief = useMemo(() => {
    if (!liveAnalysis) return buildFullProjectBrief([], 'website');
    return buildFullProjectBrief(liveAnalysis.items, liveAnalysis.projectType);
  }, [liveAnalysis]);

  const effectiveBrief: FullProjectBrief = useMemo(
    () => ({
      ...computedBrief,
      ...manualBriefOverrides,
    }),
    [computedBrief, manualBriefOverrides],
  );

  const editedBriefKeys = useMemo(
    () => new Set(Object.keys(manualBriefOverrides) as Array<keyof FullProjectBrief>),
    [manualBriefOverrides],
  );

  const handleSaveAnswer = (answer: ClarificationAnswer) => {
    const updatedAnswers = (() => {
      const idx = answers.findIndex((a) => a.questionId === answer.questionId);
      if (idx >= 0) {
        const copy = [...answers];
        copy[idx] = answer;
        return copy;
      }
      return [...answers, answer];
    })();

    setAnswers(updatedAnswers);

    if (baseAnalysis) {
      const nextQueue = generateDiscoveryQueue(baseAnalysis, updatedAnswers);
      const savedIdx = nextQueue.findIndex((q) => q.id === answer.questionId);
      if (savedIdx >= 0) {
        setActiveQuestionIndex(savedIdx + 1);
      } else {
        setActiveQuestionIndex((prev) => prev + 1);
      }
    }
  };

  const handleResetAll = () => {
    setStage('pathway');
    setRequestText('');
    setBaseAnalysis(null);
    setAnswers([]);
    setActiveQuestionIndex(0);
    setClientReplyText('');
    setManualBriefOverrides({});
    setSelectedItemId(null);
  };

  return (
    <div className="app-shell">
      <header className="top-nav">
        <div className="brand-group">
          <button type="button" className="brand-button" onClick={handleResetAll}>
            <span className="brand-mark" aria-hidden="true">B</span>
            <span className="brand-name">BriefReady</span>
          </button>
          <span className="brand-tagline">Nothing Without a Quote.</span>
        </div>

        <div className="nav-actions">
          <span className="privacy-pill">In-browser · Zero storage · Quote Lock</span>
          {stage === 'workspace' && (
            <>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setStage('intake')}
              >
                Edit request
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleResetAll}
              >
                New project
              </button>
            </>
          )}
        </div>
      </header>

      <main className="app-main">
        {baseAnalysis?.notice && (
          <div
            className={`inline-alert inline-alert-${baseAnalysis.notice.level}`}
            role={baseAnalysis.notice.level === 'error' ? 'alert' : 'status'}
          >
            {baseAnalysis.notice.message}
          </div>
        )}

        {stage === 'pathway' && (
          <PathwaySelector
            onSelectPathway={handleSelectPathway}
            onRunQuickDemo={handleRunQuickDemo}
          />
        )}

        {stage === 'intake' && (
          <IntakeWorkspace
            pathway={pathway}
            requestText={requestText}
            pathwayContext={pathwayContext}
            onChangeText={setRequestText}
            onChangeContext={setPathwayContext}
            onChangePathway={(next) => {
              setPathway(next);
              setPathwayContext({ ...pathwayContext, pathway: next });
            }}
            onAnalyse={(override) =>
              startAnalysis(typeof override === 'string' ? override : requestText, pathway)
            }
            onBackToStart={() => {
              setBaseAnalysis(null);
              setStage('pathway');
            }}
          />
        )}

        {stage === 'workspace' && liveAnalysis && (
          <section className="studio-workspace" aria-label="Guided discovery and live brief studio">
            <DiscoveryChat
              sourceText={liveAnalysis.sourceText}
              baseItems={liveAnalysis.items}
              queue={discoveryQueue}
              activeIndex={activeQuestionIndex}
              answers={answers}
              clientReplyText={clientReplyText}
              selectedItemId={selectedItemId}
              onSelectItem={(id) => {
                setSelectedItemId(id);
                setActiveTab('requirements');
              }}
              onSaveAnswer={handleSaveAnswer}
              onBack={() => setActiveQuestionIndex((i) => Math.max(0, i - 1))}
              onJumpToQuestion={(idx) => setActiveQuestionIndex(idx)}
              onChangeClientReply={setClientReplyText}
              onOpenBriefTab={() => setActiveTab('brief')}
            />

            <LiveStudioPanel
              analysis={liveAnalysis}
              pathwayContext={pathwayContext}
              activeTab={activeTab}
              onChangeTab={setActiveTab}
              selectedItemId={selectedItemId}
              onSelectItem={setSelectedItemId}
              brief={effectiveBrief}
              editedBriefKeys={editedBriefKeys}
              onChangeBriefSection={(key, value) =>
                setManualBriefOverrides((prev) => ({ ...prev, [key]: value }))
              }
              onRegenerateSection={(key) =>
                setManualBriefOverrides((prev) => {
                  const next = { ...prev };
                  delete next[key];
                  return next;
                })
              }
              onRegenerateAllBrief={() => setManualBriefOverrides({})}
            />
          </section>
        )}
      </main>
    </div>
  );
}
