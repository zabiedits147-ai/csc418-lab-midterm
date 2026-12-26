const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// Task 1: Environment variables se DATA_DIR aur PORT read karna
function getDataDir() {
  return process.env.DATA_DIR || path.join(__dirname, "data");
}

function getDataFile() {
  return path.join(getDataDir(), "submissions.json");
}

function loadSubmissions() {
  const dataFile = getDataFile();
  if (!fs.existsSync(dataFile)) {
    return [];
  }
  try {
    return JSON.parse(fs.readFileSync(dataFile, "utf-8"));
  } catch {
    return [];
  }
}

function saveSubmissions(submissions) {
  const dataDir = getDataDir();
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(getDataFile(), JSON.stringify(submissions, null, 2), "utf-8");
}

function isValidUrl(url) {
  try {
    const parsed = new URL(url);
    return (parsed.protocol === "http:" || parsed.protocol === "https:") && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

function renderPage(submissions, message = "", error = "") {
  const rows = submissions
    .map(
      (s) => `
      <tr>
        <td>${s.name}</td>
        <td>${s.reg_no}</td>
        <td>${s.title}</td>
        <td>${s.url}</td>
      </tr>`
    )
    .join("");

  return `<!DOCTYPE html>
<html>
<head><title>Assignment Submission Portal</title></head>
<body>
  <h1>Assignment Submission Portal</h1>
  ${message ? `<p style="color: green;">${message}</p>` : ""}
  ${error ? `<p style="color: red;">${error}</p>` : ""}
  <form method="POST" action="/">
    <p>Name: <input type="text" name="name"></p>
    <p>Registration No: <input type="text" name="reg_no"></p>
    <p>Assignment Title: <input type="text" name="title"></p>
    <p>Submission URL: <input type="text" name="url"></p>
    <button type="submit">Submit</button>
  </form>
  <h2>Saved Submissions</h2>
  <table border="1" cellpadding="5">
    <tr><th>Name</th><th>Reg No</th><th>Title</th><th>URL</th></tr>
    ${rows}
  </table>
</body>
</html>`;
}

app.get("/", (req, res) => {
  const submissions = loadSubmissions();
  res.status(200).send(renderPage(submissions));
});

app.post("/", (req, res) => {
  const submissions = loadSubmissions();
  const name = (req.body.name || "").trim();
  const reg_no = (req.body.reg_no || "").trim();
  const title = (req.body.title || "").trim();
  const url = (req.body.url || "").trim();

  if (!reg_no) {
    return res.status(400).send(renderPage(submissions, "", "Registration number is required."));
  }

  if (!isValidUrl(url)) {
    return res.status(400).send(renderPage(submissions, "", "Invalid URL."));
  }

  submissions.push({ name, reg_no, title, url });
  saveSubmissions(submissions);
  return res.status(200).send(renderPage(submissions, "Submission saved successfully."));
});

const PORT = parseInt(process.env.PORT || "5000", 10);

// Sirf tab server start ho jab file directly run ho (tests chalate waqt nahi)
if (require.main === module) {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Portal running on http://0.0.0.0:${PORT} (DATA_DIR=${getDataDir()})`);
  });
}

module.exports = { app, isValidUrl };