import { useMemo, useState } from 'react';
import {
  buildDeliverablesChecklist,
  formatChecklistText,
  formatFullBriefMarkdown,
  formatFullBriefText,
  FULL_BRIEF_SECTION_META,
  type FullProjectBrief,
} from '../engine/briefBuilder';
import type {
  AnalysisResult,
  ClientQuestion,
  Item,
  ItemSource,
  ItemStatus,
  PathwayContext,
  QuestionTier,
} from '../types/brief';

export type StudioTab = 'requirements' | 'brief' | 'checklist' | 'questions';

interface LiveStudioPanelProps {
  analysis: AnalysisResult;
  pathwayContext: PathwayContext;
  activeTab: StudioTab;
  onChangeTab: (tab: StudioTab) => void;
  selectedItemId: string | null;
  onSelectItem: (id: string) => void;
  brief: FullProjectBrief;
  editedBriefKeys: Set<keyof FullProjectBrief>;
  onChangeBriefSection: (key: keyof FullProjectBrief, value: string) => void;
  onRegenerateSection: (key: keyof FullProjectBrief) => void;
  onRegenerateAllBrief: () => void;
}

const QUESTION_TIER_META: Array<{ tier: QuestionTier; title: string; badgeClass: string }> = [
  { tier: 'must_ask_first', title: 'Must clarify before development', badgeClass: 'tier-badge-first' },
  { tier: 'ask_this_week', title: 'Clarify during planning', badgeClass: 'tier-badge-week' },
  { tier: 'can_decide_later', title: 'Can decide later', badgeClass: 'tier-badge-later' },
];

function formatSourceLabel(source: ItemSource): string {
  if (source === 'clarification' || source === 'answered') return 'Guided Clarification';
  if (source === 'client_reply') return 'Client Reply';
  return 'Original Request';
}

function getStatusBadge(status: ItemStatus): { icon: string; text: string; className: string } {
  switch (status) {
    case 'confirmed':
      return { icon: '✓', text: 'Confirmed', className: 'badge-confirmed' };
    case 'unclear':
      return { icon: '?', text: 'Unclear', className: 'badge-unclear' };
    case 'missing':
      return { icon: '○', text: 'Missing', className: 'badge-missing' };
  }
}

function formatQuestionsText(questions: ClientQuestion[]): string {
  const lines: string[] = ['Hi! Here are a few quick questions to confirm before we begin:'];
  let n = 1;
  for (const meta of QUESTION_TIER_META) {
    const bucket = questions.filter((q) => q.tier === meta.tier);
    if (bucket.length === 0) continue;
    lines.push('', `${meta.title}:`);
    for (const q of bucket) {
      lines.push(`${n}. ${q.question}`);
      n += 1;
    }
  }
  return lines.join('\n');
}

export function LiveStudioPanel({
  analysis,
  pathwayContext,
  activeTab,
  onChangeTab,
  selectedItemId,
  onSelectItem,
  brief,
  editedBriefKeys,
  onChangeBriefSection,
  onRegenerateSection,
  onRegenerateAllBrief,
}: LiveStudioPanelProps) {
  const [reqFilter, setReqFilter] = useState<'all' | ItemStatus>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [checkedTasks, setCheckedTasks] = useState<Record<string, boolean>>({});
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<Set<string> | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const counts = useMemo(() => {
    let confirmed = 0;
    let unclear = 0;
    let missing = 0;
    for (const item of analysis.items) {
      if (item.status === 'confirmed') confirmed += 1;
      else if (item.status === 'unclear') unclear += 1;
      else missing += 1;
    }
    return { confirmed, unclear, missing };
  }, [analysis.items]);

  const filteredItems = useMemo(() => {
    if (reqFilter === 'all') return analysis.items;
    return analysis.items.filter((i) => i.status === reqFilter);
  }, [analysis.items, reqFilter]);

  const deliverablesChecklist = useMemo(
    () =>
      buildDeliverablesChecklist(analysis.items).map((row) => ({
        ...row,
        checked: Boolean(checkedTasks[row.id]),
      })),
    [analysis.items, checkedTasks],
  );

  const completedChecklistCount = deliverablesChecklist.filter((r) => r.checked).length;

  const isQuestionChecked = (id: string) =>
    selectedQuestionIds === null ? true : selectedQuestionIds.has(id);

  const toggleQuestionChecked = (id: string) => {
    setSelectedQuestionIds((prev) => {
      const base = prev ?? new Set(analysis.questions.map((q) => q.id));
      const next = new Set(base);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setCopiedId(null);
    }
  };

  const downloadBriefMarkdown = () => {
    const md = formatFullBriefMarkdown(brief);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'briefready-project-brief.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  const observedElements = (pathwayContext.designAssets ?? []).flatMap((a) =>
    a.observedElements.map((el) => ({ assetName: a.name, element: el })),
  );

  return (
    <div className="studio-column">
      <div className="studio-header">
        <div className="studio-metrics">
          <span className="status-badge badge-confirmed">✓ {counts.confirmed} Confirmed</span>
          <span className="status-badge badge-unclear">? {counts.unclear} Unclear</span>
          <span className="status-badge badge-missing">○ {counts.missing} Missing</span>
          <span className="lock-status-pill" title="Quote Lock enforces exact substring quotes">
            Quote Lock active ({analysis.rejectedCount} rejected)
          </span>
        </div>

        <div className="studio-tabs" role="tablist" aria-label="Live brief workspace views">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'requirements'}
            className={`studio-tab ${activeTab === 'requirements' ? 'studio-tab-active' : ''}`}
            onClick={() => onChangeTab('requirements')}
          >
            Requirements
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'brief'}
            className={`studio-tab ${activeTab === 'brief' ? 'studio-tab-active' : ''}`}
            onClick={() => onChangeTab('brief')}
          >
            Project Brief
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'checklist'}
            className={`studio-tab ${activeTab === 'checklist' ? 'studio-tab-active' : ''}`}
            onClick={() => onChangeTab('checklist')}
          >
            Checklist ({deliverablesChecklist.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'questions'}
            className={`studio-tab ${activeTab === 'questions' ? 'studio-tab-active' : ''}`}
            onClick={() => onChangeTab('questions')}
          >
            Questions ({analysis.questions.length})
          </button>
        </div>
      </div>

      {/* TAB 1: LIVE REQUIREMENTS */}
      {activeTab === 'requirements' && (
        <div className="studio-body" role="tabpanel" aria-label="Live requirements">
          <div className="filter-bar">
            {(['all', 'confirmed', 'unclear', 'missing'] as const).map((filterKey) => (
              <button
                key={filterKey}
                type="button"
                className={`filter-pill ${reqFilter === filterKey ? 'filter-pill-active' : ''}`}
                onClick={() => setReqFilter(filterKey)}
              >
                {filterKey === 'all'
                  ? `All (${analysis.items.length})`
                  : `${filterKey.charAt(0).toUpperCase() + filterKey.slice(1)} (${counts[filterKey]})`}
              </button>
            ))}
          </div>

          <ul className="item-list">
            {filteredItems.map((item: Item) => {
              const badge = getStatusBadge(item.status);
              const isSelected = item.id === selectedItemId;
              const isQuoted = item.quote !== null && item.start !== null && item.end !== null;

              return (
                <li
                  key={item.id}
                  className={`item-card ${isSelected ? 'item-card-selected' : ''}`}
                >
                  <div className="item-card-top">
                    <span className={`status-badge ${badge.className}`}>
                      <span aria-hidden="true">{badge.icon}</span> {badge.text}
                    </span>
                    <span className="kind-tag">
                      {(item.category ?? item.kind).replace(/_/g, ' ')}
                    </span>
                    {item.status !== 'missing' && (
                      <span
                        className={`source-tag ${
                          item.source === 'request' ? 'source-request' : 'source-clarification'
                        }`}
                      >
                        {formatSourceLabel(item.source)}
                      </span>
                    )}
                    {isQuoted && (
                      <span className="quote-lock-tag" title={`Verified offsets ${item.start}–${item.end}`}>
                        Verified ({item.start}–{item.end})
                      </span>
                    )}
                  </div>

                  <div className="item-label">{item.label}</div>

                  {isQuoted ? (
                    <button
                      type="button"
                      className="quote-jump-btn"
                      onClick={() => onSelectItem(item.id)}
                    >
                      Quote: “{item.quote}”
                    </button>
                  ) : (
                    <div className="missing-value">To be confirmed · Not stated by client</div>
                  )}

                  <p className="item-reason">{item.reason}</p>

                  {item.readings && (
                    <div className="readings-grid" aria-label="Possible interpretations">
                      <div className="reading-box">
                        <span className="reading-heading">Reading A</span>
                        <span>{item.readings[0]}</span>
                      </div>
                      <div className="reading-box">
                        <span className="reading-heading">Reading B</span>
                        <span>{item.readings[1]}</span>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          {observedElements.length > 0 && (
            <div className="separate-drawer">
              <div className="separate-drawer-title">
                Observed Sketch Elements (Not Yet Confirmed Requirements)
              </div>
              <p className="micro-note">
                Tagged from uploaded design files — kept strictly separate from confirmed quotes until approved.
              </p>
              <ul className="suggestion-list">
                {observedElements.map((obs, idx) => (
                  <li key={`${obs.assetName}-${obs.element}-${idx}`} className="suggestion-row">
                    <strong>{obs.element}</strong> <span>— observed in {obs.assetName}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {(analysis.suggestions?.length ?? 0) > 0 && (
            <div className="separate-drawer">
              <button
                type="button"
                className="reply-drawer-toggle"
                onClick={() => setShowSuggestions((v) => !v)}
              >
                {showSuggestions ? '▾' : '▸'} Suggested Industry Practices (Unconfirmed — {analysis.suggestions?.length})
              </button>
              {showSuggestions && (
                <ul className="suggestion-list">
                  {analysis.suggestions!.map((sug) => (
                    <li key={sug.id} className="suggestion-row">
                      <strong>{sug.title}</strong>
                      <div className="micro-note">{sug.rationale}</div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: 13-SECTION PROJECT BRIEF */}
      {activeTab === 'brief' && (
        <div className="studio-body" role="tabpanel" aria-label="13-section project brief">
          <div className="studio-toolbar">
            <p className="panel-hint">
              Updates live as you clarify requirements. Unresolved items stay “To be confirmed”.
            </p>
            <div className="action-group">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => copyText('full-brief', formatFullBriefText(brief))}
              >
                {copiedId === 'full-brief' ? '✓ Brief copied' : 'Copy entire brief'}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={downloadBriefMarkdown}
              >
                Export .md
              </button>
              {editedBriefKeys.size > 0 && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={onRegenerateAllBrief}
                >
                  Regenerate all
                </button>
              )}
            </div>
          </div>

          <div className="brief-sections-list">
            {FULL_BRIEF_SECTION_META.map((sec) => {
              const value = brief[sec.key];
              const isTbc = value.trim().toLowerCase() === 'to be confirmed';
              const isEdited = editedBriefKeys.has(sec.key);
              const inputId = `full-brief-${sec.key}`;

              return (
                <div key={sec.key} className="brief-section-card">
                  <div className="brief-section-head">
                    <label htmlFor={inputId} className="brief-field-label">
                      {sec.number}. {sec.label}
                      {isEdited && <span className="edited-pill">Edited</span>}
                    </label>
                    <div className="action-group">
                      {isEdited && (
                        <button
                          type="button"
                          className="btn-link"
                          onClick={() => onRegenerateSection(sec.key)}
                        >
                          Sync from confirmed
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn-link"
                        onClick={() => copyText(`sec-${sec.key}`, `${sec.number}. ${sec.label}\n${value}`)}
                      >
                        {copiedId === `sec-${sec.key}` ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  </div>
                  <textarea
                    id={inputId}
                    rows={sec.rows}
                    className={`brief-input ${isTbc ? 'brief-input-tbc' : ''}`}
                    value={value}
                    onChange={(e) => onChangeBriefSection(sec.key, e.target.value)}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: INTERACTIVE DELIVERABLES CHECKLIST */}
      {activeTab === 'checklist' && (
        <div className="studio-body" role="tabpanel" aria-label="Deliverables checklist">
          <div className="studio-toolbar">
            <span className="panel-hint">
              {completedChecklistCount} of {deliverablesChecklist.length} project tasks completed
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() =>
                copyText('checklist', formatChecklistText(deliverablesChecklist))
              }
            >
              {copiedId === 'checklist' ? '✓ Checklist copied' : 'Copy checklist'}
            </button>
          </div>

          <ul className="checklist-list">
            {deliverablesChecklist.map((row) => (
              <li key={row.id} className="checklist-item interactive-check">
                <label className="question-check-row">
                  <input
                    type="checkbox"
                    checked={row.checked}
                    onChange={() =>
                      setCheckedTasks((prev) => ({ ...prev, [row.id]: !prev[row.id] }))
                    }
                  />
                  <span className={row.checked ? 'task-done-text' : ''}>{row.text}</span>
                </label>
                {row.sourceLabel && (
                  <span className="kind-tag">{row.sourceLabel}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* TAB 4: CLIENT QUESTION GENERATOR */}
      {activeTab === 'questions' && (
        <div className="studio-body" role="tabpanel" aria-label="Client questions">
          <div className="studio-toolbar">
            <p className="panel-hint">
              Client-friendly questions for unresolved requirements. Select and copy for WhatsApp or email.
            </p>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={analysis.questions.filter((q) => isQuestionChecked(q.id)).length === 0}
              onClick={() =>
                copyText(
                  'questions',
                  formatQuestionsText(
                    analysis.questions.filter((q) => isQuestionChecked(q.id)),
                  ),
                )
              }
            >
              {copiedId === 'questions' ? '✓ Questions copied' : 'Copy selected questions'}
            </button>
          </div>

          {analysis.questions.length === 0 ? (
            <div className="done-empty-box">
              ✓ Every tracked decision is clarified! No unresolved client questions remain.
            </div>
          ) : (
            <div className="questions-stack">
              {QUESTION_TIER_META.map((meta) => {
                const bucket = analysis.questions.filter((q) => q.tier === meta.tier);
                if (bucket.length === 0) return null;
                return (
                  <div key={meta.tier} className="tier-column">
                    <div className="tier-header">
                      <span className={`tier-badge ${meta.badgeClass}`}>{meta.title}</span>
                      <span className="tier-count">{bucket.length}</span>
                    </div>
                    <ul className="question-list">
                      {bucket.map((q) => (
                        <li key={q.id} className="question-card">
                          <label className="question-check-row">
                            <input
                              type="checkbox"
                              checked={isQuestionChecked(q.id)}
                              onChange={() => toggleQuestionChecked(q.id)}
                            />
                            <span className="question-text">{q.question}</span>
                          </label>
                          <div className="question-meta">
                            <span className="question-reason">{q.reason}</span>
                            <button
                              type="button"
                              className="btn-link"
                              onClick={() => {
                                onSelectItem(q.itemId);
                                onChangeTab('requirements');
                              }}
                            >
                              View requirement
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
