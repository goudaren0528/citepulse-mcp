import type { AuditReport, FixSnippet } from './types.js';

function codeFenceLanguage(language: FixSnippet['language']): string {
  switch (language) {
    case 'json':
      return 'json';
    case 'html':
      return 'html';
    case 'markdown':
      return 'markdown';
    case 'txt':
    default:
      return 'txt';
  }
}

export function buildAgentFixTaskMarkdown(report: AuditReport): string {
  const lines: string[] = [
    `# AI Search Readiness Fix Task — ${report.domain}`,
    '',
    `- Audited URL: ${report.url}`,
    `- CitePulse Technical Score: ${report.totalScore}/100 (Grade ${report.grade})`,
    `- Full Report Path: citepulse.pro/audit/${report.auditId}`,
    '',
    '## Failing / Warning Checks',
  ];

  const nonPassingDimensions = report.breakdown.filter(
    (dim) => dim.status !== 'pass' || dim.checks.some((chk) => !chk.passed)
  );

  if (nonPassingDimensions.length === 0) {
    lines.push('All technical checks passed in this snapshot.');
  } else {
    for (const dim of nonPassingDimensions) {
      lines.push(`### ${dim.label} (${dim.score}/${dim.maxScore} — ${dim.status})`);
      const failedChecks = dim.checks.filter((chk) => !chk.passed);
      if (failedChecks.length === 0) {
        lines.push(`- ${dim.summary}`);
      } else {
        for (const chk of failedChecks) {
          lines.push(`- [ ] **${chk.label}**: ${chk.detail}`);
        }
      }
      lines.push('');
    }
    if (lines[lines.length - 1] === '') {
      lines.pop();
    }
  }

  lines.push('', '## AI Crawler Status');
  const blockedBots = report.recommendations.botStatuses.filter((bot) => !bot.allowed);
  if (blockedBots.length === 0) {
    lines.push('All 5 AI crawlers allowed.');
  } else {
    for (const bot of blockedBots) {
      const rule = bot.matchedRule ? ` (${bot.matchedRule})` : '';
      lines.push(`- **${bot.bot}** (${bot.vendor}): Blocked${rule}`);
    }
  }

  lines.push('', '## Required File Changes (Apply Only Needed Fixes)');
  const neededFixes = report.recommendations.fixes.filter((fix) => fix.needed);
  if (neededFixes.length === 0) {
    lines.push('No required file changes detected in this snapshot.');
  } else {
    for (const fix of neededFixes) {
      lines.push(`### ${fix.filename}`);
      lines.push(fix.description);
      if (fix.copyable === false) {
        lines.push('_Note: Review this template manually against your live page facts before applying._');
      }
      const trimmedCode = fix.code.trim();
      if (trimmedCode.length > 0) {
        lines.push('');
        lines.push(`\`\`\`${codeFenceLanguage(fix.language)}`);
        lines.push(trimmedCode);
        lines.push('```');
      }
      lines.push('');
    }
    if (lines[lines.length - 1] === '') {
      lines.pop();
    }
  }

  lines.push(
    '',
    '## Verification After Deploy',
    '1. Deploy the changes to production.',
    `2. Re-run \`lint_ai_readiness(url="${report.url}", forceRefresh=true)\` (or re-check at https://citepulse.pro/aeo-checker) and confirm all targeted checks pass.`
  );

  return lines.join('\n');
}

export function formatTerminalSummary(report: AuditReport): string {
  const lines: string[] = [
    `CitePulse AI Search Readiness Audit — ${report.domain}`,
    `URL: ${report.url}`,
    `Score: ${report.totalScore}/100 (Grade ${report.grade})${report.cached ? ' [24h cached]' : ''}`,
    `Report: https://citepulse.pro/audit/${report.auditId}`,
    '',
    'Dimensions:',
  ];

  for (const dim of report.breakdown) {
    const icon = dim.status === 'pass' ? 'PASS' : dim.status === 'warn' ? 'WARN' : 'FAIL';
    lines.push(`  [${icon}] ${dim.label}: ${dim.score}/${dim.maxScore} — ${dim.summary}`);
  }

  lines.push('', 'AI Crawlers:');
  for (const bot of report.recommendations.botStatuses) {
    lines.push(`  - ${bot.bot} (${bot.vendor}): ${bot.allowed ? 'Allowed' : `Blocked (${bot.matchedRule || 'disallowed'})`}`);
  }

  const neededFixes = report.recommendations.fixes.filter((f) => f.needed);
  if (neededFixes.length > 0) {
    lines.push('', `Needed Fixes (${neededFixes.length}): ${neededFixes.map((f) => f.filename).join(', ')}`);
    lines.push('Tip: re-run with --agent-spec to print a Markdown fix task for Claude Code / Cursor.');
  } else {
    lines.push('', 'No required technical file changes detected.');
  }

  return lines.join('\n');
}
