import type { AuthorityId, GermanState, IsoDate, LocalizedText, Purpose } from '../types';

export const REVIEW_STATUSES = ['draft', 'pending_review', 'published', 'needs_update', 'archived'] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export const ARTICLE_CATEGORIES = [
  'authorities',
  'residence',
  'health',
  'housing',
  'finance',
  'study',
  'work',
  'family',
  'everyday',
  'emergency',
] as const;
export type ArticleCategory = (typeof ARTICLE_CATEGORIES)[number];

export interface ArticleSection {
  heading: LocalizedText;
  body?: LocalizedText;
  bullets?: LocalizedText[];
}

/** Structured authority guide, rendered with fixed, translated headings. */
export interface AuthorityGuide {
  authority: AuthorityId;
  whatItDoes: LocalizedText;
  whenNeeded: LocalizedText;
  documents: LocalizedText[];
  howToPrepare: LocalizedText[];
  findOffice: LocalizedText;
  appointment: LocalizedText;
  questionsToAsk: LocalizedText[];
  mistakesToAvoid: LocalizedText[];
}

export interface Article {
  id: string;
  slug: string;
  kind: 'article' | 'authority_guide';
  category: ArticleCategory;
  /** Empty array = relevant to everyone. */
  audiences: Purpose[];
  title: LocalizedText;
  germanTerm?: string;
  summary: LocalizedText;
  sections: ArticleSection[];
  guide?: AuthorityGuide;
  sourceIds: string[];
  scope: { country: 'DE'; states?: GermanState[]; city?: string };
  validFrom: IsoDate;
  validUntil?: IsoDate;
  /** Null = not yet reviewed by a subject-matter expert. */
  lastReviewedAt: IsoDate | null;
  nextReviewAt: IsoDate | null;
  version: number;
  status: ReviewStatus;
  /** Responsible editor (pseudonymous handle), null if unassigned. */
  editor: string | null;
  /** True for content that must be readable without login and offline (e.g. emergencies). */
  essential?: boolean;
  /** True if the content is legally relevant and therefore needs expert review before "published". */
  legallyRelevant: boolean;
}
