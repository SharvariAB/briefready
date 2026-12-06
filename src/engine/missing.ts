import type { Item, ProjectType } from '../types/brief';

export function detectProjectType(text: string): ProjectType {
  const lower = text.toLowerCase();
  if (/\b(?:mobile\s+app|ios\s+app|android\s+app|iphone\s+app|ios\s+and\s+android|react\s+native|flutter)\b/.test(lower)) {
    return 'mobile_app';
  }
  if (/\b(?:website|web\s*site|web\s*app|landing\s+page|webpage|e-?commerce|shopify|wordpress|portal)\b/.test(lower)) {
    return 'website';
  }
  return 'other';
}

export function detectMissingDecisions(
  text: string,
  confirmedItems: Item[],
  projectType: ProjectType,
): Item[] {
  const lower = text.toLowerCase();
  const missing: Item[] = [];

  const hasFeature = confirmedItems.some((i) => i.kind === 'feature');
  const hasDate = confirmedItems.some((i) => i.kind === 'date');
  const hasBudget = confirmedItems.some(
    (i) => i.kind === 'constraint' && i.label.toLowerCase().startsWith('budget'),
  );
  const hasContentOwner =
    confirmedItems.some(
      (i) =>
        i.kind === 'responsibility' &&
        /\b(?:provide|send|supply|write|photos?|images?|copy|text|content|assets?|menu)\b/i.test(
          i.quote ?? '',
        ),
    ) || /\b(?:copywriting|we have content|content ready|assets ready)\b/.test(lower);

  const hasPagesOrScreens =
    /\b\d+\s*(?:\+\s*)?(?:pages?|screens?|views?|tabs?)\b/.test(lower) ||
    /\b(?:one[- ]page|single[- ]page|multi[- ]page)\b/.test(lower);

  const hasDefinitionOfDone =
    /\b(?:definition of done|acceptance criteria|sign[- ]?off|qa tested|lighthouse|deployed to|app store submission|launched on)\b/.test(
      lower,
    );

  const hasHostingOrPlatform =
    projectType === 'mobile_app'
      ? /\b(?:app store|play store|testflight|apk|ipa)\b/.test(lower)
      : /\b(?:hosting|domain|vercel|netlify|cloudflare|aws|godaddy|wordpress\.com|shopify)\b/.test(lower);

  const hasAudience =
    /\b(?:target audience|customers are|built for|aimed at|b2b|b2c|patients|students|shoppers|small business)\b/.test(
      lower,
    );

  if (!hasPagesOrScreens) {
    missing.push({
      id: 'missing-pages',
      kind: 'decision',
      label: projectType === 'mobile_app' ? 'Number of screens: To be confirmed' : 'Number of pages: To be confirmed',
      status: 'missing',
      quote: null,
      start: null,
      end: null,
      source: 'request',
      reason:
        projectType === 'mobile_app'
          ? 'No screen count or navigation structure is specified.'
          : 'No page count or sitemap is specified.',
      options: ['1–3', '4–7', '8+', 'Not sure yet'],
    });
  }

  if (!hasFeature) {
    missing.push({
      id: 'missing-features',
      kind: 'decision',
      label: 'Required features: To be confirmed',
      status: 'missing',
      quote: null,
      start: null,
      end: null,
      source: 'request',
      reason: 'No specific features (e.g., contact form, login, payments, CMS) were named.',
      options: ['Contact form only', 'CMS / Blog', 'Booking / Payments', 'Not sure yet'],
    });
  }

  if (!hasContentOwner) {
    missing.push({
      id: 'missing-content-provider',
      kind: 'decision',
      label: 'Content provider (copy & images): To be confirmed',
      status: 'missing',
      quote: null,
      start: null,
      end: null,
      source: 'request',
      reason: 'Text does not say who supplies copy, images, and brand assets.',
      options: ['Client provides all content', 'Agency writes copy / sources photos', 'Mixed / shared'],
    });
  }

  if (!hasDate) {
    missing.push({
      id: 'missing-deadline',
      kind: 'decision',
      label: 'Target deadline: To be confirmed',
      status: 'missing',
      quote: null,
      start: null,
      end: null,
      source: 'request',
      reason: 'No concrete launch date or timeframe (e.g., exact date or week count) is given.',
      options: ['Within 1 week', '2–4 weeks', '1–2 months', 'Flexible'],
    });
  }

  if (!hasBudget) {
    missing.push({
      id: 'missing-budget',
      kind: 'decision',
      label: 'Budget: To be confirmed',
      status: 'missing',
      quote: null,
      start: null,
      end: null,
      source: 'request',
      reason: 'No budget ceiling or price range was stated.',
      options: ['Under $1,000', '$1,000–$3,000', '$3,000–$10,000', 'Not disclosed yet'],
    });
  }

  if (!hasDefinitionOfDone) {
    missing.push({
      id: 'missing-dod',
      kind: 'decision',
      label: 'Definition of done: To be confirmed',
      status: 'missing',
      quote: null,
      start: null,
      end: null,
      source: 'request',
      reason: 'No sign-off criteria, handoff deliverable, or launch milestone is defined.',
      options: ['Deployed live + tested', 'Design + source code handoff', 'Store submission ready'],
    });
  }

  if (!hasHostingOrPlatform && projectType !== 'other') {
    missing.push({
      id: 'missing-hosting',
      kind: 'decision',
      label:
        projectType === 'mobile_app'
          ? 'App store release ownership: To be confirmed'
          : 'Hosting & domain ownership: To be confirmed',
      status: 'missing',
      quote: null,
      start: null,
      end: null,
      source: 'request',
      reason:
        projectType === 'mobile_app'
          ? 'Apple/Google developer account ownership is not mentioned.'
          : 'Domain registration and hosting setup ownership are not mentioned.',
    });
  }

  if (!hasAudience) {
    missing.push({
      id: 'missing-audience',
      kind: 'decision',
      label: 'Target audience: To be confirmed',
      status: 'missing',
      quote: null,
      start: null,
      end: null,
      source: 'request',
      reason: 'Intended users or customer segment are not described.',
    });
  }

  return missing;
}
