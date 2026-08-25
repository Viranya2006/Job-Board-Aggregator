export interface AtsDetectionResult {
  type: "greenhouse" | "lever" | "ashby" | "workable" | "custom";
  companyToken: string;
  normalizedName: string;
  apiUrl?: string;
}

export function detectAts(inputUrl: string): AtsDetectionResult {
  let urlObj: URL;
  try {
    const withProtocol = inputUrl.startsWith("http://") || inputUrl.startsWith("https://")
      ? inputUrl
      : `https://${inputUrl}`;
    urlObj = new URL(withProtocol);
  } catch {
    return {
      type: "custom",
      companyToken: "",
      normalizedName: "Company",
    };
  }

  const hostname = urlObj.hostname.toLowerCase();
  const pathname = urlObj.pathname;
  const pathSegments = pathname.split("/").filter(Boolean);

  // 1. Greenhouse Detection
  // Examples:
  // - boards.greenhouse.io/{company}
  // - job-boards.greenhouse.io/{company}
  // - boards-api.greenhouse.io/v1/boards/{company}/jobs
  // - embedded: company.com/careers?gh_src=... or greenhouse iframe
  if (hostname.includes("greenhouse.io")) {
    let token = "";
    if (pathSegments.length > 0) {
      if (pathSegments[0] === "embed" && pathSegments[1] === "job_board") {
        token = urlObj.searchParams.get("for") || "";
      } else if (pathSegments[0] === "v1" && pathSegments[1] === "boards" && pathSegments[2]) {
        token = pathSegments[2];
      } else {
        token = pathSegments[0];
      }
    }
    if (token) {
      return {
        type: "greenhouse",
        companyToken: token,
        normalizedName: capitalize(token.replace(/-/g, " ")),
        apiUrl: `https://boards-api.greenhouse.io/v1/boards/${token}/jobs`,
      };
    }
  }

  // 2. Lever Detection
  // Examples:
  // - jobs.lever.co/{company}
  // - api.lever.co/v0/postings/{company}
  if (hostname.includes("lever.co")) {
    const token = pathSegments[0] === "v0" && pathSegments[1] === "postings" && pathSegments[2] 
      ? pathSegments[2] 
      : pathSegments[0] || "";
    if (token) {
      return {
        type: "lever",
        companyToken: token,
        normalizedName: capitalize(token.replace(/-/g, " ")),
        apiUrl: `https://api.lever.co/v0/postings/${token}?mode=json`,
      };
    }
  }

  // 3. Ashby Detection
  // Examples:
  // - jobs.ashbyhq.com/{company}
  if (hostname.includes("ashbyhq.com")) {
    const token = pathSegments[0] || "";
    if (token) {
      return {
        type: "ashby",
        companyToken: token,
        normalizedName: capitalize(token.replace(/-/g, " ")),
        apiUrl: `https://api.ashbyhq.com/posting-api/job-board/${token}`,
      };
    }
  }

  // 4. Workable Detection
  // Examples:
  // - apply.workable.com/{company}
  if (hostname.includes("workable.com")) {
    const token = pathSegments[0] || "";
    if (token) {
      return {
        type: "workable",
        companyToken: token,
        normalizedName: capitalize(token.replace(/-/g, " ")),
        apiUrl: `https://apply.workable.com/api/v1/widget/accounts/${token}`,
      };
    }
  }

  // Fallback: Custom company career page
  const domainParts = hostname.replace(/^www\./, "").split(".");
  const companySlug = domainParts[0] || "Company";
  const normalizedName = capitalize(companySlug.replace(/[-_]/g, " "));

  return {
    type: "custom",
    companyToken: companySlug,
    normalizedName,
  };
}

function capitalize(str: string): string {
  if (!str) return "";
  return str
    .split(" ")
    .map((w) => (w.length > 0 ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : ""))
    .join(" ");
}
