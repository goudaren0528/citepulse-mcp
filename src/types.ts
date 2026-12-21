export type AiBotName =
  | 'GPTBot'
  | 'OAI-SearchBot'
  | 'ClaudeBot'
  | 'PerplexityBot'
  | 'Google-Extended';

export interface CrawlerBotStatus {
  bot: AiBotName;
  vendor: string;
  allowed: boolean;
  matchedRule: string | null;
}

export interface AuditDimension {
  key:
    | 'ai_crawlers'
    | 'structured_data'
    | 'content_structure'
    | 'metadata_canonical'
    | 'sitemap_crawlability'
    | 'llms_txt';
  label: string;
  score: number;
  maxScore: number;
  status: 'pass' | 'warn' | 'fail';
  summary: string;
  checks: Array<{
    label: string;
    passed: boolean;
    detail: string;
  }>;
}

export interface FixSnippet {
  id: 'robots' | 'schema' | 'llms' | 'meta';
  title: string;
  filename: string;
  language: 'txt' | 'json' | 'markdown' | 'html';
  description: string;
  code: string;
  needed: boolean;
  copyable?: boolean;
}

export interface AuditReport {
  auditId: string;
  domain: string;
  url: string;
  totalScore: number;
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  breakdown: AuditDimension[];
  recommendations: {
    priorityActions: string[];
    fixes: FixSnippet[];
    botStatuses: CrawlerBotStatus[];
    detectedSchemaTypes?: string[];
    llmsIssues?: string[];
  };
  createdAt: string;
  cached: boolean;
}
