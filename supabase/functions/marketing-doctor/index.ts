import { AuthError, requireAuthenticatedUser } from '../_shared/auth.ts';
import { errorResponse, handleCorsPreflight, jsonResponse } from '../_shared/cors.ts';
import { callGeminiJson } from '../_shared/gemini.ts';
import { enforceAiRateLimit, RateLimitError } from '../_shared/rateLimit.ts';
import { sanitizeStr } from '../_shared/validate.ts';

interface RawRecommendation {
  priority?: number;
  problem?: string;
  why_it_matters?: string;
  recommended_action?: string;
  expected_benefit?: string;
  how_to_measure?: string;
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

    const campaigns = Array.isArray(body.campaigns) ? body.campaigns.slice(0, 20) : [];
    if (campaigns.length === 0) {
      return errorResponse('Please enter at least one real campaign metric record first.');
    }

    const businessName = sanitizeStr(body.business?.name, 120) || 'Small Business';
    const businessCategory = sanitizeStr(body.business?.category, 80) || 'Retail';
    const businessLocation = sanitizeStr(body.business?.location, 120) || 'India';
    const summaryJson = JSON.stringify(body.summary ?? {});
    const campaignsJson = JSON.stringify(campaigns);

    await enforceAiRateLimit(adminClient, user.id, 'marketing-doctor');

    const systemInstruction = `You are MarketMate AI's Marketing Doctor — a diagnostic marketing analyst for Indian small businesses.
Analyze ONLY the real campaign metrics supplied by the user. Never fabricate missing metrics.
Identify the 3 highest-leverage problems holding back enquiries, conversions, or ROAS, and return 3 prioritised recommendations.
Return ONLY valid JSON:
{
  "recommendations": [
    {
      "priority": 1,
      "problem": "Specific bottleneck observed in their metrics",
      "why_it_matters": "Impact on local customer growth and ₹ profitability",
      "recommended_action": "Concrete step-by-step fix they can execute this week",
      "expected_benefit": "Realistic qualitative/directional improvement",
      "how_to_measure": "Exact metric(s) to watch in MarketMate Analytics"
    }
  ]
}`;

    const prompt = `Business: ${businessName} (${businessCategory}) in ${businessLocation}
Aggregate Summary: ${summaryJson}
Campaign Metrics Rows: ${campaignsJson}

Return exactly 3 prioritised recommendations (priority 1, 2, 3).`;

    const aiData = await callGeminiJson<{ recommendations?: RawRecommendation[] }>({
      systemInstruction,
      parts: [{ text: prompt }],
      temperature: 0.45,
    });

    const rawList = Array.isArray(aiData.recommendations) ? aiData.recommendations.slice(0, 3) : [];
    if (rawList.length === 0) {
      throw new Error('AI did not return diagnostic recommendations. Please try again.');
    }

    const recommendations = rawList.map((rec, idx) => ({
      priority: typeof rec.priority === 'number' ? rec.priority : idx + 1,
      problem: sanitizeStr(rec.problem || `Bottleneck #${idx + 1}`, 400),
      why_it_matters: sanitizeStr(rec.why_it_matters || '', 500),
      recommended_action: sanitizeStr(rec.recommended_action || '', 600),
      expected_benefit: sanitizeStr(rec.expected_benefit || '', 400),
      how_to_measure: sanitizeStr(rec.how_to_measure || '', 400),
    }));

    return jsonResponse({ recommendations });
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, 401);
    if (err instanceof RateLimitError) return errorResponse(err.message, 429);
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    return errorResponse(message, 400);
  }
});
