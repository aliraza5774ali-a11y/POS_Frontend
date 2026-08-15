#!/usr/bin/env node
/**
 * Builds the app and zips dist/ into a single file ready for cPanel's File
 * Manager → Upload → Extract flow.
 *
 *   npm run package
 *
 * Uploading one archive instead of a few hundred loose files is the
 * difference between a ten-second deploy and a ten-minute one over FTP.
 */

const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const os = require("os");

const ROOT = path.join(__dirname, "..");
const DIST = path.join(ROOT, "dist");
const OUT_DIR = path.join(ROOT, "deploy");
const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "");
const OUT_FILE = path.join(OUT_DIR, `pos-frontend-${stamp}.zip`);

console.log("[package] Building production bundle...");
execSync("npm run build", { cwd: ROOT, stdio: "inherit" });

if (!fs.existsSync(DIST)) {
  console.error("[package] Build finished but dist/ is missing — aborting.");
  process.exit(1);
}

// The .htaccess in dist/ is what makes client-side routing work on Apache.
// If it's absent the deploy looks fine until someone refreshes a sub-page.
if (!fs.existsSync(path.join(DIST, ".htaccess"))) {
  console.warn("[package] WARNING: dist/.htaccess is missing.");
  console.warn("[package] public/.htaccess should have been copied by Vite — check it exists.");
}

fs.mkdirSync(OUT_DIR, { recursive: true });

// Zip the CONTENTS of dist (not the folder itself) so extracting into
// public_html puts index.html at the doc root rather than in public_html/dist.
try {
  if (os.platform() === "win32") {
    execSync(
      `powershell -NoProfile -Command "Compress-Archive -Path '${DIST}\\*' -DestinationPath '${OUT_FILE}' -Force"`,
      { stdio: "inherit" }
    );
  } else {
    execSync(`cd "${DIST}" && zip -rq "${OUT_FILE}" . -x '.DS_Store'`, { stdio: "inherit" });
  }
} catch (err) {
  console.error("[package] Could not create the archive:", err.message);
  console.error("[package] Zip dist/ manually and upload that instead.");
  process.exit(1);
}

const sizeMb = (fs.statSync(OUT_FILE).size / 1024 / 1024).toFixed(2);
console.log("");
console.log(`[package] Created ${OUT_FILE} (${sizeMb} MB)`);
console.log("[package] Upload it to your cPanel doc root and use 'Extract'.");
console.log("");
