import { chromium } from "playwright";
import { mkdir } from "fs/promises";

const BASE = "http://localhost:3000";
const OUT = "scripts/screenshots";
await mkdir(OUT, { recursive: true });

const browser = await chromium.launch();

// Dark mode check
const darkPage = await browser.newPage({ viewport: { width: 1400, height: 900 }, colorScheme: "dark" });
await darkPage.goto(`${BASE}/`, { waitUntil: "networkidle" });
await darkPage.screenshot({ path: `${OUT}/dark-01-landing.png`, fullPage: true });

const jobsPage = await browser.newPage({ viewport: { width: 1400, height: 900 }, colorScheme: "dark" });
await jobsPage.goto(`${BASE}/jobs`, { waitUntil: "networkidle" });
await jobsPage.waitForSelector("table");
const jobHref = await jobsPage.locator('table a[href^="/jobs/"]').first().getAttribute("href");
await jobsPage.goto(`${BASE}${jobHref}/candidates`, { waitUntil: "networkidle" });
await jobsPage.waitForSelector("table");
await jobsPage.screenshot({ path: `${OUT}/dark-02-candidates.png`, fullPage: true });

// Mobile viewport check
const mobilePage = await browser.newPage({ viewport: { width: 390, height: 844 } });
await mobilePage.goto(`${BASE}/`, { waitUntil: "networkidle" });
await mobilePage.screenshot({ path: `${OUT}/mobile-01-landing.png`, fullPage: true });

await mobilePage.goto(`${BASE}/dashboard`, { waitUntil: "networkidle" });
await mobilePage.screenshot({ path: `${OUT}/mobile-02-dashboard.png`, fullPage: true });

await mobilePage.goto(`${BASE}${jobHref}/candidates`, { waitUntil: "networkidle" });
await mobilePage.waitForTimeout(500);
await mobilePage.screenshot({ path: `${OUT}/mobile-03-candidates.png`, fullPage: true });

await browser.close();
console.log("done");
