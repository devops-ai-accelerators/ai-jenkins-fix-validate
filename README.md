Here’s a polished and comprehensive `README.md` tailored for your AI-powered Jenkins troubleshooting dashboard, Shakil. It’s structured for clarity, professionalism, and stakeholder confidence:

---

# 🧠 Jenkins AI Troubleshooting Dashboard

An intelligent, full-stack Node.js application that automates Jenkins build failure analysis using Mistral AI and applies fixes directly to GitHub. Designed for DevOps teams seeking operational clarity, faster remediation, and seamless CI/CD workflows.

---

## 📌 Features

- 🔍 View failed Jenkins builds in a clean dashboard
- 📄 Inspect detailed console logs
- 🤖 Get AI-generated recommendations and corrected Jenkinsfiles
- 🚀 Apply fixes directly to GitHub with one click
- 🧠 Powered by Mistral AI for deterministic, actionable insights

---

## 🎯 Purpose

This tool eliminates manual log parsing and trial-and-error debugging by integrating Jenkins, Mistral AI, and GitHub into a unified troubleshooting workflow. It empowers developers to resolve CI/CD issues faster and with greater confidence.

---

## 🏗️ Architecture Overview

![Architecture Diagram](attachment:jenkins_ai_architecture.png)

### 🔄 Flow Summary

1. User accesses dashboard via browser
2. Express server fetches failed builds from Jenkins
3. Console logs are downloaded and stored locally
4. Logs sent to Mistral AI for analysis
5. AI returns recommendation and corrected Jenkinsfile
6. User views and applies fix via GitHub API

---

## ⚙️ Tech Stack

- **Backend**: Node.js + Express
- **Frontend**: HTML + CSS (server-rendered)
- **AI Engine**: Mistral AI
- **CI/CD Source**: Jenkins
- **Version Control**: GitHub
- **Storage**: Local filesystem for logs

---

## 🚀 Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/jenkins-ai-dashboard.git
cd jenkins-ai-dashboard
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create two files:

#### `.env`
```env
JENKINS_URL=https://your-jenkins-url
JENKINS_USER=admin
JENKINS_TOKEN=your-token
GITHUB_TOKEN=your-github-token
GITHUB_REPO=your-username/your-repo
```

#### `.env.mistral.ai`
```env
MISTRAL_API_KEY=your-mistral-key
```

### 4. Run the Server

```bash
node app.js
```

### 5. Access the Dashboard

Visit: `http://localhost:3001/jenkinsfix`

---

## 📁 File Structure

```
project-root/
├── app.js
├── jenkins_logs/
├── .env
├── .env.mistral.ai
```

---

## 📡 API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/jenkinsfix` | GET | Dashboard view |
| `/jenkinsfix/recommendation/:buildNumber` | GET | Fetch AI recommendation |
| `/jenkinsfix/apply-fix/:buildNumber` | POST | Apply fix to GitHub |

---

## 🧪 Usage Guide

- Click “Show Jenkins Logs” to inspect errors
- Click “Show me AI recommendation” to get suggestions
- Click “Apply Fix” to commit corrected Jenkinsfile to GitHub

---

## 🛡️ Security Notes

- SSL verification is disabled for Jenkins (can be hardened)
- GitHub commits use base64 encoding and SHA validation
- Ensure `.env` files are excluded from version control

---

## 🤝 Contributing

Pull requests are welcome. For major changes, please open an issue first to discuss what you’d like to change.

---

## 📄 License

[MIT](LICENSE)

---

Would you like me to scaffold a GitHub Actions workflow or add badges for build status and linting next?
