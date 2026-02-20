# AI Cold Email Writer

AI-powered cold email generator for sales outreach.

## Features
- Generate 3 personalized cold email variants + subject lines
- Free tier: 1 generation per day
- Paid tier: Unlimited at $4.99/month
- Lead capture built-in
- Dark theme, mobile-responsive UI

## Local Development

```bash
npm install
OPENAI_API_KEY=your_key_here npm start
```

Visit `http://localhost:3000`

## Deploy to Railway

1. **Initialize Git**
```bash
git init
git add .
git commit -m "Initial deploy"
```

2. **Create GitHub Repo**
```bash
gh repo create divinesuccessflow/ai-cold-email-writer --public --source=. --push
```

3. **Deploy to Railway**
- Install Railway CLI: `npm install -g @railway/cli`
- Login: `railway login`
- Initialize: `railway init`
- Add environment variable: `railway variables set OPENAI_API_KEY=your_key_here`
- Deploy: `railway up`
- Add domain: Configure custom domain in Railway dashboard

## Environment Variables

- `OPENAI_API_KEY` - OpenAI API key (optional, falls back to templates)
- `PORT` - Port to run on (default: 3000)

## Tech Stack
- Node.js + Express
- Vanilla HTML/CSS/JS
- OpenAI GPT-3.5-turbo

---
**Powered by Divine Success Flow**
