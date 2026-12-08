import type { AutopilotDay, Business, Product } from './database';

export type SupportedLanguage = 'English' | 'Hindi' | 'Kannada' | 'Urdu';

export interface PhotoMarketingRequest {
  productName: string;
  productPrice: number;
  platform: 'Instagram' | 'Facebook' | 'WhatsApp' | 'All Platforms';
  language: SupportedLanguage;
  tone: string;
  imageBase64?: string;
  imageMimeType?: string;
  imagePath?: string;
  business?: Pick<Business, 'name' | 'category' | 'location' | 'description' | 'contact'>;
}

export interface PhotoMarketingResult {
  product_description: string;
  instagram_caption: string;
  facebook_post: string;
  whatsapp_message: string;
  hashtags: string[];
  target_audience: string;
  campaign_idea: string;
}

export interface AutopilotGenerateRequest {
  mode: 'full' | 'single_day' | 'strategy';
  goal: string;
  language: SupportedLanguage;
  platform?: string;
  business?: Pick<Business, 'name' | 'category' | 'location' | 'description' | 'target_audience'>;
  product?: Pick<Product, 'name' | 'price'> | null;
  dayNumber?: number;
  otherThemes?: string[];
}

export interface CampaignStrategyResult {
  title: string;
  description: string;
  promotional_message: string;
  action_steps: string[];
}

export interface CustomerSegment {
  name: string;
  age_range: string;
  interests: string[];
  motivations: string[];
  concerns: string[];
  best_platform: string;
  recommended_message: string;
}

export interface OfferAdviceItem {
  offer_type: 'discount' | 'bogo' | 'bundle' | 'free_delivery' | 'limited_time';
  appeal: string;
  risks: string;
}

export interface MarketingDoctorRecommendation {
  priority: number;
  problem: string;
  why_it_matters: string;
  recommended_action: string;
  expected_benefit: string;
  how_to_measure: string;
}

export type AutopilotDayDraft = AutopilotDay;
