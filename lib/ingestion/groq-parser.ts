import Groq from "groq-sdk";
import { RawJobInput } from "../db/queries";

let groqClient: Groq | null = null;

function getGroqClient(): Groq {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GROQ_API_KEY is not configured in .env.local. Please add your Groq API key to parse custom websites."
    );
  }
  if (!groqClient) {
    groqClient = new Groq({ apiKey });
  }
  return groqClient;
}

export async function parseJobsWithGroq(
  rawContent: string,
  baseUrl: string
): Promise<RawJobInput[]> {
  const groq = getGroqClient();

  const prompt = `
You are an expert data extraction agent specialized in job listings.
Analyze the following text/HTML extracted from a company's career page at "${baseUrl}".

Extract ALL distinct job postings into a valid JSON object matching this exact structure:
{
  "jobs": [
    {
      "title": "string (e.g. Senior Frontend Engineer)",
      "url": "string (absolute URL or relative path if present; if no specific link, use baseUrl)",
      "location": "string (e.g. San Francisco, CA or Remote)",
      "is_remote": boolean (true if remote or hybrid, false otherwise),
      "department": "string (e.g. Engineering, Product, Sales, Marketing, or General)",
      "salary": "string or null (e.g. $140,000 - $180,000)",
      "description": "string or null (short summary of role)",
      "posted_date": "string or null (ISO date or date string if present)"
    }
  ]
}

Instructions:
1. Extract ALL active job listings found. If none found, return { "jobs": [] }.
2. For URLs: If they are relative links like "/jobs/123", resolve them relative to "${baseUrl}".
3. Output MUST be ONLY valid JSON matching the format above.

Extracted Page Content:
"""
${rawContent.slice(0, 30000)}
"""
`;

  const response = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages: [
      {
        role: "system",
        content: "You are a precise JSON extractor that outputs strictly valid JSON without preamble.",
      },
      {
        role: "user",
        content: prompt,
      },
    ],
    response_format: { type: "json_object" },
    temperature: 0.1,
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    return [];
  }

  try {
    const parsed = JSON.parse(content);
    if (Array.isArray(parsed.jobs)) {
      return parsed.jobs.map((j: Partial<RawJobInput>) => {
        let jobUrl = j.url || baseUrl;
        try {
          // Resolve relative URL
          jobUrl = new URL(jobUrl, baseUrl).toString();
        } catch {
          jobUrl = baseUrl;
        }

        return {
          title: String(j.title || "").trim(),
          url: jobUrl,
          location: j.location || "Not Specified",
          is_remote: Boolean(j.is_remote),
          department: j.department || "General",
          salary: j.salary || undefined,
          description: j.description || undefined,
          posted_date: j.posted_date || undefined,
        };
      }).filter((j: RawJobInput) => j.title.length > 0);
    }
  } catch (err) {
    console.error("Failed to parse Groq response as JSON:", err, content);
  }

  return [];
}
