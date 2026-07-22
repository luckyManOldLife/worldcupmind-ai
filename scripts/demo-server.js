const path = require("node:path");

process.env.DEMO_MODE = "true";
process.env.BIND_ADDRESS = process.env.BIND_ADDRESS || "127.0.0.1";
process.env.PORT = process.env.PORT || "8080";
process.env.DATA_DIR = process.env.DATA_DIR || path.resolve(__dirname, "..", ".tmp", "demo-data");
process.env.BOOTSTRAP_USERS = process.env.BOOTSTRAP_USERS || "demo:admin:Demo User";
process.env.BOOTSTRAP_PASSWORD = process.env.BOOTSTRAP_PASSWORD || "demo";
process.env.MODEL_DEFAULT = process.env.MODEL_DEFAULT || "worldcupmind-demo";
process.env.MODEL_ALLOWLIST = process.env.MODEL_ALLOWLIST || "worldcupmind-demo";
process.env.AGENT_TOOLS_ENABLED = "false";
process.env.RESEARCH_AGENT_ENABLED = "false";
process.env.FORCE_WEB_SEARCH = "false";
process.env.FOOTBALL_DATA_ENABLED = "false";
process.env.API_FOOTBALL_ENABLED = "false";
process.env.OPENLIGADB_ENABLED = "false";
process.env.HOT_TOPICS_ENABLED = "false";

require("../server");
