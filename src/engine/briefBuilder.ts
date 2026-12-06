import type { Item } from '../types/brief';

export interface BriefDraft {
  deliverables: string;
  features: string;
  timeline: string;
  budgetAndConstraints: string;
  responsibilities: string;
  pagesAndScope: string;
  definitionOfDone: string;
}

export const BRIEF_FIELD_META: Array<{ key: keyof BriefDraft; label: string; rows?: number }> = [
  { key: 'deliverables', label: 'Confirmed Deliverable(s)', rows: 2 },
  { key: 'features', label: 'Confirmed Features', rows: 2 },
  { key: 'timeline', label: 'Timeline / Deadline', rows: 1 },
  { key: 'budgetAndConstraints', label: 'Budget & Constraints', rows: 2 },
  { key: 'responsibilities', label: 'Responsibilities', rows: 2 },
  { key: 'pagesAndScope', label: 'Pages / Screens', rows: 1 },
  { key: 'definitionOfDone', label: 'Definition of Done', rows: 1 },
];

export function buildBriefDraft(items: Item[]): BriefDraft {
  const confirmed = items.filter((item) => item.status === 'confirmed');

  const joinByKind = (kind: Item['kind']) => {
    const matched = confirmed.filter((item) => item.kind === kind);
    if (matched.length === 0) return 'To be confirmed';
    return matched.map((m) => (m.quote ? `${m.label} ("${m.quote}")` : m.label)).join('\n');
  };

  return {
    deliverables: joinByKind('deliverable'),
    features: joinByKind('feature'),
    timeline: joinByKind('date'),
    budgetAndConstraints: joinByKind('constraint'),
    responsibilities: joinByKind('responsibility'),
    pagesAndScope: 'To be confirmed',
    definitionOfDone: 'To be confirmed',
  };
}

export function formatBriefText(draft: BriefDraft): string {
  return [
    'PROJECT BRIEF (BriefReady)',
    '===========================',
    ...BRIEF_FIELD_META.map((field) => `${field.label}:\n${draft[field.key]}`),
  ].join('\n\n');
}

export interface ChecklistRow {
  id: string;
  checked: boolean;
  text: string;
}

export function buildChecklistRows(items: Item[]): ChecklistRow[] {
  return items.map((item) => {
    if (item.status === 'confirmed') {
      return {
        id: item.id,
        checked: true,
        text: item.quote ? `${item.label} — Quote: "${item.quote}"` : item.label,
      };
    }
    if (item.status === 'unclear') {
      return {
        id: item.id,
        checked: false,
        text: `${item.label} — Clarify before build (To be confirmed)`,
      };
    }
    return {
      id: item.id,
      checked: false,
      text: item.label.includes('To be confirmed') ? item.label : `${item.label}: To be confirmed`,
    };
  });
}

export function formatChecklistText(rows: ChecklistRow[]): string {
  return [
    'PROJECT CHECKLIST (BriefReady)',
    '==============================',
    ...rows.map((row) => `[${row.checked ? 'x' : ' '}] ${row.text}`),
  ].join('\n');
}
