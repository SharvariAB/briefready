import { extractConfirmedItems } from './extract';
import { detectMissingDecisions, detectProjectType } from './missing';
import { applyQuoteLock } from './quoteLock';
import { detectVagueTerms } from './vague';
import type { AnalysisNotice, AnalysisResult, Analyzer, ClientQuestion, Item, QuestionTier } from '../types/brief';

function buildQuestionsFromItems(items: Item[]): ClientQuestion[] {
  const questions: ClientQuestion[] = [];
  let seq = 1;

  for (const item of items) {
    if (item.status === 'confirmed') continue;

    let tier: QuestionTier = 'ask_this_week';
    let question = `Please clarify: ${item.label.replace(/:\s*To be confirmed$/i, '')}`;

    if (item.id === 'missing-deadline' || item.id === 'missing-budget' || item.id === 'missing-features') {
      tier = 'must_ask_first';
    } else if (item.id === 'missing-pages' || item.id === 'missing-content-provider' || item.status === 'unclear') {
      if (/\b(?:quickly|asap|urgent|cheap|affordable)\b/i.test(item.quote ?? '')) {
        tier = 'must_ask_first';
      } else {
        tier = 'ask_this_week';
      }
    } else if (item.id === 'missing-dod' || item.id === 'missing-hosting' || item.id === 'missing-audience') {
      tier = 'can_decide_later';
    }

    if (item.status === 'unclear' && item.quote && item.readings) {
      question = `When you wrote "${item.quote}", did you mean ${item.readings[0].toLowerCase()} or ${item.readings[1].toLowerCase()}?`;
    } else if (item.id === 'missing-pages') {
      question = 'Roughly how many pages or screens do you need (e.g., 1–3, 4–7, or 8+)?';
    } else if (item.id === 'missing-features') {
      question = 'Which specific features are essential for launch (e.g., contact form, booking, login, payments)?';
    } else if (item.id === 'missing-content-provider') {
      question = 'Will you provide the text copy, logo, and photos, or should we create/source them?';
    } else if (item.id === 'missing-deadline') {
      question = 'What is your target launch date or deadline (exact date or number of weeks)?';
    } else if (item.id === 'missing-budget') {
      question = 'What budget range are you aiming for on this project?';
    } else if (item.id === 'missing-dod') {
      question = 'What needs to happen for you to consider the project complete and ready to sign off?';
    } else if (item.id === 'missing-hosting') {
      question = 'Do you already have a domain/hosting account (or developer store account), or should we set that up?';
    } else if (item.id === 'missing-audience') {
      question = 'Who is the primary target audience for this project?';
    }

    questions.push({
      id: `q-${seq++}`,
      itemId: item.id,
      tier,
      question,
      reason: item.reason,
    });
  }

  return questions;
}

export class RuleBasedAnalyzer implements Analyzer {
  analyze(rawText: string): AnalysisResult {
    const trimmed = rawText.trim();

    if (!trimmed) {
      return {
        sourceText: rawText,
        projectType: 'other',
        items: [],
        questions: [],
        rejectedCount: 0,
        notice: {
          level: 'error',
          message: 'Please paste or type a client request before clicking Analyse.',
        },
      };
    }

    if (trimmed.length < 10 || trimmed.split(/\s+/).length < 2) {
      return {
        sourceText: rawText,
        projectType: 'other',
        items: [],
        questions: [],
        rejectedCount: 0,
        notice: {
          level: 'warning',
          message:
            'This request is too short to extract reliable scope items. Paste at least one full sentence (for example: "Build a modern website quickly.").',
        },
      };
    }

    let notice: AnalysisNotice | null = null;
    if (trimmed.length > 5000) {
      notice = {
        level: 'info',
        message: `Long request (${trimmed.length.toLocaleString()} characters) analysed cleanly in-browser.`,
      };
    }

    const rawConfirmed = extractConfirmedItems(rawText, 'request');
    const rawUnclear = detectVagueTerms(rawText, 'request');
    const quoteLocked = applyQuoteLock(rawText, [...rawConfirmed, ...rawUnclear]);

    const confirmedItems = quoteLocked.accepted.filter((i) => i.status === 'confirmed');
    const unclearItems = quoteLocked.accepted.filter((i) => i.status === 'unclear');

    const projectType = detectProjectType(rawText);
    const missingItems = detectMissingDecisions(rawText, confirmedItems, projectType);

    if (confirmedItems.length === 0 && unclearItems.length === 0) {
      const nonAsciiLetters = (trimmed.match(/[^\x00-\x7F]/g) ?? []).length;
      const isLikelyNonEnglish =
        nonAsciiLetters >= 2 ||
        /\b(?:necesitamos|quiero|página|sitio|bonjour|besoin|nous|wir|brauchen|möchten)\b/i.test(
          trimmed,
        );
      notice = {
        level: 'warning',
        message: isLikelyNonEnglish
          ? 'This text appears to be non-English or uses unrecognized phrasing. Rule extraction currently supports English requests; review the missing-decision checklist below or paste an English translation.'
          : 'No explicit deliverables, features, dates, or vague terms were detected in this wording. Review the missing-decision checklist below or paste more project context.',
      };
    }

    const items = [...confirmedItems, ...unclearItems, ...missingItems];
    const questions = buildQuestionsFromItems(items);

    return {
      sourceText: rawText,
      projectType,
      items,
      questions,
      rejectedCount: quoteLocked.rejectedCount,
      notice,
    };
  }
}

export const defaultAnalyzer: Analyzer = new RuleBasedAnalyzer();
