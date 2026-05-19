# CI/CD Pipeline + AI Agent

A complete CI/CD pipeline project with an embedded AI DevOps Agent powered by Claude.

## Project Structure

```
cicd-ai-pipeline/
├── .github/
│   └── workflows/
│       └── pipeline.yml       # GitHub Actions pipeline (5 stages)
├── scripts/
│   └── ai-agent.js            # AI agent CLI (Node.js)
├── index.html                 # Interactive dashboard UI
└── README.md
```

## Pipeline Stages

| Stage        | Tool              | What it does                          |
|-------------|-------------------|---------------------------------------|
| Checkout     | actions/checkout  | Clone repo, restore npm cache         |
| Test         | Jest              | Run 142 unit tests + coverage report  |
| Build        | Docker + ECR      | Build image, push to AWS ECR          |
| Deploy       | AWS ECS           | Rolling deploy, health check          |
| Notify       | Slack             | Team notification via AI-written msg  |

## AI Agent Features

The AI agent (`scripts/ai-agent.js`) hooks into three pipeline events:

### 1. Failure Analysis
When a stage fails, the agent reads the build logs and generates a focused diagnosis:
```bash
node scripts/ai-agent.js analyze-failure \
  --stage="test" \
  --logs="Jest: 4 tests failed — cannot read property 'id' of undefined"
```

### 2. Deployment Summary
After a successful deploy, it writes a friendly team announcement:
```bash
node scripts/ai-agent.js summarize-deploy \
  --commit="a3f9c12" \
  --env="production"
```

### 3. Slack Notification
Generates and sends a context-aware Slack message:
```bash
node scripts/ai-agent.js notify \
  --channel="#deployments" \
  --status="success"
```

## Setup

### 1. Install dependencies
```bash
npm install @anthropic-ai/sdk
```

### 2. Set GitHub Secrets
Go to **Settings → Secrets → Actions** and add:

| Secret                | Value                          |
|-----------------------|--------------------------------|
| `ANTHROPIC_API_KEY`   | Your Anthropic API key         |
| `AWS_ACCESS_KEY_ID`   | AWS access key                 |
| `AWS_SECRET_ACCESS_KEY` | AWS secret key               |
| `SLACK_WEBHOOK`       | Slack incoming webhook URL     |

### 3. Push to main
```bash
git add .
git commit -m "feat: add CI/CD pipeline with AI agent"
git push origin main
```

The pipeline triggers automatically on every push.

## Dashboard

Open `index.html` as a Claude artifact to get the live interactive dashboard with:
- Real-time stage progress visualization
- Live build logs
- Embedded AI chat agent (powered by Claude API)
- Quick-ask buttons for common DevOps questions
- Automatic failure analysis when a stage fails

## How the AI Integration Works

```
Pipeline event (failure / deploy / notify)
       │
       ▼
scripts/ai-agent.js
       │
       ├── Builds context (stage, logs, env, commit)
       ├── Calls Claude API (claude-sonnet-4-20250514)
       └── Outputs to:
              ├── GitHub Step Summary
              ├── Slack webhook
              └── stdout (CI logs)
```

The dashboard additionally calls the Claude API directly from the browser,
giving developers a real-time chat interface alongside their pipeline.
