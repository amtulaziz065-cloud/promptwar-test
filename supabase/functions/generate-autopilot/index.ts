import { AuthError, requireAuthenticatedUser } from '../_shared/auth.ts';
import { errorResponse, handleCorsPreflight, jsonResponse } from '../_shared/cors.ts';
import { callGeminiJson } from '../_shared/gemini.ts';
import { enforceAiRateLimit, RateLimitError } from '../_shared/rateLimit.ts';
import { sanitizePositiveNumber, sanitizeStr } from '../_shared/validate.ts';

const ALLOWED_LANGUAGES = new Set(['English', 'Hindi', 'Kannada', 'Urdu']);

interface AutopilotDayItem {
  day: number;
  theme: string;
  platform: string;
  caption: string;
  visual_idea: string;
  cta: string;
  hashtags: string[];
  completed: boolean;
}

function normalizeDay(raw: Partial<AutopilotDayItem>, fallbackDay: number): AutopilotDayItem {
  return {
    day: typeof raw.day === 'number' && raw.day >= 1 && raw.day <= 7 ? raw.day : fallbackDay,
    theme: sanitizeStr(raw.theme || `Day ${fallbackDay} Spotlight`, 160),
    platform: sanitizeStr(raw.platform || 'Instagram', 40),
    caption: sanitizeStr(raw.caption || '', 2000),
    visual_idea: sanitizeStr(raw.visual_idea || '', 600),
    cta: sanitizeStr(raw.cta || 'Message us on WhatsApp to order!', 240),
    hashtags: Array.isArray(raw.hashtags)
      ? raw.hashtags.map((h) => sanitizeStr(String(h), 60)).filter(Boolean).slice(0, 12)
      : [],
    completed: Boolean(raw.completed),
  };
}

Deno.serve(async (req: Request) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  if (req.method !== 'POST') {
    return errorResponse('Method not allowed', 405);
  }

  try {
    const { user, adminClient } = await requireAuthenticatedUser(req);
    const body = await req.json();

    const mode =
      body.mode === 'single_day'
        ? 'single_day'
        : body.mode === 'strategy'
        ? 'strategy'
        : 'full';
    const goal = sanitizeStr(body.goal, 400);
    if (goal.length < 3) {
      return errorResponse('Please specify a campaign goal (at least 3 characters).');
    }

    const language = ALLOWED_LANGUAGES.has(body.language) ? body.language : 'English';
    const businessName = sanitizeStr(body.business?.name, 120);
    const businessCategory = sanitizeStr(body.business?.category, 80);
    const businessLocation = sanitizeStr(body.business?.location, 120);
    const businessDescription = sanitizeStr(body.business?.description, 600);
    const targetAudience = sanitizeStr(body.business?.target_audience, 400);
    const productName = sanitizeStr(body.product?.name, 140);
    const productPrice = sanitizePositiveNumber(body.product?.price, 0);

    await enforceAiRateLimit(adminClient, user.id, 'generate-autopilot');

    const systemInstruction = `You are MarketMate AI, a practical weekly marketing planner for Indian small businesses.
Create realistic, low-budget, high-trust 7-day social & WhatsApp content plans in ${language}.
Vary platforms thoughtfully across Instagram, WhatsApp Status/Broadcast, and Facebook.
Each day must include a clear theme, platform, ready-to-post caption in ${language}, specific visual photo/reel idea achievable on a smartphone, clear CTA, and hashtags.`;

    const contextBlock = `Business: ${businessName || 'Local Business'} (${businessCategory || 'Retail'}) in ${businessLocation || 'India'}
Description: ${businessDescription || 'N/A'}
Target Audience: ${targetAudience || 'Local shoppers'}
Featured Product: ${productName ? `${productName} (₹${productPrice})` : 'General store catalog'}
Weekly Goal: ${goal}
Language: ${language}`;

    if (mode === 'strategy') {
      const platform = sanitizeStr(body.platform || 'Instagram & WhatsApp', 60);
      const strategyPrompt = `${contextBlock}
Target Platform: ${platform}
Generate a complete marketing campaign strategy in ${language}.
Return ONLY valid JSON:
{
  "title": "Catchy campaign title",
  "description": "2-3 sentence campaign strategy explaining who it targets and why it converts locally",
  "promotional_message": "Ready-to-send promotional message for customers in ${language}",
  "action_steps": [
    "Step 1 concrete action",
    "Step 2 concrete action",
    "Step 3 concrete action",
    "Step 4 concrete action"
  ]
}`;

      const rawStrategy = await callGeminiJson<{
        title?: string;
        description?: string;
        promotional_message?: string;
        action_steps?: unknown[];
      }>({
        systemInstruction,
        parts: [{ text: strategyPrompt }],
        temperature: 0.75,
      });

      return jsonResponse({
        title: sanitizeStr(rawStrategy.title || `${businessName || 'Local'} Growth Campaign`, 160),
        description: sanitizeStr(rawStrategy.description || '', 1200),
        promotional_message: sanitizeStr(rawStrategy.promotional_message || '', 2000),
        action_steps: Array.isArray(rawStrategy.action_steps)
          ? rawStrategy.action_steps.map((s) => sanitizeStr(String(s), 300)).filter(Boolean).slice(0, 8)
          : [],
      });
    }

    if (mode === 'single_day') {
      const dayNumber = Math.min(7, Math.max(1, Math.round(Number(body.dayNumber) || 1)));
      const otherThemes = Array.isArray(body.otherThemes)
        ? body.otherThemes.map((t: unknown) => sanitizeStr(String(t), 100)).filter(Boolean).join(', ')
        : '';

      const singlePrompt = `${contextBlock}
Regenerate ONLY Day ${dayNumber} of 7 with a fresh angle that does not repeat these other day themes: ${otherThemes || 'N/A'}.
Return ONLY valid JSON:
{
  "day": ${dayNumber},
  "theme": "string",
  "platform": "Instagram | WhatsApp | Facebook",
  "caption": "string",
  "visual_idea": "string",
  "cta": "string",
  "hashtags": ["#tag1", "#tag2"]
}`;

      const rawDay = await callGeminiJson<Partial<AutopilotDayItem>>({
        systemInstruction,
        parts: [{ text: singlePrompt }],
        temperature: 0.85,
      });

      return jsonResponse({ day: normalizeDay(rawDay, dayNumber) });
    }

    const fullPrompt = `${contextBlock}
Generate a complete 7-day marketing plan (Days 1 through 7).
Return ONLY valid JSON with this structure:
{
  "days": [
    {
      "day": 1,
      "theme": "string",
      "platform": "Instagram | WhatsApp | Facebook",
      "caption": "string",
      "visual_idea": "string",
      "cta": "string",
      "hashtags": ["#tag1", "#tag2"]
    }
  ]
}`;

    const rawPlan = await callGeminiJson<{ days: Partial<AutopilotDayItem>[] }>({
      systemInstruction,
      parts: [{ text: fullPrompt }],
      temperature: 0.75,
    });

    const daysList = Array.isArray(rawPlan.days) ? rawPlan.days.slice(0, 7) : [];
    if (daysList.length === 0) {
      throw new Error('AI did not return a 7-day plan. Please try again.');
    }

    const normalizedDays = Array.from({ length: 7 }, (_, idx) =>
      normalizeDay(daysList[idx] ?? {}, idx + 1)
    );

    return jsonResponse({ days: normalizedDays });
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, 401);
    if (err instanceof RateLimitError) return errorResponse(err.message, 429);
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    return errorResponse(message, 400);
  }
});
