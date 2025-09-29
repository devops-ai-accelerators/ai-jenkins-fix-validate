
const axios = require("axios");
const fs = require("fs");
const path = require("path");
const express = require("express");
const dotenv = require("dotenv");
const https = require("https");

dotenv.config();
dotenv.config({ path: ".env.mistral.ai", override: true });

const app = express();
const PORT = process.env.PORT || 3001;

const JENKINS_PORTAL = process.env.JENKINS_PORTAL;
const JENKINS_USER = process.env.JENKINS_USER;
const JENKINS_API_TOKEN = process.env.JENKINS_API_TOKEN;
const JENKINS_JOB_NAME = process.env.JENKINS_JOB_NAME;
const GITHUB_OWNERNAME = process.env.GITHUB_OWNERNAME;
const GITHUB_REPONAME = process.env.GITHUB_REPONAME;
const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const MISTRAL_API_KEY = process.env.MISTRAL_API_KEY;

const logsDir = path.join(__dirname, "jenkins_logs");
if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir);

app.use(express.json());

app.get("/jenkinsfix", async (req, res) => {
    const builds = await fetchFailedBuilds();
    for (const build of builds) {
        const errors = await downloadLogs(build.number, build.url);
        build.errors = errors;
    }

    res.send(`
<!DOCTYPE html>
<html>
<head>
    <title>Jenkins Build Failures & AI Fixes</title>
    <style>
        body { font-family: Arial; background: #f4f7fc; padding: 20px; }
        header { background: #2196F3; color: white; padding: 15px; font-size: 1.8em; text-align: center; }
        table { width: 90%; margin: 20px auto; border-collapse: collapse; }
        th, td { padding: 15px; border: 1px solid #ddd; vertical-align: top; }
        th { background: #1976D2; color: white; text-transform: uppercase; }
        .error-logs { background: #ffeeee; color: red; padding: 10px; border-radius: 5px; display: none; }
        .ai-recommendation-container { background: #222; color: white; padding: 15px; border-radius: 8px; margin-top: 10px; display: none; }
        .section-heading { color: #ff9800; font-weight: bold; font-size: 1.2em; margin-bottom: 10px; }
        .recommendation-content { color: #d5f3ff; margin-bottom: 10px; }
        .apply-fix-btn, .fetch-recommendation-btn { background: #4CAF50; color: white; padding: 10px; border: none; cursor: pointer; margin-top: 10px; }
        .toggle-log-btn { background: #f44336; color: white; padding: 8px; border: none; cursor: pointer; }
        pre { background: #282c34; color: #abb2bf; padding: 10px; border-radius: 5px; overflow-x: auto; }
    </style>
</head>
<body>
    <header>🚀 Jenkins Build Failures & AI Fixes</header>
    <table>
        <thead>
            <tr><th>Build Number</th><th>Status</th><th>Actions</th><th>AI Recommendations</th></tr>
        </thead>
        <tbody>
            ${builds.map(build => `
                <tr>
                    <td>${build.number}</td>
                    <td>${build.result}</td>
                    <td>
                        <button class="toggle-log-btn" onclick="toggleLogs(${build.number})">👁 Show Jenkins Logs</button>
                        <div class="error-logs" id="log-${build.number}">
                            <strong>🔍 Jenkins Error Log:</strong><br>
                            <pre>${build.errors.join("\n")}</pre>
                        </div>
                        <button class="fetch-recommendation-btn" onclick="fetchRecommendation(${build.number})">💡 Show me AI recommendation</button>
                    </td>
                    <td>
                        <div class="ai-recommendation-container" id="recommendation-container-${build.number}">
                            <span class="section-heading">💡 AI Recommendation:</span>
                            <div class="recommendation-content" id="recommendation-text-${build.number}"></div>
                            <span class="section-heading">📝 AI Provided Jenkins File:</span>
                            <pre id="fixed-jenkinsfile-${build.number}"></pre>
                            <button class="apply-fix-btn" onclick="applyFix(${build.number})">✅ Apply Fix</button>
                        </div>
                    </td>
                </tr>
            `).join("")}
        </tbody>
    </table>

    <script>
        function toggleLogs(buildNumber) {
            const el = document.getElementById("log-" + buildNumber);
            el.style.display = el.style.display === "none" ? "block" : "none";
        }

        async function fetchRecommendation(buildNumber) {
            const res = await fetch("/jenkinsfix/recommendation/" + buildNumber);
            const data = await res.json();
            document.getElementById("recommendation-text-" + buildNumber).innerHTML = data.recommendations;
            document.getElementById("fixed-jenkinsfile-" + buildNumber).textContent = data.fixedJenkinsfile;
            document.getElementById("recommendation-container-" + buildNumber).style.display = "block";
        }

        async function applyFix(buildNumber) {
            const res = await fetch("/jenkinsfix/apply-fix/" + buildNumber, { method: "POST" });
            const data = await res.json();
            alert(data.message);
            location.reload();
        }
    </script>
</body>
</html>
    `);
});





async function fetchFailedBuilds() {
    const url = `${JENKINS_PORTAL}/job/${JENKINS_JOB_NAME}/api/json?tree=builds[number,result,url]`;
    const auth = { username: JENKINS_USER, password: JENKINS_API_TOKEN };
    const agent = new https.Agent({ rejectUnauthorized: false });

    try {
        const res = await axios.get(url, {
            auth,
            httpsAgent: agent,
            timeout: 10000
        });

        const failedBuilds = res.data.builds.filter(b => b.result === "FAILURE");
        return failedBuilds.length ? [failedBuilds[0]] : [];
    } catch (error) {
        console.error("❌ Error fetching Jenkins builds:");
        console.error("🔗 URL:", url);
        console.error("🔐 Auth User:", JENKINS_USER);
        console.error("📡 Axios Config:", {
            timeout: 10000,
            httpsAgent: "rejectUnauthorized: false"
        });

        if (error.response) {
            console.error("📥 Response Status:", error.response.status);
            console.error("📥 Response Data:", error.response.data);
        } else if (error.request) {
            console.error("📤 Request made but no response received");
            console.error("📤 Request Details:", error.request);
        } else {
            console.error("⚠️ Error Message:", error.message);
        }

        console.error("🧾 Full Error Stack:", error.stack);
        return [];
    }
}






async function downloadLogs(buildNumber, buildUrl) {
    const logUrl = `${buildUrl}consoleText`;
    const auth = { username: JENKINS_USER, password: JENKINS_API_TOKEN };
    const agent = new https.Agent({ rejectUnauthorized: false });

    try {
        const res = await axios.get(logUrl, {
            auth,
            httpsAgent: agent,
            timeout: 10000
        });

        const logText = res.data;
        const logPath = path.join(logsDir, `build-${buildNumber}.log`);
        fs.writeFileSync(logPath, logText);
        return logText.split("\n");
    } catch (error) {
        console.error(`❌ Error downloading logs for build #${buildNumber}:`, error.message);
        console.error("🧾 Full Error Stack:", error.stack);
        return [`Error downloading logs: ${error.message}`];
    }
}


function buildPrompt(errorLog) {
    return `
You are an expert Jenkins troubleshooting assistant. Given the following Jenkins error log, provide:

1. A clear, actionable recommendation explaining the root cause and how to fix it.
2. A corrected Jenkinsfile that resolves the issue.

⚠️ Important:
- Separate the recommendation and Jenkinsfile using clear section headers.
- Do NOT include any extra commentary outside these two sections.
- Format the Jenkinsfile inside triple backticks (\`\`\`) for easy extraction.

Here is the Jenkins error log:
${errorLog}
`;
}

function extractSections(responseText) {
    const jenkinsfileMatch = responseText.match(/```(?:groovy)?([\s\S]*?)```/);
    const recommendationMatch = responseText.match(/(?:AI\s+)?Recommendation:\s*([\s\S]*?)```/i);

    const recommendations = recommendationMatch
        ? recommendationMatch[1].trim()
        : responseText.split("```")[0].trim();

    const fixedJenkinsfile = jenkinsfileMatch
        ? jenkinsfileMatch[1].trim()
        : "No Jenkinsfile found.";

    return { recommendations, fixedJenkinsfile };
}


app.get("/jenkinsfix/recommendation/:buildNumber", async (req, res) => {
    const buildNumber = req.params.buildNumber;
    console.log(`📥 Received request for AI recommendation for build #${buildNumber}`);

    try {
        const logPath = path.join(logsDir, `build-${buildNumber}.log`);
        const errorLog = fs.readFileSync(logPath, "utf8");

        const prompt = buildPrompt(errorLog);
        console.log("🧠 Sending prompt to Mistral AI...");

        const mistralRes = await axios.post("https://api.mistral.ai/v1/chat/completions", {
            model: "mistral-medium",
            messages: [{ role: "user", content: prompt }],
        }, {
            headers: {
                Authorization: `Bearer ${MISTRAL_API_KEY}`,
                "Content-Type": "application/json"
            }
        });

        const responseText = mistralRes.data.choices[0].message.content;
        console.log("📨 AI response received");

        const { recommendations, fixedJenkinsfile } = extractSections(responseText);
        console.log("✅ Extracted recommendation and Jenkinsfile");

        res.json({ recommendations, fixedJenkinsfile });
    } catch (err) {
        console.error("❌ Error in recommendation endpoint:", err.message);
        res.status(500).json({ error: "Failed to fetch AI recommendation" });
    }
});


app.post("/jenkinsfix/apply-fix/:buildNumber", async (req, res) => {
    const buildNumber = req.params.buildNumber;
    const logPath = path.join(logsDir, `build-${buildNumber}.log`);
    const errorLog = fs.readFileSync(logPath, "utf8");

    const prompt = buildPrompt(errorLog);
    const mistralRes = await axios.post("https://api.mistral.ai/v1/chat/completions", {
        model: "mistral-medium",
        messages: [{ role: "user", content: prompt }],
    }, {
        headers: {
            Authorization: `Bearer ${MISTRAL_API_KEY}`,
            "Content-Type": "application/json"
        }
    });

    const responseText = mistralRes.data.choices[0].message.content;
    const { fixedJenkinsfile } = extractSections(responseText);

    const githubUrl = `https://api.github.com/repos/${GITHUB_OWNERNAME}/${GITHUB_REPONAME}/contents/Jenkinsfile`;
    const getRes = await axios.get(githubUrl, {
        headers: { Authorization: `Bearer ${GITHUB_TOKEN}` }
    });

    const sha = getRes.data.sha;
    const encodedContent = Buffer.from(fixedJenkinsfile).toString("base64");

    await axios.put(githubUrl, {
        message: `AI fix for Jenkins build #${buildNumber}`,
        content: encodedContent,
        sha
    }, {
        headers: { Authorization: `Bearer ${GITHUB_TOKEN}` }
    });

    res.json({ message: "✅ Jenkinsfile updated successfully!" });
});

app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});
[root@ip-10-0-3-19 jenkins_pipeline_fix]# ls -ltr
total 108
-rwxr-xr-x. 1 root root 36404 Sep  2 14:47 package-lock.json
-rwxr-xr-x. 1 root root  3635 Sep  2 14:47 old_index.ejs
-rwxr-xr-x. 1 root root  7515 Sep  2 14:47 old_app.js
-rwxr-xr-x. 1 root root  4448 Sep  2 14:47 index.ejs
-rwxr-xr-x. 1 root root  7591 Sep  2 14:47 app.js_2025_aug_29
-rw-r--r--. 1 root root 11348 Sep  3 10:31 sep3app.js
-rw-r--r--. 1 root root 11370 Sep  3 10:39 app.js
-rwxrwxrwx. 1 root root   210 Sep 23 06:59 jenkins_start.sh
drwxr-xr-x. 2 root root 16384 Sep 23 08:58 jenkins_logs
[root@ip-10-0-3-19 jenkins_pipeline_fix]# cat app.js


const axios = require("axios");
const fs = require("fs");
const path = require("path");
const express = require("express");
const dotenv = require("dotenv");
const https = require("https");

dotenv.config();
dotenv.config({ path: ".env.mistral.ai", override: true });

const app = express();
const PORT = process.env.PORT || 3001;

const JENKINS_PORTAL = process.env.JENKINS_PORTAL;
const JENKINS_USER = process.env.JENKINS_USER;
const JENKINS_API_TOKEN = process.env.JENKINS_API_TOKEN;
const JENKINS_JOB_NAME = process.env.JENKINS_JOB_NAME;
const GITHUB_OWNERNAME = process.env.GITHUB_OWNERNAME;
const GITHUB_REPONAME = process.env.GITHUB_REPONAME;
const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const MISTRAL_API_KEY = process.env.MISTRAL_API_KEY;

const logsDir = path.join(__dirname, "jenkins_logs");
if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir);

app.use(express.json());

app.get("/jenkinsfix", async (req, res) => {
    const builds = await fetchFailedBuilds();
    for (const build of builds) {
        const errors = await downloadLogs(build.number, build.url);
        build.errors = errors;
    }

    res.send(`
<!DOCTYPE html>
<html>
<head>
    <title>Jenkins Build Failures & AI Fixes</title>
    <style>
        body { font-family: Arial; background: #f4f7fc; padding: 20px; }
        header { background: #2196F3; color: white; padding: 15px; font-size: 1.8em; text-align: center; }
        table { width: 90%; margin: 20px auto; border-collapse: collapse; }
        th, td { padding: 15px; border: 1px solid #ddd; vertical-align: top; }
        th { background: #1976D2; color: white; text-transform: uppercase; }
        .error-logs { background: #ffeeee; color: red; padding: 10px; border-radius: 5px; display: none; }
        .ai-recommendation-container { background: #222; color: white; padding: 15px; border-radius: 8px; margin-top: 10px; display: none; }
        .section-heading { color: #ff9800; font-weight: bold; font-size: 1.2em; margin-bottom: 10px; }
        .recommendation-content { color: #d5f3ff; margin-bottom: 10px; }
        .apply-fix-btn, .fetch-recommendation-btn { background: #4CAF50; color: white; padding: 10px; border: none; cursor: pointer; margin-top: 10px; }
        .toggle-log-btn { background: #f44336; color: white; padding: 8px; border: none; cursor: pointer; }
        pre { background: #282c34; color: #abb2bf; padding: 10px; border-radius: 5px; overflow-x: auto; }
    </style>
</head>
<body>
    <header>🚀 Jenkins Build Failures & AI Fixes</header>
    <table>
        <thead>
            <tr><th>Build Number</th><th>Status</th><th>Actions</th><th>AI Recommendations</th></tr>
        </thead>
        <tbody>
            ${builds.map(build => `
                <tr>
                    <td>${build.number}</td>
                    <td>${build.result}</td>
                    <td>
                        <button class="toggle-log-btn" onclick="toggleLogs(${build.number})">👁 Show Jenkins Logs</button>
                        <div class="error-logs" id="log-${build.number}">
                            <strong>🔍 Jenkins Error Log:</strong><br>
                            <pre>${build.errors.join("\n")}</pre>
                        </div>
                        <button class="fetch-recommendation-btn" onclick="fetchRecommendation(${build.number})">💡 Show me AI recommendation</button>
                    </td>
                    <td>
                        <div class="ai-recommendation-container" id="recommendation-container-${build.number}">
                            <span class="section-heading">💡 AI Recommendation:</span>
                            <div class="recommendation-content" id="recommendation-text-${build.number}"></div>
                            <span class="section-heading">📝 AI Provided Jenkins File:</span>
                            <pre id="fixed-jenkinsfile-${build.number}"></pre>
                            <button class="apply-fix-btn" onclick="applyFix(${build.number})">✅ Apply Fix</button>
                        </div>
                    </td>
                </tr>
            `).join("")}
        </tbody>
    </table>

    <script>
        function toggleLogs(buildNumber) {
            const el = document.getElementById("log-" + buildNumber);
            el.style.display = el.style.display === "none" ? "block" : "none";
        }

        async function fetchRecommendation(buildNumber) {
            const res = await fetch("/jenkinsfix/recommendation/" + buildNumber);
            const data = await res.json();
            document.getElementById("recommendation-text-" + buildNumber).innerHTML = data.recommendations;
            document.getElementById("fixed-jenkinsfile-" + buildNumber).textContent = data.fixedJenkinsfile;
            document.getElementById("recommendation-container-" + buildNumber).style.display = "block";
        }

        async function applyFix(buildNumber) {
            const res = await fetch("/jenkinsfix/apply-fix/" + buildNumber, { method: "POST" });
            const data = await res.json();
            alert(data.message);
            location.reload();
        }
    </script>
</body>
</html>
    `);
});





async function fetchFailedBuilds() {
    const url = `${JENKINS_PORTAL}/job/${JENKINS_JOB_NAME}/api/json?tree=builds[number,result,url]`;
    const auth = { username: JENKINS_USER, password: JENKINS_API_TOKEN };
    const agent = new https.Agent({ rejectUnauthorized: false });

    try {
        const res = await axios.get(url, {
            auth,
            httpsAgent: agent,
            timeout: 10000
        });

        const failedBuilds = res.data.builds.filter(b => b.result === "FAILURE");
        return failedBuilds.length ? [failedBuilds[0]] : [];
    } catch (error) {
        console.error("❌ Error fetching Jenkins builds:");
        console.error("🔗 URL:", url);
        console.error("🔐 Auth User:", JENKINS_USER);
        console.error("📡 Axios Config:", {
            timeout: 10000,
            httpsAgent: "rejectUnauthorized: false"
        });

        if (error.response) {
            console.error("📥 Response Status:", error.response.status);
            console.error("📥 Response Data:", error.response.data);
        } else if (error.request) {
            console.error("📤 Request made but no response received");
            console.error("📤 Request Details:", error.request);
        } else {
            console.error("⚠️ Error Message:", error.message);
        }

        console.error("🧾 Full Error Stack:", error.stack);
        return [];
    }
}






async function downloadLogs(buildNumber, buildUrl) {
    const logUrl = `${buildUrl}consoleText`;
    const auth = { username: JENKINS_USER, password: JENKINS_API_TOKEN };
    const agent = new https.Agent({ rejectUnauthorized: false });

    try {
        const res = await axios.get(logUrl, {
            auth,
            httpsAgent: agent,
            timeout: 10000
        });

        const logText = res.data;
        const logPath = path.join(logsDir, `build-${buildNumber}.log`);
        fs.writeFileSync(logPath, logText);
        return logText.split("\n");
    } catch (error) {
        console.error(`❌ Error downloading logs for build #${buildNumber}:`, error.message);
        console.error("🧾 Full Error Stack:", error.stack);
        return [`Error downloading logs: ${error.message}`];
    }
}


function buildPrompt(errorLog) {
    return `
You are an expert Jenkins troubleshooting assistant. Given the following Jenkins error log, provide:

1. A clear, actionable recommendation explaining the root cause and how to fix it.
2. A corrected Jenkinsfile that resolves the issue.

⚠️ Important:
- Separate the recommendation and Jenkinsfile using clear section headers.
- Do NOT include any extra commentary outside these two sections.
- Format the Jenkinsfile inside triple backticks (\`\`\`) for easy extraction.

Here is the Jenkins error log:
${errorLog}
`;
}

function extractSections(responseText) {
    const jenkinsfileMatch = responseText.match(/```(?:groovy)?([\s\S]*?)```/);
    const recommendationMatch = responseText.match(/(?:AI\s+)?Recommendation:\s*([\s\S]*?)```/i);

    const recommendations = recommendationMatch
        ? recommendationMatch[1].trim()
        : responseText.split("```")[0].trim();

    const fixedJenkinsfile = jenkinsfileMatch
        ? jenkinsfileMatch[1].trim()
        : "No Jenkinsfile found.";

    return { recommendations, fixedJenkinsfile };
}


app.get("/jenkinsfix/recommendation/:buildNumber", async (req, res) => {
    const buildNumber = req.params.buildNumber;
    console.log(`📥 Received request for AI recommendation for build #${buildNumber}`);

    try {
        const logPath = path.join(logsDir, `build-${buildNumber}.log`);
        const errorLog = fs.readFileSync(logPath, "utf8");

        const prompt = buildPrompt(errorLog);
        console.log("🧠 Sending prompt to Mistral AI...");

        const mistralRes = await axios.post("https://api.mistral.ai/v1/chat/completions", {
            model: "mistral-medium",
            messages: [{ role: "user", content: prompt }],
        }, {
            headers: {
                Authorization: `Bearer ${MISTRAL_API_KEY}`,
                "Content-Type": "application/json"
            }
        });

        const responseText = mistralRes.data.choices[0].message.content;
        console.log("📨 AI response received");

        const { recommendations, fixedJenkinsfile } = extractSections(responseText);
        console.log("✅ Extracted recommendation and Jenkinsfile");

        res.json({ recommendations, fixedJenkinsfile });
    } catch (err) {
        console.error("❌ Error in recommendation endpoint:", err.message);
        res.status(500).json({ error: "Failed to fetch AI recommendation" });
    }
});


app.post("/jenkinsfix/apply-fix/:buildNumber", async (req, res) => {
    const buildNumber = req.params.buildNumber;
    const logPath = path.join(logsDir, `build-${buildNumber}.log`);
    const errorLog = fs.readFileSync(logPath, "utf8");

    const prompt = buildPrompt(errorLog);
    const mistralRes = await axios.post("https://api.mistral.ai/v1/chat/completions", {
        model: "mistral-medium",
        messages: [{ role: "user", content: prompt }],
    }, {
        headers: {
            Authorization: `Bearer ${MISTRAL_API_KEY}`,
            "Content-Type": "application/json"
        }
    });

    const responseText = mistralRes.data.choices[0].message.content;
    const { fixedJenkinsfile } = extractSections(responseText);

    const githubUrl = `https://api.github.com/repos/${GITHUB_OWNERNAME}/${GITHUB_REPONAME}/contents/Jenkinsfile`;
    const getRes = await axios.get(githubUrl, {
        headers: { Authorization: `Bearer ${GITHUB_TOKEN}` }
    });

    const sha = getRes.data.sha;
    const encodedContent = Buffer.from(fixedJenkinsfile).toString("base64");

    await axios.put(githubUrl, {
        message: `AI fix for Jenkins build #${buildNumber}`,
        content: encodedContent,
        sha
    }, {
        headers: { Authorization: `Bearer ${GITHUB_TOKEN}` }
    });

    res.json({ message: "✅ Jenkinsfile updated successfully!" });
});

app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});
