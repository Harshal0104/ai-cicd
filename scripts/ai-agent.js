#!/usr/bin/env node
/**
 * AI DevOps Agent — scripts/ai-agent.js
 * 
 * Uses Claude to analyze pipeline events and generate intelligent summaries,
 * failure diagnostics, and Slack notifications.
 *
 * Usage:
 *   node scripts/ai-agent.js analyze-failure --stage="test" --logs="..."
 *   node scripts/ai-agent.js summarize-deploy --commit="abc123" --env="production"
 *   node scripts/ai-agent.js notify --channel="#deployments" --status="success"
 */

const Anthropic = require('@anthropic-ai/sdk');

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// ── Parse CLI args ────────────────────────────────────────────────
function parseArgs(args) {
  const result = { command: args[2] };
  for (let i = 3; i < args.length; i++) {
    const [key, ...val] = args[i].replace(/^--/, '').split('=');
    result[key] = val.join('=');
  }
  return result;
}

// ── System prompt for the AI DevOps Agent ────────────────────────
const SYSTEM_PROMPT = `You are an expert DevOps AI agent embedded in a CI/CD pipeline.
Your job is to:
1. Analyze pipeline failures and provide clear, actionable fixes
2. Summarize deployments in plain language for the team
3. Generate concise Slack notifications

Rules:
- Be concise and developer-friendly (max 3-4 sentences)
- Always suggest a concrete next step
- Use emoji sparingly for Slack messages only
- Format code with backticks
- Focus on the most likely root cause, not all possibilities`;

// ── Commands ──────────────────────────────────────────────────────

async function analyzeFailure({ stage, logs }) {
  console.log(`\n🤖 AI Agent: Analyzing failure in stage "${stage}"...\n`);

  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 500,
    system: SYSTEM_PROMPT,
    messages: [{
      role: 'user',
      content: `The "${stage}" stage just failed in my CI/CD pipeline.
      
Build logs:
${logs || '(no logs provided)'}

What is the most likely cause and how do I fix it? Be specific.`
    }]
  });

  const analysis = response.content[0].text;
  console.log('── AI Analysis ──────────────────────────────');
  console.log(analysis);
  console.log('─────────────────────────────────────────────\n');

  // Write to GitHub step summary if available
  if (process.env.GITHUB_STEP_SUMMARY) {
    const fs = require('fs');
    fs.appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      `## 🤖 AI Failure Analysis — ${stage}\n\n${analysis}\n`
    );
  }

  return analysis;
}

async function summarizeDeploy({ commit, env }) {
  console.log(`\n🤖 AI Agent: Generating deployment summary...\n`);

  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 300,
    system: SYSTEM_PROMPT,
    messages: [{
      role: 'user',
      content: `Generate a short, friendly deployment summary:
- Commit: ${commit}
- Environment: ${env}
- Status: SUCCESS
- Deployed at: ${new Date().toISOString()}

Keep it to 2 sentences suitable for a team announcement.`
    }]
  });

  const summary = response.content[0].text;
  console.log('── Deployment Summary ───────────────────────');
  console.log(summary);
  console.log('─────────────────────────────────────────────\n');
  return summary;
}

async function notify({ channel, status }) {
  console.log(`\n🤖 AI Agent: Generating Slack notification...\n`);

  const emoji = status === 'success' ? '✅' : '❌';
  const repo = process.env.GITHUB_REPOSITORY || 'myapp';
  const actor = process.env.GITHUB_ACTOR || 'developer';
  const branch = process.env.GITHUB_REF_NAME || 'main';
  const runUrl = `${process.env.GITHUB_SERVER_URL}/${repo}/actions/runs/${process.env.GITHUB_RUN_ID}`;

  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 200,
    system: SYSTEM_PROMPT,
    messages: [{
      role: 'user',
      content: `Write a Slack message for this CI/CD event:
- Status: ${status}
- Repo: ${repo}
- Branch: ${branch}
- Triggered by: ${actor}
- Run URL: ${runUrl}

One short sentence with emoji. Include the run URL as a link.`
    }]
  });

  const message = response.content[0].text;

  // Send to Slack
  if (process.env.SLACK_WEBHOOK) {
    const https = require('https');
    const payload = JSON.stringify({
      channel,
      text: `${emoji} ${message}`,
      username: 'CI/CD AI Agent',
      icon_emoji: ':robot_face:'
    });

    const url = new URL(process.env.SLACK_WEBHOOK);
    const req = https.request({
      hostname: url.hostname,
      path: url.pathname,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': payload.length }
    });
    req.write(payload);
    req.end();
    console.log(`Notification sent to ${channel}`);
  } else {
    console.log('SLACK_WEBHOOK not set — message preview:');
    console.log(`${emoji} ${message}`);
  }
}

// ── Main ──────────────────────────────────────────────────────────
(async () => {
  const args = parseArgs(process.argv);

  if (!process.env.ANTHROPIC_API_KEY) {
    console.error('❌ ANTHROPIC_API_KEY environment variable is not set');
    process.exit(1);
  }

  try {
    switch (args.command) {
      case 'analyze-failure':
        await analyzeFailure(args);
        break;
      case 'summarize-deploy':
        await summarizeDeploy(args);
        break;
      case 'notify':
        await notify(args);
        break;
      default:
        console.error(`Unknown command: ${args.command}`);
        console.error('Available commands: analyze-failure, summarize-deploy, notify');
        process.exit(1);
    }
  } catch (err) {
    console.error('AI Agent error:', err.message);
    process.exit(1);
  }
})();
