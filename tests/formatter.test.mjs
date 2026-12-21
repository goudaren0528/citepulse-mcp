import test from 'node:test';
import assert from 'node:assert/strict';
import { buildAgentFixTaskMarkdown, formatTerminalSummary } from '../dist/formatter.js';

function makeReport() {
  return {
    auditId: 'audit-123',
    domain: 'example.com',
    url: 'https://example.com/',
    totalScore: 62,
    grade: 'D',
    breakdown: [
      {
        key: 'ai_crawlers',
        label: 'AI Crawler Access',
        score: 4,
        maxScore: 20,
        status: 'fail',
        summary: 'AI crawlers are blocked by robots.txt.',
        checks: [
          {
            label: 'Allow GPTBot',
            passed: false,
            detail: 'robots.txt blocks GPTBot from crawling this site.',
          },
          {
            label: 'Allow ClaudeBot',
            passed: true,
            detail: 'ClaudeBot is allowed.',
          },
        ],
      },
      {
        key: 'structured_data',
        label: 'Structured Data',
        score: 10,
        maxScore: 15,
        status: 'warn',
        summary: 'Organization JSON-LD is missing.',
        checks: [
          {
            label: 'Organization schema',
            passed: false,
            detail: 'No Organization JSON-LD object was detected.',
          },
        ],
      },
      {
        key: 'llms_txt',
        label: 'llms.txt',
        score: 10,
        maxScore: 10,
        status: 'pass',
        summary: 'llms.txt is available.',
        checks: [{ label: 'llms.txt', passed: true, detail: 'Found at /llms.txt.' }],
      },
    ],
    recommendations: {
      priorityActions: ['INTERNAL_PRIORITY_ACTION'],
      fixes: [
        {
          id: 'robots',
          title: 'Internal robots title',
          filename: 'robots.txt',
          language: 'txt',
          description: 'Allow the five AI crawlers in robots.txt.',
          code: 'User-agent: GPTBot\nAllow: /',
          needed: true,
          copyable: false,
        },
        {
          id: 'llms',
          title: 'Internal llms title',
          filename: 'llms.txt',
          language: 'markdown',
          description: 'Create an llms.txt index.',
          code: 'MUST_NOT_APPEAR_IN_TASK',
          needed: false,
        },
      ],
      botStatuses: [
        {
          bot: 'GPTBot',
          vendor: 'OpenAI',
          allowed: false,
          matchedRule: 'User-agent: GPTBot Disallow: /',
        },
        { bot: 'OAI-SearchBot', vendor: 'OpenAI', allowed: true, matchedRule: null },
        { bot: 'ClaudeBot', vendor: 'Anthropic', allowed: true, matchedRule: null },
        { bot: 'PerplexityBot', vendor: 'Perplexity', allowed: true, matchedRule: null },
        { bot: 'Google-Extended', vendor: 'Google', allowed: true, matchedRule: null },
      ],
      detectedSchemaTypes: ['INTERNAL_SCHEMA_TYPE'],
      llmsIssues: ['INTERNAL_LLMS_ISSUE'],
    },
    createdAt: '2026-12-21T00:00:00.000Z',
    cached: true,
    internalSecret: 'INTERNAL_TOP_SECRET',
  };
}

test('buildAgentFixTaskMarkdown emits the complete task without internal report fields', () => {
  const markdown = buildAgentFixTaskMarkdown(makeReport());

  assert.match(markdown, /^# AI Search Readiness Fix Task — example\.com/);
  assert.match(markdown, /Audited URL: https:\/\/example\.com\//);
  assert.match(markdown, /CitePulse Technical Score: 62\/100 \(Grade D\)/);
  assert.match(markdown, /## Failing \/ Warning Checks/);
  assert.match(markdown, /### AI Crawler Access \(4\/20 — fail\)/);
  assert.match(markdown, /\*\*Allow GPTBot\*\*: robots\.txt blocks GPTBot/);
  assert.match(markdown, /\*\*Organization schema\*\*: No Organization JSON-LD/);
  assert.match(markdown, /## AI Crawler Status/);
  assert.match(markdown, /\*\*GPTBot\*\* \(OpenAI\): Blocked/);
  assert.match(markdown, /## Required File Changes \(Apply Only Needed Fixes\)/);
  assert.match(markdown, /### robots\.txt/);
  assert.match(markdown, /Allow the five AI crawlers in robots\.txt\./);
  assert.match(markdown, /```txt\nUser-agent: GPTBot\nAllow: \/\n```/);
  assert.match(markdown, /Review this template manually against your live page facts/);
  assert.match(markdown, /## Verification After Deploy/);
  assert.match(markdown, /Deploy the changes to production\./);
  assert.match(
    markdown,
    /lint_ai_readiness\(url="https:\/\/example\.com\/", forceRefresh=true\)/
  );

  for (const internalValue of [
    'INTERNAL_PRIORITY_ACTION',
    'INTERNAL_SCHEMA_TYPE',
    'INTERNAL_LLMS_ISSUE',
    'INTERNAL_TOP_SECRET',
    'Internal robots title',
    'Internal llms title',
    'MUST_NOT_APPEAR_IN_TASK',
    'createdAt',
    'detectedSchemaTypes',
    'llmsIssues',
    'internalSecret',
  ]) {
    assert.equal(markdown.includes(internalValue), false, `leaked internal value: ${internalValue}`);
  }
});

test('formatTerminalSummary renders a clean summary without invalid scalar text', () => {
  const summary = formatTerminalSummary(makeReport());

  assert.match(summary, /^CitePulse AI Search Readiness Audit — example\.com/);
  assert.match(summary, /URL: https:\/\/example\.com\//);
  assert.match(summary, /Score: 62\/100 \(Grade D\) \[24h cached\]/);
  assert.match(summary, /Report: https:\/\/citepulse\.pro\/audit\/audit-123/);
  assert.match(summary, /\[FAIL\] AI Crawler Access: 4\/20 — AI crawlers are blocked/);
  assert.match(summary, /\[WARN\] Structured Data: 10\/15 — Organization JSON-LD is missing/);
  assert.match(summary, /\[PASS\] llms\.txt: 10\/10 — llms\.txt is available/);
  assert.match(summary, /GPTBot \(OpenAI\): Blocked \(User-agent: GPTBot Disallow: \/\)/);
  assert.match(summary, /Needed Fixes \(1\): robots\.txt/);
  assert.match(summary, /--agent-spec/);
  assert.doesNotMatch(summary, /\b(?:undefined|NaN)\b/i);
});
