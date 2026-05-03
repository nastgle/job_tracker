// AI autofill using user's own Anthropic API key
// Key is stored in localStorage (never sent anywhere except api.anthropic.com)

export function getApiKey() {
  return localStorage.getItem('anthropic_api_key') || '';
}

export function setApiKey(key) {
  localStorage.setItem('anthropic_api_key', key);
}

export function hasApiKey() {
  return !!getApiKey();
}

export async function autofillFromUrl(url) {
  const apiKey = getApiKey();
  if (!apiKey) throw new Error('No API key set. Please add your Anthropic API key in Settings.');

  // Step 1: Try to fetch the page content via a CORS proxy or just pass URL to Claude
  // Since we can't scrape directly from browser, we pass the URL to Claude and ask it to use web search
  const prompt = `You are helping fill out a job application tracker form.

The user has provided this URL: ${url}

Please analyze this URL and extract as much information as possible about:
1. The company name
2. The job role/title (if it's a job posting)
3. The location
4. Work type (onsite / hybrid / remote)
5. Salary range (if mentioned)
6. Whether this is a job description URL or a company homepage
7. The job description URL (if different from the provided URL)

Respond ONLY with a JSON object, no markdown, no explanation:
{
  "company_name": "string or null",
  "role": "string or null",
  "location": "string or null",
  "work_type": "onsite|hybrid|remote|null",
  "salary": "string or null",
  "company_url": "string (the company homepage URL) or null",
  "job_description_url": "string (direct link to job posting) or null",
  "app_type": "job_description|open_application",
  "confidence": "high|medium|low"
}`;

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-calls': 'true',
    },
    body: JSON.stringify({
      model: 'claude-opus-4-5',
      max_tokens: 1000,
      tools: [{ type: 'web_search_20250305', name: 'web_search' }],
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error?.message || 'API request failed');
  }

  const data = await response.json();

  // Extract text from response
  const textBlock = data.content?.find(b => b.type === 'text');
  if (!textBlock) throw new Error('No response from AI');

  // Parse JSON, stripping any markdown fences
  const clean = textBlock.text.replace(/```json|```/g, '').trim();

  try {
    return JSON.parse(clean);
  } catch {
    // Try to extract JSON from the text
    const match = clean.match(/\{[\s\S]*\}/);
    if (match) return JSON.parse(match[0]);
    throw new Error('Could not parse AI response');
  }
}
