import { AuthError, requireAuthenticatedUser } from '../_shared/auth.ts';
import { errorResponse, handleCorsPreflight, jsonResponse } from '../_shared/cors.ts';
import { callGeminiJson } from '../_shared/gemini.ts';
import { enforceAiRateLimit, RateLimitError } from '../_shared/rateLimit.ts';
import { sanitizePositiveNumber, sanitizeStr } from '../_shared/validate.ts';

const VALID_OFFER_TYPES = new Set([
  'discount',
  'bogo',
  'bundle',
  'free_delivery',
  'limited_time',
]);

interface ScenarioInput {
  offer_type: string;
  label: string;
  projected_revenue: number;
  projected_profit: number;
  profit_margin_pct: number;
  is_loss: boolean;
}

interface RawAdviceItem {
  offer_type?: string;
  appeal?: string;
  risks?: string;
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

    const businessName = sanitizeStr(body.businessName, 120) || 'Local Business';
    const productName = sanitizeStr(body.productName, 140) || 'Featured Product';
    const objective = sanitizeStr(body.objective, 200) || 'Increase sales profitably';

    const rawScenarios: ScenarioInput[] = Array.isArray(body.scenarios)
      ? body.scenarios.slice(0, 5).map((s: Record<string, unknown>) => ({
          offer_type: VALID_OFFER_TYPES.has(String(s.offer_type))
            ? String(s.offer_type)
            : 'discount',
          label: sanitizeStr(s.label, 80),
          projected_revenue: sanitizePositiveNumber(s.projected_revenue, 0),
          projected_profit: Number.isFinite(Number(s.projected_profit))
            ? Number(s.projected_profit)
            : 0,
          profit_margin_pct: Number.isFinite(Number(s.profit_margin_pct))
            ? Number(s.profit_margin_pct)
            : 0,
          is_loss: Boolean(s.is_loss),
        }))
      : [];

    if (rawScenarios.length === 0) {
      return errorResponse('At least one offer scenario is required.');
    }

    await enforceAiRateLimit(adminClient, user.id, 'offer-advisor');

    const systemInstruction = `You are MarketMate AI, a pragmatic retail margin advisor for Indian small businesses.
IMPORTANT: Revenue, profit, and margin calculations are ALREADY computed deterministically in code. Do NOT recalculate or invent numbers.
Your sole job is to explain the customer appeal and operational/margin risks for each offer scenario based on the provided figures and objective.
Return ONLY valid JSON:
{
  "advice": [
    {
      "offer_type": "discount | bogo | bundle | free_delivery | limited_time",
      "appeal": "1-2 crisp sentences on why Indian shoppers respond to this offer",
      "risks": "1-2 crisp sentences on margin, stock, or cannibalization risks (explicitly flag if is_loss is true)"
    }
  ]
}`;

    const scenarioSummary = rawScenarios
      .map(
        (s) =>
          `- ${s.offer_type} (${s.label}): Revenue ₹${s.projected_revenue}, Net Profit ₹${s.projected_profit}, Margin ${s.profit_margin_pct}%, Loss=${s.is_loss}`
      )
      .join('\n');

    const prompt = `Business: ${businessName}
Product: ${productName}
Campaign Objective: ${objective}

Pre-calculated Offer Scenarios:
${scenarioSummary}

Provide concise appeal and risks commentary for each offer_type.`;

    const aiData = await callGeminiJson<{ advice?: RawAdviceItem[] }>({
      systemInstruction,
      parts: [{ text: prompt }],
      temperature: 0.5,
    });

    const adviceList = Array.isArray(aiData.advice) ? aiData.advice : [];
    const normalized = rawScenarios.map((s) => {
      const matched = adviceList.find((a) => a.offer_type === s.offer_type);
      return {
        offer_type: s.offer_type,
        appeal: sanitizeStr(
          matched?.appeal || 'Attracts price-sensitive local shoppers looking for clear value.',
          500
        ),
        risks: sanitizeStr(
          matched?.risks ||
            (s.is_loss
              ? 'Warning: this offer loses money at your current cost and budget.'
              : 'Monitor stock depletion and avoid running back-to-back discounts.'),
          500
        ),
      };
    });

    return jsonResponse({ advice: normalized });
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, 401);
    if (err instanceof RateLimitError) return errorResponse(err.message, 429);
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    return errorResponse(message, 400);
  }
});
