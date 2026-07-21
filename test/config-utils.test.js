const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const { getEnvValue, getSecretValue, parseBootstrapUsers } = require("../config-utils");

test("parseBootstrapUsers normalizes roles and removes duplicate users", () => {
  assert.deepEqual(
    parseBootstrapUsers("admin:admin:Site Admin,analyst:unknown,admin:analyst"),
    [
      { username: "admin", role: "analyst", displayName: "Admin" },
      { username: "analyst", role: "analyst", displayName: "ANALYST" }
    ]
  );
});

test("parseBootstrapUsers rejects invalid usernames", () => {
  assert.deepEqual(parseBootstrapUsers("good_user:admin,bad user:admin,-bad:admin"), [
    { username: "good_user", role: "admin", displayName: "GOOD_USER" }
  ]);
});

test("getEnvValue uses the first configured alias", () => {
  const previousPrimary = process.env.TEST_PRIMARY;
  const previousLegacy = process.env.TEST_LEGACY;
  try {
    process.env.TEST_PRIMARY = "";
    process.env.TEST_LEGACY = "legacy-value";
    assert.equal(getEnvValue(["TEST_PRIMARY", "TEST_LEGACY"], "fallback"), "legacy-value");
  } finally {
    if (previousPrimary === undefined) delete process.env.TEST_PRIMARY;
    else process.env.TEST_PRIMARY = previousPrimary;
    if (previousLegacy === undefined) delete process.env.TEST_LEGACY;
    else process.env.TEST_LEGACY = previousLegacy;
  }
});

test("getSecretValue supports Docker secret files without exposing values", () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "worldcupmind-secret-"));
  const secretPath = path.join(directory, "model-api-key");
  const previousDirect = process.env.TEST_SECRET;
  const previousFile = process.env.TEST_SECRET_FILE;
  try {
    fs.writeFileSync(secretPath, "secret-from-file\n", { mode: 0o600 });
    delete process.env.TEST_SECRET;
    process.env.TEST_SECRET_FILE = secretPath;
    assert.equal(getSecretValue(["TEST_SECRET"]), "secret-from-file");
  } finally {
    if (previousDirect === undefined) delete process.env.TEST_SECRET;
    else process.env.TEST_SECRET = previousDirect;
    if (previousFile === undefined) delete process.env.TEST_SECRET_FILE;
    else process.env.TEST_SECRET_FILE = previousFile;
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
