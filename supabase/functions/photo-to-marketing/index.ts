import { encodeBase64 } from 'https://deno.land/std@0.224.0/encoding/base64.ts';
import { AuthError, requireAuthenticatedUser } from '../_shared/auth.ts';
import { errorResponse, handleCorsPreflight, jsonResponse } from '../_shared/cors.ts';
import { callGeminiJson, type GeminiPart } from '../_shared/gemini.ts';
import { enforceAiRateLimit, RateLimitError } from '../_shared/rateLimit.ts';
import { sanitizePositiveNumber, sanitizeStr, validateInlineImage } from '../_shared/validate.ts';

const ALLOWED_LANGUAGES = new Set(['English', 'Hindi', 'Kannada', 'Urdu']);
const ALLOWED_PLATFORMS = new Set(['Instagram', 'Facebook', 'WhatsApp', 'All Platforms']);

interface PhotoMarketingAIResponse {
  product_description: string;
  instagram_caption: string;
  facebook_post: string;
  whatsapp_message: string;
  hashtags: string[];
  target_audience: string;
  campaign_idea: string;
}

Deno.serve(async (req: Request) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  if (req.method !== 'POST') {
    return errorResponse('Method not allowed', 405);
  }

  try {
    const { user, userClient, adminClient } = await requireAuthenticatedUser(req);
    const body = await req.json();

    const productName = sanitizeStr(body.productName, 140);
    if (productName.length < 2) {
      return errorResponse('Product name must be at least 2 characters.');
    }

    const productPrice = sanitizePositiveNumber(body.productPrice, 0);
    const platform = ALLOWED_PLATFORMS.has(body.platform) ? body.platform : 'All Platforms';
    const language = ALLOWED_LANGUAGES.has(body.language) ? body.language : 'English';
    const tone = sanitizeStr(body.tone || 'Friendly & Local', 80);

    const businessName = sanitizeStr(body.business?.name, 120);
    const businessCategory = sanitizeStr(body.business?.category, 80);
    const businessLocation = sanitizeStr(body.business?.location, 120);
    const businessDescription = sanitizeStr(body.business?.description, 600);
    const businessContact = sanitizeStr(body.business?.contact, 120);

    let inlineImage: { data: string; mimeType: string };

    if (body.imageBase64 && body.imageMimeType) {
      inlineImage = validateInlineImage(body.imageBase64, body.imageMimeType);
    } else if (typeof body.imagePath === 'string' && body.imagePath.startsWith(`${user.id}/`)) {
      const { data: blob, error: dlError } = await userClient.storage
        .from('product-images')
        .download(body.imagePath);

      if (dlError || !blob) {
        return errorResponse('Could not load product photo from private storage.');
      }
      const bytes = new Uint8Array(await blob.arrayBuffer());
      if (bytes.byteLength > 5 * 1024 * 1024) {
        return errorResponse('Stored product photo exceeds 5 MB limit.');
      }
      inlineImage = {
        data: encodeBase64(bytes),
        mimeType: blob.type || 'image/jpeg',
      };
    } else {
      return errorResponse('Please upload a product photo or choose a product that has a photo.');
    }

    await enforceAiRateLimit(adminClient, user.id, 'photo-to-marketing');

    const systemInstruction = `You are MarketMate AI, a senior small-business marketing strategist for Indian cafés, bakeries, boutiques, home sellers, and local stores.
Analyze the uploaded product photo carefully (visual texture, packaging, presentation, colors, occasion) together with the product and business context.
Write natural, authentic marketing copy tailored to Indian buyers in the requested language (${language}) and tone (${tone}).
If language is Hindi, Kannada, or Urdu, write the captions, product description, and WhatsApp message natively in that language's script (with natural everyday phrasing small businesses use in India). Keep hashtags practical and searchable.
Return ONLY valid JSON with exact keys:
{
  "product_description": "string",
  "instagram_caption": "string",
  "facebook_post": "string",
  "whatsapp_message": "string",
  "hashtags": ["#tag1", "#tag2"],
  "target_audience": "string",
  "campaign_idea": "string"
}`;

    const promptText = `Business Context:
- Name: ${businessName || 'Local Indian Business'}
- Category: ${businessCategory || 'Small Business'}
- Location: ${businessLocation || 'India'}
- Description: ${businessDescription || 'N/A'}
- Contact: ${businessContact || 'N/A'}

Product Details:
- Name: ${productName}
- Price: ₹${productPrice}
- Primary Platform Focus: ${platform}
- Language: ${language}
- Tone: ${tone}

Inspect the attached product photo and generate all 7 marketing fields in JSON.`;

    const parts: GeminiPart[] = [
      { inlineData: { mimeType: inlineImage.mimeType, data: inlineImage.data } },
      { text: promptText },
    ];

    const aiData = await callGeminiJson<PhotoMarketingAIResponse>({
      systemInstruction,
      parts,
      temperature: 0.75,
    });

    const normalized: PhotoMarketingAIResponse = {
      product_description: sanitizeStr(aiData.product_description, 2000),
      instagram_caption: sanitizeStr(aiData.instagram_caption, 2200),
      facebook_post: sanitizeStr(aiData.facebook_post, 2200),
      whatsapp_message: sanitizeStr(aiData.whatsapp_message, 2200),
      hashtags: Array.isArray(aiData.hashtags)
        ? aiData.hashtags
            .map((h) => sanitizeStr(String(h), 60))
            .filter(Boolean)
            .slice(0, 15)
        : [],
      target_audience: sanitizeStr(aiData.target_audience, 800),
      campaign_idea: sanitizeStr(aiData.campaign_idea, 1200),
    };

    return jsonResponse(normalized);
  } catch (err) {
    if (err instanceof AuthError) return errorResponse(err.message, 401);
    if (err instanceof RateLimitError) return errorResponse(err.message, 429);
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    return errorResponse(message, 400);
  }
});
