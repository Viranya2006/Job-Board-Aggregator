import { chromium, Browser } from "playwright";
import { RawJobInput } from "../db/queries";
import { parseJobsWithGroq } from "./groq-parser";

let sharedBrowser: Browser | null = null;

async function getBrowser(): Promise<Browser> {
  if (!sharedBrowser || !sharedBrowser.isConnected()) {
    sharedBrowser = await chromium.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
    });
  }
  return sharedBrowser;
}

export async function scrapeCustomCareerPage(url: string): Promise<RawJobInput[]> {
  const browser = await getBrowser();
  const context = await browser.newContext({
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    viewport: { width: 1280, height: 800 },
  });

  const page = await context.newPage();

  try {
    // Navigate with a 30s timeout
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });

    // Wait a brief moment for dynamic client-side frameworks (React, Vue, Next.js) to mount
    await page.waitForTimeout(2500);

    // Extract text content and job links from the page
    const extractedData = await page.evaluate(() => {
      // Remove noisy elements
      const elementsToRemove = document.querySelectorAll(
        "script, style, svg, noscript, nav, footer, header, iframe"
      );
      elementsToRemove.forEach((el) => el.remove());

      // Extract all link targets with text
      const links = Array.from(document.querySelectorAll("a[href]")).map((a) => ({
        text: (a as HTMLElement).innerText?.trim() || "",
        href: (a as HTMLAnchorElement).href || "",
      })).filter((l) => l.text.length > 2 && (l.href.includes("job") || l.href.includes("career") || l.href.includes("position") || l.text.toLowerCase().includes("engineer") || l.text.toLowerCase().includes("developer") || l.text.toLowerCase().includes("manager")));

      // Extract main body text
      const bodyText = document.body.innerText || "";

      return {
        text: bodyText.slice(0, 25000),
        sampleLinks: links.slice(0, 50),
      };
    });

    const combinedContext = `
Page URL: ${url}
Relevant Links Found:
${extractedData.sampleLinks.map((l) => `- ${l.text} -> ${l.href}`).join("\n")}

Main Page Content:
${extractedData.text}
`;

    // Pass to Groq for structured extraction
    const jobs = await parseJobsWithGroq(combinedContext, url);
    return jobs;
  } finally {
    await page.close();
    await context.close();
  }
}
