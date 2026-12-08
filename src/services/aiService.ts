import { requireSupabase } from '@/lib/supabase';
import type {
  AutopilotGenerateRequest,
  CampaignStrategyResult,
  CustomerSegment,
  MarketingDoctorRecommendation,
  OfferAdviceItem,
  PhotoMarketingRequest,
  PhotoMarketingResult,
} from '@/types/ai';
import type { AutopilotDay } from '@/types/database';

async function invokeEdgeFunction<T>(functionName: string, body: unknown): Promise<T> {
  const supabase = requireSupabase();
  const { data, error } = await supabase.functions.invoke<T>(functionName, {
    body: body as Record<string, unknown>,
  });

  if (error) {
    let message = error.message || 'AI request failed.';
    const ctx = (error as { context?: Response }).context;
    if (ctx && typeof ctx.json === 'function') {
      try {
        const parsed = (await ctx.json()) as { error?: string };
        if (parsed?.error) message = parsed.error;
      } catch {
        // Keep original message if response body is not JSON
      }
    }
    if (message.includes('Failed to send a request to the Edge Function')) {
      message = `Edge Function "${functionName}" is not deployed yet or unreachable. Deploy Supabase Edge Functions and set GEMINI_API_KEY in Supabase secrets.`;
    }
    throw new Error(message);
  }

  if (!data) {
    throw new Error('Empty response received from AI service.');
  }

  return data;
}

export async function generatePhotoMarketing(
  payload: PhotoMarketingRequest
): Promise<PhotoMarketingResult> {
  return invokeEdgeFunction<PhotoMarketingResult>('photo-to-marketing', payload);
}

export async function generateAutopilotFull(
  payload: Omit<AutopilotGenerateRequest, 'mode'>
): Promise<{ days: AutopilotDay[] }> {
  return invokeEdgeFunction<{ days: AutopilotDay[] }>('generate-autopilot', {
    ...payload,
    mode: 'full',
  });
}

export async function regenerateAutopilotDay(
  payload: Omit<AutopilotGenerateRequest, 'mode'>
): Promise<{ day: AutopilotDay }> {
  return invokeEdgeFunction<{ day: AutopilotDay }>('generate-autopilot', {
    ...payload,
    mode: 'single_day',
  });
}

export async function generateCampaignStrategy(
  payload: Omit<AutopilotGenerateRequest, 'mode'>
): Promise<CampaignStrategyResult> {
  return invokeEdgeFunction<CampaignStrategyResult>('generate-autopilot', {
    ...payload,
    mode: 'strategy',
  });
}

export async function generateCustomerSegments(payload: {
  business: Record<string, unknown>;
  products: Array<{ name: string; price: number; category: string }>;
  filters?: {
    location?: string;
    interests?: string;
    productCategory?: string;
    targetAudience?: string;
  };
  focusGoal?: string;
}): Promise<{ segments: CustomerSegment[] }> {
  return invokeEdgeFunction<{ segments: CustomerSegment[] }>('customer-segments', payload);
}

export async function generateOfferAdvice(payload: {
  businessName: string;
  productName: string;
  objective: string;
  scenarios: Array<{
    offer_type: string;
    label: string;
    projected_revenue: number;
    projected_profit: number;
    profit_margin_pct: number;
    is_loss: boolean;
  }>;
}): Promise<{ advice: OfferAdviceItem[] }> {
  return invokeEdgeFunction<{ advice: OfferAdviceItem[] }>('offer-advisor', payload);
}

export async function generateMarketingDoctor(payload: {
  business: Record<string, unknown>;
  summary: Record<string, unknown>;
  campaigns: Array<Record<string, unknown>>;
}): Promise<{ recommendations: MarketingDoctorRecommendation[] }> {
  return invokeEdgeFunction<{ recommendations: MarketingDoctorRecommendation[] }>(
    'marketing-doctor',
    payload
  );
}
