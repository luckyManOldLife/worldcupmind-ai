const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const textExtensions = new Set([
  ".cjs", ".css", ".env", ".example", ".html", ".js", ".json", ".md",
  ".mjs", ".sh", ".svg", ".txt", ".yaml", ".yml"
]);
const files = execFileSync(
  "git",
  ["ls-files", "--cached", "--others", "--exclude-standard", "-z"],
  { cwd: root, encoding: "utf8" }
).split("\0").filter(Boolean);

const errors = [];
for (const file of files) {
  const absolute = path.join(root, file);
  if (!fs.existsSync(absolute) || !fs.statSync(absolute).isFile()) continue;
  if (!textExtensions.has(path.extname(file)) && path.basename(file) !== "Dockerfile") continue;
  const content = fs.readFileSync(absolute, "utf8");
  if (/\r/.test(content)) errors.push(`${file}: CRLF line endings are not allowed`);
  if (/[ \t]+$/m.test(content)) errors.push(`${file}: trailing whitespace found`);
  if (content && !content.endsWith("\n")) errors.push(`${file}: missing final newline`);
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`Style check passed for ${files.length} files.`);
}
