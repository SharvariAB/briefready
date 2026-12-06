export type ItemKind =
  | 'deliverable'
  | 'feature'
  | 'constraint'
  | 'date'
  | 'responsibility'
  | 'decision';

export type ItemStatus = 'confirmed' | 'unclear' | 'missing';

export type ItemSource = 'request' | 'client_reply' | 'answered';

export interface Item {
  id: string;
  kind: ItemKind;
  label: string;
  status: ItemStatus;
  quote: string | null;
  start: number | null;
  end: number | null;
  source: ItemSource;
  reason: string;
  options?: string[];
  readings?: [string, string];
}

export type QuestionTier = 'must_ask_first' | 'ask_this_week' | 'can_decide_later';

export interface ClientQuestion {
  id: string;
  itemId: string;
  tier: QuestionTier;
  question: string;
  reason: string;
}

export type ProjectType = 'website' | 'mobile_app' | 'other';

export interface AnalysisNotice {
  level: 'info' | 'warning' | 'error';
  message: string;
}

export interface AnalysisResult {
  sourceText: string;
  projectType: ProjectType;
  items: Item[];
  questions: ClientQuestion[];
  rejectedCount: number;
  notice: AnalysisNotice | null;
}

export interface Analyzer {
  analyze(text: string): AnalysisResult;
}
