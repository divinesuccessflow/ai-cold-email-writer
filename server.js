const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

const LEADS_FILE = path.join(__dirname, 'leads.json');
const USAGE_FILE = path.join(__dirname, 'usage.json');

if (!fs.existsSync(LEADS_FILE)) {
  fs.writeFileSync(LEADS_FILE, JSON.stringify([], null, 2));
}

if (!fs.existsSync(USAGE_FILE)) {
  fs.writeFileSync(USAGE_FILE, JSON.stringify({}, null, 2));
}

app.post('/api/capture-lead', (req, res) => {
  try {
    const { name, email } = req.body;
    
    if (!name || !email) {
      return res.status(400).json({ error: 'Name and email are required' });
    }
    
    const leads = JSON.parse(fs.readFileSync(LEADS_FILE, 'utf-8'));
    leads.push({
      name,
      email,
      timestamp: new Date().toISOString(),
      app: 'cold-email-writer'
    });
    fs.writeFileSync(LEADS_FILE, JSON.stringify(leads, null, 2));
    
    res.json({ success: true });
  } catch (error) {
    console.error('Lead capture error:', error);
    res.status(500).json({ error: 'Failed to capture lead' });
  }
});

app.post('/api/generate-emails', async (req, res) => {
  try {
    const { targetCompany, role, valueProp, email, isPaid } = req.body;
    
    if (!targetCompany || !role || !valueProp || !email) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    
    // Rate limiting for free users (1 per day)
    if (!isPaid) {
      const usage = JSON.parse(fs.readFileSync(USAGE_FILE, 'utf-8'));
      const userKey = email.toLowerCase();
      const today = new Date().toISOString().split('T')[0];
      
      if (usage[userKey] && usage[userKey].date === today) {
        return res.status(429).json({ 
          error: 'Daily free limit reached. Upgrade to unlimited for $4.99/month',
          upgradeUrl: 'https://buy.stripe.com/test_aEU5mL5MBekg2jue8c'
        });
      }
      
      usage[userKey] = { date: today, count: 1 };
      fs.writeFileSync(USAGE_FILE, JSON.stringify(usage, null, 2));
    }
    
    let emails = [];
    
    if (process.env.OPENAI_API_KEY) {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [
            {
              role: 'system',
              content: 'You are an expert cold email copywriter. Generate 3 different cold email variants with subject lines. Make them personalized, value-focused, and concise (under 150 words each).'
            },
            {
              role: 'user',
              content: `Generate 3 cold email variants for:\n\nTarget Company: ${targetCompany}\nRole/Contact: ${role}\nMy Value Proposition: ${valueProp}\n\nFormat each email as:\nSUBJECT: [subject line]\n\n[email body]\n\n---`
            }
          ],
          temperature: 0.8,
          max_tokens: 1200
        })
      });
      
      if (response.ok) {
        const data = await response.json();
        const content = data.choices[0].message.content;
        emails = parseEmails(content);
      } else {
        throw new Error('OpenAI API error');
      }
    } else {
      emails = generateEmailTemplates(targetCompany, role, valueProp);
    }
    
    res.json({ emails });
  } catch (error) {
    console.error('Email generation error:', error);
    res.status(500).json({ error: 'Failed to generate emails. Please try again.' });
  }
});

function parseEmails(content) {
  const sections = content.split('---').filter(s => s.trim());
  return sections.map(section => {
    const lines = section.trim().split('\n');
    const subjectLine = lines.find(l => l.startsWith('SUBJECT:'));
    const subject = subjectLine ? subjectLine.replace('SUBJECT:', '').trim() : 'Collaboration Opportunity';
    const body = lines.filter(l => !l.startsWith('SUBJECT:')).join('\n').trim();
    return { subject, body };
  }).slice(0, 3);
}

function generateEmailTemplates(company, role, valueProp) {
  return [
    {
      subject: `Quick question about ${company}'s growth`,
      body: `Hi ${role},\n\nI noticed ${company} is growing rapidly, and I thought I could help.\n\n${valueProp}\n\nWould you be open to a quick 15-minute call this week to explore if there's a fit?\n\nBest regards`
    },
    {
      subject: `Helping ${company} achieve [specific goal]`,
      body: `Hi ${role},\n\nI work with companies like ${company} to ${valueProp.toLowerCase()}.\n\nWe've helped similar businesses achieve [specific result]. Would love to share how we could do the same for you.\n\nInterested in a brief conversation?\n\nCheers`
    },
    {
      subject: `${company} + [Your Solution] = ?`,
      body: `Hi ${role},\n\nShort and sweet: ${valueProp}\n\nI'd love to show you how this could benefit ${company}.\n\n15 minutes this week?\n\nThanks`
    }
  ];
}

app.listen(PORT, () => {
  console.log(`AI Cold Email Writer running on port ${PORT}`);
});
