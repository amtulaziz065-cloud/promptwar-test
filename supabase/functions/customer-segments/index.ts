import { AuthError, requireAuthenticatedUser } from '../_shared/auth.ts';
import { errorResponse, handleCorsPreflight, jsonResponse } from '../_shared/cors.ts';
import { callGeminiJson } from '../_shared/gemini.ts';
import { enforceAiRateLimit, RateLimitError } from '../_shared/rateLimit.ts';
import { sanitizePositiveNumber, sanitizeStr } from '../_shared/validate.ts';

interface RawSegment {
  name?: string;
  age_range?: string;
  interests?: unknown[];
  motivations?: unknown[];
  concerns?: unknown[];
  best_platform?: string;
  recommended_message?: string;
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

    const businessName = sanitizeStr(body.business?.name, 120);
    if (businessName.length < 2) {
      return errorResponse('Business profile details are required.');
    }

    const businessCategory = sanitizeStr(body.business?.category, 80);
    const businessLocation = sanitizeStr(body.business?.location, 120);
    const businessDescription = sanitizeStr(body.business?.description, 800);
    const targetAudience = sanitizeStr(body.business?.target_audience, 500);
    const focusGoal = sanitizeStr(body.focusGoal, 300);

    const filterLocation = sanitizeStr(body.filters?.location, 120) || businessLocation;
    const filterInterests = sanitizeStr(body.filters?.interests, 300);
    const filterCategory = sanitizeStr(body.filters?.productCategory, 100) || businessCategory;
    const filterAudience = sanitizeStr(body.filters?.targetAudience, 300) || targetAudience;

    const productsList = Array.isArray(body.products)
      ? body.products
          .slice(0, 12)
          .map((p: { name?: unknown; price?: unknown; category?: unknown }) => {
            const pName = sanitizeStr(p?.name, 100);
            const pPrice = sanitizePositiveNumber(p?.price, 0);
            const pCat = sanitizeStr(p?.category, 60);
            return pName ? `${pName} (${pCat || 'General'}, ₹${pPrice})` : '';
          })
          .filter(Boolean)
      : [];

    await enforceAiRateLimit(adminClient, user.id, 'customer-segments');

    const systemInstruction = `You are MarketMate AI, an Indian small-business customer researcher.
Generate 4 distinct, realistic customer segment hypotheses for this business.
Important: Frame insights practically for Indian neighbourhoods, spending habits, WhatsApp/Instagram usage, and price sensitivity.
PRIVACY RULE: Never invent real people's names, phone numbers, email addresses, social media handles, or home addresses. Only produce aggregate demographic/behavioral segment hypotheses.
Return ONLY valid JSON:
{
  "segments": [
    {
      "name": "Segment Name",
      "age_range": "e.g. 22–34 yrs",
      "interests": ["interest 1", "interest 2", "interest 3"],
      "motivations": ["motivation 1", "motivation 2"],
      "concerns": ["concern 1", "concern 2"],
      "best_platform": "Instagram | WhatsApp | Facebook",
      "recommended_message": "Short ready-to-send pitch in natural Indian English"
    }
  ]
}`;

    const prompt = `Business: ${businessName} (${businessCategory}) in ${businessLocation}
Description: ${businessDescription}
Target Location Filter: ${filterLocation || 'Local city'}
Product Category Filter: ${filterCategory || 'All offerings'}
Interests Filter: ${filterInterests || 'General local shopping'}
Target Audience Filter: ${filterAudience || 'Not specified'}
Catalog Highlights: ${productsList.length > 0 ? productsList.join('; ') : 'General offerings'}
Additional Focus: ${focusGoal || 'Identify highest-converting local customer groups'}

Generate 4 distinct customer segment hypotheses in JSON.`;

    const aiData = await callGeminiJson<{ segments?: RawSegment[] }>({
      systemInstruction,
      parts: [{ text: prompt }],
      temperature: 0.75,
    });

    const rawSegments = Array.isArray(aiData.segments) ? aiData.segments.slice(0, 6) : [];
    if (rawSegments.length === 0) {
      throw new Error('AI did not return customer segments. Please try again.');
    }

    const segments = rawSegments.map((seg, idx) => ({
      name: sanitizeStr(seg.name || `Segment ${idx + 1}`, 120),
      age_range: sanitizeStr(seg.age_range || '18–45 yrs', 60),
      interests: Array.isArray(seg.interests)
        ? seg.interests.map((x) => sanitizeStr(String(x), 80)).filter(Boolean).slice(0, 6)
        : [],
      motivations: Array.isArray(seg.motivations)
        ? seg.motivations.map((x) => sanitizeStr(String(x), 120)).filter(Boolean).slice(0, 5)
        : [],
      concerns: Array.isArray(seg.concerns)
        ? seg.concerns.map((x) => sanitizeStr(String(x), 120)).filter(Boolean).slice(0, 5)
        : [],
      best_platform: sanitizeStr(seg.best_platform || 'WhatsApp', 40),
      recommended_message: sanitizeStr(seg.recommended_message || '', 800),
    }));

    return jsonResponse({ segments });
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, 401);
    if (err instanceof RateLimitError) return errorResponse(err.message, 429);
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    return errorResponse(message, 400);
  }
});
