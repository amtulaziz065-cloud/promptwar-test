import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookmarkCheck,
  Camera,
  Copy,
  ImagePlus,
  MessageCircle,
  RefreshCw,
  Sparkles,
  Store,
  Trash2,
  Upload,
} from 'lucide-react';
import { PageHeader } from '@/components/layout';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Select,
  SkeletonCard,
  Tabs,
  Textarea,
} from '@/components/ui';
import { WhatsAppShareModal } from '@/features/whatsapp-assistant/WhatsAppShareModal';
import { useAuth } from '@/hooks/useAuth';
import { useBusiness } from '@/hooks/useBusiness';
import { useToast } from '@/hooks/useToast';
import { formatDate, formatINR } from '@/lib/formatters';
import { parseNonNegativeNumber, validateProductImage } from '@/lib/validators';
import { generatePhotoMarketing } from '@/services/aiService';
import { deleteContentItem, fetchSavedContent, saveContentItem } from '@/services/contentService';
import { fetchProducts, getSignedUrlsMap, uploadProductImage } from '@/services/productService';
import type { PhotoMarketingResult, SupportedLanguage } from '@/types/ai';
import type { ContentItem, Product } from '@/types/database';

const PLATFORM_OPTIONS = [
  { value: 'All Platforms', label: 'All Platforms (IG + FB + WhatsApp)' },
  { value: 'Instagram', label: 'Instagram Focus' },
  { value: 'Facebook', label: 'Facebook Focus' },
  { value: 'WhatsApp', label: 'WhatsApp Focus' },
];

const LANGUAGE_OPTIONS = [
  { value: 'English', label: 'English' },
  { value: 'Hindi', label: 'Hindi (हिन्दी)' },
  { value: 'Kannada', label: 'Kannada (ಕನ್ನಡ)' },
  { value: 'Urdu', label: 'Urdu (اردو)' },
];

const TONE_OPTIONS = [
  { value: 'Friendly & Local', label: 'Friendly & Local' },
  { value: 'Premium & Aesthetic', label: 'Premium & Aesthetic' },
  { value: 'Festive & Urgent', label: 'Festive & Urgent' },
  { value: 'Warm & Story-led', label: 'Warm & Story-led' },
];

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

export function PhotoMarketingPage() {
  const { user } = useAuth();
  const { business, loading: businessLoading } = useBusiness();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<'studio' | 'saved'>('studio');
  const [products, setProducts] = useState<Product[]>([]);
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});
  const [savedItems, setSavedItems] = useState<ContentItem[]>([]);
  const [loadingSaved, setLoadingSaved] = useState(false);

  // Inputs
  const [selectedProductId, setSelectedProductId] = useState('');
  const [productName, setProductName] = useState('');
  const [productPrice, setProductPrice] = useState('');
  const [platform, setPlatform] = useState<'Instagram' | 'Facebook' | 'WhatsApp' | 'All Platforms'>('All Platforms');
  const [language, setLanguage] = useState<SupportedLanguage>('English');
  const [tone, setTone] = useState('Friendly & Local');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [storedImagePath, setStoredImagePath] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);

  // Output state
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<PhotoMarketingResult | null>(null);
  const [waModalOpen, setWaModalOpen] = useState(false);
  const [waInitialMessage, setWaInitialMessage] = useState('');

  const loadWorkspaceData = useCallback(async () => {
    if (!business) return;
    setLoadingSaved(true);
    try {
      const [prodList, contentList] = await Promise.all([
        fetchProducts(business.id),
        fetchSavedContent(business.id),
      ]);
      setProducts(prodList);
      setSavedItems(contentList);
      const urlMap = await getSignedUrlsMap([
        ...prodList.map((p) => p.image_path),
        ...contentList.map((c) => c.image_path),
      ]);
      setSignedUrls(urlMap);
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Unable to load catalog or saved content',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setLoadingSaved(false);
    }
  }, [business, toast]);

  useEffect(() => {
    loadWorkspaceData();
  }, [loadWorkspaceData]);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleSelectCatalogProduct = (productId: string) => {
    setSelectedProductId(productId);
    setImageError(null);
    if (!productId) {
      setStoredImagePath(null);
      return;
    }
    const found = products.find((p) => p.id === productId);
    if (!found) return;
    setProductName(found.name);
    setProductPrice(String(found.price));
    setUploadedFile(null);
    setStoredImagePath(found.image_path);
    setPreviewUrl(found.image_path ? signedUrls[found.image_path] ?? null : null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateProductImage(file);
    if (err) {
      setImageError(err);
      return;
    }
    setImageError(null);
    setUploadedFile(file);
    setStoredImagePath(null);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleGenerate = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!business) return;
    if (productName.trim().length < 2) {
      toast({ variant: 'warning', title: 'Enter a product name first' });
      return;
    }
    if (!uploadedFile && !storedImagePath) {
      setImageError('Upload a product photo or select a product that already has a photo.');
      return;
    }

    setGenerating(true);
    try {
      let imageBase64: string | undefined;
      let imageMimeType: string | undefined;

      if (uploadedFile) {
        imageBase64 = await fileToBase64(uploadedFile);
        imageMimeType = uploadedFile.type;
      }

      const generated = await generatePhotoMarketing({
        productName: productName.trim(),
        productPrice: parseNonNegativeNumber(productPrice, 0),
        platform,
        language,
        tone,
        imageBase64,
        imageMimeType,
        imagePath: !uploadedFile && storedImagePath ? storedImagePath : undefined,
        business: {
          name: business.name,
          category: business.category,
          location: business.location,
          description: business.description,
          contact: business.contact,
        },
      });

      setResult(generated);
      toast({ variant: 'success', title: 'Marketing kit generated by Gemini' });
    } catch (err) {
      toast({
        variant: 'error',
        title: 'AI generation failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({ variant: 'success', title: `${label} copied` });
    } catch {
      toast({ variant: 'error', title: 'Clipboard permission denied' });
    }
  };

  const handleSaveResult = async () => {
    if (!user || !business || !result) return;
    setSaving(true);
    try {
      let savedImagePath = storedImagePath;
      if (uploadedFile && !savedImagePath) {
        savedImagePath = await uploadProductImage(user.id, uploadedFile);
        setStoredImagePath(savedImagePath);
      }

      await saveContentItem(user.id, business.id, {
        product_id: selectedProductId || null,
        product_name: productName,
        product_price: parseNonNegativeNumber(productPrice, 0),
        platform,
        language,
        tone,
        image_path: savedImagePath,
        ...result,
      });

      toast({ variant: 'success', title: 'Saved to your Content Library' });
      await loadWorkspaceData();
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Could not save content',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSaved = async (id: string) => {
    if (!user) return;
    try {
      await deleteContentItem(user.id, id);
      toast({ variant: 'success', title: 'Saved item deleted' });
      setSavedItems((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Could not delete item.',
      });
    }
  };

  const openWhatsApp = (message: string) => {
    setWaInitialMessage(message);
    setWaModalOpen(true);
  };

  if (businessLoading) {
    return (
      <div className="grid gap-5 lg:grid-cols-2">
        <SkeletonCard lines={6} />
        <SkeletonCard lines={6} />
      </div>
    );
  }

  if (!business) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Photo-to-Marketing AI"
          description="Turn any product photo into multilingual marketing copy powered by Gemini."
        />
        <EmptyState
          icon={<Store className="h-5 w-5" />}
          title="Set up your Business Profile first"
          description="Gemini tailors captions, hashtags, and local CTAs using your business name, city, and category."
          action={
            <Link to="/app/business">
              <Button pill>Create Business Profile</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Photo-to-Marketing AI"
        description="Upload a product photo and generate editable posts in English, Hindi, Kannada, or Urdu."
        badge={<Badge variant="brand">Gemini Multimodal</Badge>}
        actions={
          <Tabs
            activeId={activeTab}
            onChange={(id) => setActiveTab(id as 'studio' | 'saved')}
            items={[
              { id: 'studio', label: 'AI Studio', icon: <Sparkles className="h-3.5 w-3.5" /> },
              { id: 'saved', label: `Saved (${savedItems.length})`, icon: <BookmarkCheck className="h-3.5 w-3.5" /> },
            ]}
          />
        }
      />

      {activeTab === 'studio' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Input Studio */}
          <Card glow padding="lg" className="lg:col-span-5 h-fit">
            <CardHeader>
              <div>
                <CardTitle>Product Input</CardTitle>
                <CardDescription>Pick from your catalog or upload a fresh product photo.</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleGenerate} className="space-y-4">
                {products.length > 0 && (
                  <Select
                    label="Load from Product Catalog (optional)"
                    value={selectedProductId}
                    onChange={(e) => handleSelectCatalogProduct(e.target.value)}
                    options={[
                      { value: '', label: '— Upload custom photo —' },
                      ...products.map((p) => ({
                        value: p.id,
                        label: `${p.name} (${formatINR(p.price)})`,
                      })),
                    ]}
                  />
                )}

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-ink-secondary">
                    Product Photo *
                  </label>
                  <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-line bg-surface-input p-4 text-center transition-colors hover:border-brand-500">
                    {previewUrl ? (
                      <img
                        src={previewUrl}
                        alt="Selected product"
                        className="mb-3 max-h-48 w-full rounded-md object-cover border border-line-subtle"
                      />
                    ) : (
                      <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-surface-elevated text-brand-400">
                        <ImagePlus className="h-5 w-5" />
                      </div>
                    )}
                    <p className="flex items-center gap-1.5 text-xs font-medium text-ink-primary">
                      <Upload className="h-3.5 w-3.5 text-brand-400" />
                      {uploadedFile ? uploadedFile.name : previewUrl ? 'Change photo' : 'Upload JPG, PNG, or WebP'}
                    </p>
                    <p className="mt-1 text-[11px] text-ink-muted">Max 5 MB · Validated client &amp; server side</p>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>
                  {imageError && <p className="mt-1.5 text-xs text-status-danger">{imageError}</p>}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    label="Product Name *"
                    placeholder="e.g. Mango Mastani"
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                  />
                  <Input
                    label="Price (₹) *"
                    type="number"
                    min={0}
                    placeholder="180"
                    value={productPrice}
                    onChange={(e) => setProductPrice(e.target.value)}
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Select
                    label="Primary Platform"
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value as typeof platform)}
                    options={PLATFORM_OPTIONS}
                  />
                  <Select
                    label="Output Language"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
                    options={LANGUAGE_OPTIONS}
                  />
                </div>

                <Select
                  label="Brand Tone"
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  options={TONE_OPTIONS}
                />

                <Button
                  type="submit"
                  pill
                  size="lg"
                  className="w-full"
                  isLoading={generating}
                  leftIcon={result ? <RefreshCw className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
                >
                  {result ? 'Regenerate Marketing Kit' : 'Generate Marketing Kit'}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Right Output Canvas */}
          <div className="space-y-4 lg:col-span-7">
            {generating ? (
              <div className="space-y-4">
                <SkeletonCard lines={4} />
                <SkeletonCard lines={4} />
                <SkeletonCard lines={3} />
              </div>
            ) : !result ? (
              <EmptyState
                icon={<Camera className="h-5 w-5" />}
                title="Upload a photo to generate your campaign kit"
                description="Gemini inspects your product photo and crafts a product description, Instagram caption, Facebook post, WhatsApp message, hashtags, target audience, and campaign idea."
                className="min-h-[420px]"
              />
            ) : (
              <>
                <Card padding="md">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-ink-primary">
                        Ready to edit, copy, or share
                      </p>
                      <p className="text-xs text-ink-secondary">
                        Language: {language} · Tone: {tone}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        pill
                        isLoading={generating}
                        leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                        onClick={() => handleGenerate()}
                      >
                        Regenerate
                      </Button>
                      <Button
                        variant="ai"
                        size="sm"
                        pill
                        leftIcon={<MessageCircle className="h-3.5 w-3.5" />}
                        onClick={() => openWhatsApp(result.whatsapp_message)}
                      >
                        WhatsApp Share
                      </Button>
                      <Button
                        size="sm"
                        pill
                        isLoading={saving}
                        leftIcon={<BookmarkCheck className="h-3.5 w-3.5" />}
                        onClick={handleSaveResult}
                      >
                        Save
                      </Button>
                    </div>
                  </div>
                </Card>

                <EditableOutputCard
                  title="Product Description"
                  value={result.product_description}
                  onChange={(val) => setResult({ ...result, product_description: val })}
                  onCopy={() => handleCopy('Product description', result.product_description)}
                />

                <EditableOutputCard
                  title="Instagram Caption"
                  value={result.instagram_caption}
                  onChange={(val) => setResult({ ...result, instagram_caption: val })}
                  onCopy={() =>
                    handleCopy(
                      'Instagram caption',
                      `${result.instagram_caption}\n\n${result.hashtags.join(' ')}`
                    )
                  }
                />

                <EditableOutputCard
                  title="Facebook Post"
                  value={result.facebook_post}
                  onChange={(val) => setResult({ ...result, facebook_post: val })}
                  onCopy={() => handleCopy('Facebook post', result.facebook_post)}
                />

                <EditableOutputCard
                  title="WhatsApp Message"
                  value={result.whatsapp_message}
                  onChange={(val) => setResult({ ...result, whatsapp_message: val })}
                  onCopy={() => handleCopy('WhatsApp message', result.whatsapp_message)}
                  extraAction={
                    <Button
                      variant="ai"
                      size="sm"
                      pill
                      leftIcon={<MessageCircle className="h-3.5 w-3.5" />}
                      onClick={() => openWhatsApp(result.whatsapp_message)}
                    >
                      Open wa.me
                    </Button>
                  }
                />

                <Card padding="md">
                  <CardHeader className="mb-2">
                    <CardTitle className="text-sm">Hashtags</CardTitle>
                    <Button
                      variant="ghost"
                      size="sm"
                      leftIcon={<Copy className="h-3.5 w-3.5" />}
                      onClick={() => handleCopy('Hashtags', result.hashtags.join(' '))}
                    >
                      Copy
                    </Button>
                  </CardHeader>
                  <div className="mb-3 flex flex-wrap gap-1.5">
                    {result.hashtags.map((tag, idx) => (
                      <Badge key={`${tag}-${idx}`} variant="brand">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                  <Input
                    label="Edit hashtags (space or comma separated)"
                    value={result.hashtags.join(' ')}
                    onChange={(e) =>
                      setResult({
                        ...result,
                        hashtags: e.target.value
                          .split(/[\s,]+/)
                          .map((t) => t.trim())
                          .filter(Boolean),
                      })
                    }
                  />
                </Card>

                <div className="grid gap-4 sm:grid-cols-2">
                  <EditableOutputCard
                    title="Target Audience"
                    rows={3}
                    value={result.target_audience}
                    onChange={(val) => setResult({ ...result, target_audience: val })}
                    onCopy={() => handleCopy('Target audience', result.target_audience)}
                  />
                  <EditableOutputCard
                    title="Campaign Idea"
                    rows={3}
                    value={result.campaign_idea}
                    onChange={(val) => setResult({ ...result, campaign_idea: val })}
                    onCopy={() => handleCopy('Campaign idea', result.campaign_idea)}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      ) : loadingSaved ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : savedItems.length === 0 ? (
        <EmptyState
          icon={<BookmarkCheck className="h-5 w-5" />}
          title="No saved AI content yet"
          description="Generate copy in the AI Studio tab and click Save to build your reusable content library."
          action={
            <Button pill onClick={() => setActiveTab('studio')}>
              Go to AI Studio
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {savedItems.map((item) => {
            const thumb = item.image_path ? signedUrls[item.image_path] : null;
            return (
              <Card key={item.id} interactive padding="md" className="flex flex-col justify-between gap-4">
                <div className="flex gap-3.5">
                  {thumb && (
                    <img
                      src={thumb}
                      alt={item.product_name}
                      className="h-20 w-20 shrink-0 rounded-md object-cover border border-line-subtle"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-ink-primary">{item.product_name}</h3>
                      <Badge variant="brand">{item.language}</Badge>
                      <Badge>{item.platform}</Badge>
                    </div>
                    <p className="mt-0.5 text-[11px] text-ink-muted tabular-nums">
                      {formatINR(item.product_price)} · Saved {formatDate(item.created_at)}
                    </p>
                    <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-ink-secondary">
                      {item.instagram_caption || item.whatsapp_message}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line-subtle pt-3">
                  <div className="flex gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      pill
                      onClick={() => {
                        setProductName(item.product_name);
                        setProductPrice(String(item.product_price));
                        setLanguage((item.language as SupportedLanguage) || 'English');
                        setTone(item.tone);
                        setStoredImagePath(item.image_path);
                        setPreviewUrl(thumb ?? null);
                        setResult({
                          product_description: item.product_description,
                          instagram_caption: item.instagram_caption,
                          facebook_post: item.facebook_post,
                          whatsapp_message: item.whatsapp_message,
                          hashtags: item.hashtags,
                          target_audience: item.target_audience,
                          campaign_idea: item.campaign_idea,
                        });
                        setActiveTab('studio');
                      }}
                    >
                      Load in Studio
                    </Button>
                    <Button
                      variant="ai"
                      size="sm"
                      pill
                      leftIcon={<MessageCircle className="h-3.5 w-3.5" />}
                      onClick={() => openWhatsApp(item.whatsapp_message)}
                    >
                      wa.me
                    </Button>
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-status-danger hover:bg-status-danger-soft"
                    onClick={() => handleDeleteSaved(item.id)}
                    aria-label="Delete saved content"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <WhatsAppShareModal
        open={waModalOpen}
        onClose={() => setWaModalOpen(false)}
        initialMessage={waInitialMessage}
        campaignTitle={productName || 'Product Campaign'}
      />
    </div>
  );
}

function EditableOutputCard({
  title,
  value,
  onChange,
  onCopy,
  rows = 4,
  extraAction,
}: {
  title: string;
  value: string;
  onChange: (val: string) => void;
  onCopy: () => void;
  rows?: number;
  extraAction?: React.ReactNode;
}) {
  return (
    <Card padding="md">
      <CardHeader className="mb-2">
        <CardTitle className="text-sm">{title}</CardTitle>
        <div className="flex items-center gap-1.5">
          {extraAction}
          <Button variant="ghost" size="sm" leftIcon={<Copy className="h-3.5 w-3.5" />} onClick={onCopy}>
            Copy
          </Button>
        </div>
      </CardHeader>
      <Textarea rows={rows} value={value} onChange={(e) => onChange(e.target.value)} />
    </Card>
  );
}
