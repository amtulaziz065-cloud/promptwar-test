export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  created_at: string;
  updated_at: string;
}

export interface Business {
  id: string;
  user_id: string;
  name: string;
  category: string;
  location: string;
  description: string;
  contact: string;
  target_audience: string;
  monthly_marketing_budget: number;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  business_id: string;
  user_id: string;
  name: string;
  category: string;
  price: number;
  cost_price: number;
  description: string;
  image_path: string | null;
  created_at: string;
  updated_at: string;
}

export type CampaignStatus = 'draft' | 'active' | 'paused' | 'completed';

export interface Campaign {
  id: string;
  business_id: string;
  user_id: string;
  product_id: string | null;
  name: string;
  platform: string;
  status: CampaignStatus;
  objective: string;
  budget: number;
  description: string;
  promotional_message: string;
  action_steps: string[];
  created_at: string;
  updated_at: string;
}

export interface ContentItem {
  id: string;
  business_id: string;
  user_id: string;
  product_id: string | null;
  campaign_id: string | null;
  product_name: string;
  product_price: number;
  platform: string;
  language: string;
  tone: string;
  image_path: string | null;
  product_description: string;
  instagram_caption: string;
  facebook_post: string;
  whatsapp_message: string;
  hashtags: string[];
  target_audience: string;
  campaign_idea: string;
  created_at: string;
  updated_at: string;
}

export interface AutopilotDay {
  day: number;
  theme: string;
  platform: string;
  caption: string;
  visual_idea: string;
  cta: string;
  hashtags: string[];
  completed: boolean;
}

export interface MarketingPlan {
  id: string;
  business_id: string;
  user_id: string;
  product_id: string | null;
  title: string;
  goal: string;
  language: string;
  days: AutopilotDay[];
  created_at: string;
  updated_at: string;
}

export interface CampaignMetric {
  id: string;
  business_id: string;
  user_id: string;
  campaign_id: string | null;
  campaign_name: string;
  platform: string;
  recorded_date: string;
  impressions: number;
  reach: number;
  likes: number;
  comments: number;
  shares: number;
  enquiries: number;
  purchases: number;
  spend: number;
  revenue: number;
  notes: string;
  created_at: string;
  updated_at: string;
}

export type OfferType = 'discount' | 'bogo' | 'bundle' | 'free_delivery' | 'limited_time';

export interface SavedOffer {
  id: string;
  business_id: string;
  user_id: string;
  product_id: string | null;
  title: string;
  offer_type: OfferType;
  selling_price: number;
  product_cost: number;
  stock: number;
  budget: number;
  objective: string;
  projected_revenue: number;
  projected_profit: number;
  profit_margin_pct: number;
  is_loss: boolean;
  ai_appeal: string;
  ai_risks: string;
  created_at: string;
  updated_at: string;
}

export interface CustomerSegmentItem {
  name: string;
  age_range: string;
  interests: string[];
  motivations: string[];
  concerns: string[];
  best_platform: string;
  recommended_message: string;
}

export interface CustomerSegmentSet {
  id: string;
  business_id: string;
  user_id: string;
  focus_goal: string;
  segments: CustomerSegmentItem[];
  created_at: string;
  updated_at: string;
}
