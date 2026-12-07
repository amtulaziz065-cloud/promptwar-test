import { requireSupabase } from '@/lib/supabase';
import {
  parseNonNegativeNumber,
  sanitizeFileName,
  sanitizeText,
  validateProductImage,
} from '@/lib/validators';
import type { Product } from '@/types/database';

const BUCKET = 'product-images';

export interface ProductInput {
  name: string;
  category: string;
  price: number;
  cost_price: number;
  description: string;
  image_path?: string | null;
}

export async function fetchProducts(businessId: string): Promise<Product[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('business_id', businessId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export async function uploadProductImage(userId: string, file: File): Promise<string> {
  const validationError = validateProductImage(file);
  if (validationError) throw new Error(validationError);

  const supabase = requireSupabase();
  const path = `${userId}/${Date.now()}-${sanitizeFileName(file.name)}`;

  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type,
  });

  if (error) throw error;
  return path;
}

export async function removeProductImage(path: string | null | undefined): Promise<void> {
  if (!path) return;
  const supabase = requireSupabase();
  await supabase.storage.from(BUCKET).remove([path]);
}

export async function getProductImageSignedUrl(path: string | null): Promise<string | null> {
  if (!path) return null;
  const supabase = requireSupabase();
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 3600);
  if (error) return null;
  return data.signedUrl;
}

export async function getSignedUrlsMap(paths: Array<string | null>): Promise<Record<string, string>> {
  const uniquePaths = Array.from(new Set(paths.filter((p): p is string => Boolean(p))));
  if (uniquePaths.length === 0) return {};

  const supabase = requireSupabase();
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(uniquePaths, 3600);
  if (error || !data) return {};

  const map: Record<string, string> = {};
  for (const item of data) {
    if (item.path && item.signedUrl) {
      map[item.path] = item.signedUrl;
    }
  }
  return map;
}

export async function createProduct(
  userId: string,
  businessId: string,
  input: ProductInput
): Promise<Product> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('products')
    .insert({
      user_id: userId,
      business_id: businessId,
      name: sanitizeText(input.name, 140),
      category: sanitizeText(input.category || 'General', 80),
      price: parseNonNegativeNumber(input.price, 0),
      cost_price: parseNonNegativeNumber(input.cost_price, 0),
      description: sanitizeText(input.description, 1200),
      image_path: input.image_path ?? null,
    })
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function updateProduct(
  userId: string,
  productId: string,
  input: ProductInput
): Promise<Product> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('products')
    .update({
      name: sanitizeText(input.name, 140),
      category: sanitizeText(input.category || 'General', 80),
      price: parseNonNegativeNumber(input.price, 0),
      cost_price: parseNonNegativeNumber(input.cost_price, 0),
      description: sanitizeText(input.description, 1200),
      image_path: input.image_path ?? null,
    })
    .eq('id', productId)
    .eq('user_id', userId)
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function deleteProduct(userId: string, product: Product): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase
    .from('products')
    .delete()
    .eq('id', product.id)
    .eq('user_id', userId);

  if (error) throw error;
  await removeProductImage(product.image_path);
}
