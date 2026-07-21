const fs = require("node:fs");

function getEnvValue(names, fallback = "") {
  for (const name of names) {
    const value = process.env[name];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return fallback;
}

function getSecretValue(names, fallback = "") {
  for (const name of names) {
    const direct = process.env[name];
    if (typeof direct === "string" && direct) return direct;
    const filePath = process.env[`${name}_FILE`];
    if (typeof filePath === "string" && filePath.trim()) {
      return fs.readFileSync(filePath.trim(), "utf8").trim();
    }
  }
  return fallback;
}

function parseBootstrapUsers(value) {
  const users = new Map();
  for (const entry of String(value || "").split(",")) {
    const [rawUsername, rawRole = "analyst", rawDisplayName = ""] = entry.split(":");
    const username = String(rawUsername || "").trim().toLowerCase();
    if (!/^[a-z0-9][a-z0-9_-]{0,31}$/.test(username)) continue;
    const role = rawRole.trim().toLowerCase() === "admin" ? "admin" : "analyst";
    users.set(username, {
      username,
      role,
      displayName: rawDisplayName.trim() || (username === "admin" ? "Admin" : username.toUpperCase())
    });
  }
  return [...users.values()];
}

module.exports = {
  getEnvValue,
  getSecretValue,
  parseBootstrapUsers
};
