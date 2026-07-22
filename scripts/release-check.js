const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const errors = [];

const requiredFiles = [
  "LICENSE",
  "README.md",
  "README.zh-CN.md",
  "SECURITY.md",
  "CONTRIBUTING.md",
  "CODE_OF_CONDUCT.md",
  "ROADMAP.md",
  "ASSETS.md",
  ".env.example",
  ".nvmrc",
  "demo-mode.js",
  "docker-compose.demo.yml",
  "docs/architecture.md",
  "docs/configuration.md",
  "docs/api.md",
  "docs/assets/login.webp",
  "docs/assets/chat.webp",
  ".github/workflows/ci.yml",
  ".github/workflows/codeql.yml",
  ".github/workflows/container.yml",
  ".github/workflows/secret-scan.yml",
];

for (const file of requiredFiles) {
  if (!fs.existsSync(path.join(root, file))) {
    errors.push(`missing required release file: ${file}`);
  }
}

let files = [];
try {
  files = execFileSync(
    "git",
    ["ls-files", "--cached", "--others", "--exclude-standard", "-z"],
    { cwd: root, encoding: "utf8" },
  ).split("\0").filter(Boolean);
} catch (error) {
  errors.push(`unable to enumerate release files: ${error.message}`);
}

const forbiddenFiles = [
  /(^|\/)\.env$/,
  /(^|\/)docker-compose\.private\.ya?ml$/,
  /(^|\/)compose\.private\.ya?ml$/,
  /(^|\/)secrets?\//,
  /(^|\/)(users|sessions|history|runtime-data)\.json$/i,
];

for (const file of files) {
  if (forbiddenFiles.some((pattern) => pattern.test(file))) {
    errors.push(`private or runtime file would be released: ${file}`);
  }
}

const textExtensions = new Set([
  ".cjs", ".css", ".env", ".example", ".html", ".js", ".json", ".md",
  ".mjs", ".sh", ".txt", ".yaml", ".yml",
]);
const sensitivePatterns = [
  ["private key", /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],
  ["GitHub token", /\b(?:ghp|github_pat)_[A-Za-z0-9_]{20,}\b/],
  ["OpenAI-style API key", /\bsk-[A-Za-z0-9_-]{20,}\b/],
  ["AWS access key", /\bAKIA[0-9A-Z]{16}\b/],
  ["absolute home directory", /\/(?:home|Users)\/[A-Za-z0-9._-]+\//],
  ["placeholder repository URL", /github\.com\/OWNER\/REPOSITORY/],
];

for (const file of files) {
  const absolute = path.join(root, file);
  if (!fs.existsSync(absolute) || !fs.statSync(absolute).isFile()) continue;
  if (!textExtensions.has(path.extname(file)) && path.basename(file) !== "Dockerfile") continue;

  const content = fs.readFileSync(absolute, "utf8");
  for (const [label, pattern] of sensitivePatterns) {
    if (pattern.test(content)) errors.push(`${label} found in ${file}`);
  }
}

const assetsPath = path.join(root, "ASSETS.md");
if (fs.existsSync(assetsPath)) {
  const assets = fs.readFileSync(assetsPath, "utf8");
  if (/^## Pending Review\s*$[\s\S]*?^-\s+/m.test(assets)) {
    errors.push("ASSETS.md contains assets with unresolved redistribution rights");
  }
}

if (errors.length > 0) {
  console.error("Release check failed:\n");
  for (const error of [...new Set(errors)]) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log(`Release check passed for ${files.length} files.`);
}
