import { chromium } from "playwright";
import { mkdir } from "fs/promises";

const BASE = "http://localhost:3000";
const OUT = "scripts/screenshots";
await mkdir(OUT, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });

const errors = [];
page.on("console", (msg) => {
  if (msg.type() === "error") errors.push(`[console] ${msg.text()}`);
});
page.on("pageerror", (err) => errors.push(`[pageerror] ${err.message}`));

async function visit(name, path, opts = {}) {
  errors.length = 0;
  await page.goto(`${BASE}${path}`, { waitUntil: "networkidle" });
  if (opts.waitFor) await page.waitForSelector(opts.waitFor, { timeout: 8000 }).catch(() => {});
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
  console.log(`\n=== ${name} (${path}) ===`);
  if (errors.length) errors.forEach((e) => console.log(e));
  else console.log("no console errors");
}

await visit("01-landing", "/");
await visit("02-dashboard", "/dashboard");
await visit("03-jobs-list", "/jobs", { waitFor: "table" });

// Find the demo job link from the jobs table (avoids the sidebar/header CTA links)
const jobHref = await page.locator('table a[href^="/jobs/"]').first().getAttribute("href");
console.log("demo job href:", jobHref);

await visit("04-job-overview", jobHref, { waitFor: "text=Extracted Requirements" });
await visit("05-job-candidates", `${jobHref}/candidates`, { waitFor: "table" });
await visit("06-job-analytics", `${jobHref}/analytics`, { waitFor: "text=Recommendation Breakdown" });

// Click into first candidate row
await page.goto(`${BASE}${jobHref}/candidates`, { waitUntil: "networkidle" });
await page.waitForSelector("table");
const candidateLink = await page.locator('table a[href*="/candidates/"]').first().getAttribute("href");
console.log("candidate href:", candidateLink);
await visit("07-candidate-detail", candidateLink, { waitFor: "text=Match Analysis" });

await visit("08-candidates-global", "/candidates", { waitFor: "table, text=No candidates" });
await visit("09-settings", "/settings", { waitFor: "text=Scoring Weights" });
await visit("10-analytics-global", "/analytics", { waitFor: "text=Recommendation Breakdown" });

// Interaction test: shortlist button + recommendation filter chip
errors.length = 0;
await page.goto(`${BASE}/candidates`, { waitUntil: "networkidle" });
await page.waitForSelector("table");
await page.locator('button[title="Shortlist"]').first().click();
await page.waitForTimeout(600);
await page.screenshot({ path: `${OUT}/11-after-shortlist.png`, fullPage: true });
console.log("\n=== interaction: shortlist click ===");
console.log(errors.length ? errors.join("\n") : "no console errors");

errors.length = 0;
await page.locator("button:has-text('Strong Match')").first().click();
await page.waitForTimeout(600);
await page.screenshot({ path: `${OUT}/12-after-filter.png`, fullPage: true });
console.log("\n=== interaction: recommendation filter click ===");
console.log(errors.length ? errors.join("\n") : "no console errors");

await browser.close();
console.log("\nDone. Screenshots in scripts/screenshots/");
