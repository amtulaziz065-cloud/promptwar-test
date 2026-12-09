import React, { useEffect, useState } from 'react';
import { ImagePlus, Trash2, Upload } from 'lucide-react';
import { Button, Input, Modal, Textarea } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { getErrorMessage } from '@/lib/errors';
import { parseNonNegativeNumber, validateProductImage } from '@/lib/validators';
import {
  createProduct,
  removeProductImage,
  updateProduct,
  uploadProductImage,
} from '@/services/productService';
import type { Product } from '@/types/database';

interface ProductModalProps {
  open: boolean;
  onClose: () => void;
  businessId: string;
  product: Product | null;
  existingImageUrl?: string | null;
  onSaved: () => void;
}

export function ProductModal({
  open,
  onClose,
  businessId,
  product,
  existingImageUrl,
  onSaved,
}: ProductModalProps) {
  const { user } = useAuth();
  const { toast } = useToast();

  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [price, setPrice] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [removeExistingPhoto, setRemoveExistingPhoto] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setFile(null);
    setRemoveExistingPhoto(false);
    if (product) {
      setName(product.name);
      setCategory(product.category);
      setPrice(String(product.price));
      setCostPrice(String(product.cost_price));
      setDescription(product.description);
      setPreviewUrl(existingImageUrl ?? null);
    } else {
      setName('');
      setCategory('');
      setPrice('');
      setCostPrice('');
      setDescription('');
      setPreviewUrl(null);
    }
  }, [open, product, existingImageUrl]);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;

    const validationError = validateProductImage(selected);
    if (validationError) {
      setErrors((prev) => ({ ...prev, image: validationError }));
      return;
    }

    setErrors((prev) => {
      const next = { ...prev };
      delete next.image;
      return next;
    });
    setFile(selected);
    setRemoveExistingPhoto(false);
    setPreviewUrl(URL.createObjectURL(selected));
  };

  const handleClearPhoto = () => {
    setFile(null);
    setPreviewUrl(null);
    setRemoveExistingPhoto(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const nextErrors: Record<string, string> = {};
    if (name.trim().length < 2) nextErrors.name = 'Product name must be at least 2 characters.';
    if (!price || Number(price) < 0 || Number.isNaN(Number(price))) {
      nextErrors.price = 'Enter a valid selling price in ₹.';
    }
    if (costPrice && (Number(costPrice) < 0 || Number.isNaN(Number(costPrice)))) {
      nextErrors.costPrice = 'Cost price cannot be negative.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSaving(true);
    let newlyUploadedPath: string | null = null;
    const previousImagePath = product?.image_path ?? null;

    try {
      let nextImagePath: string | null = removeExistingPhoto ? null : previousImagePath;

      if (file) {
        newlyUploadedPath = await uploadProductImage(user.id, file);
        nextImagePath = newlyUploadedPath;
      }

      const payload = {
        name,
        category: category.trim() || 'General',
        price: parseNonNegativeNumber(price, 0),
        cost_price: parseNonNegativeNumber(costPrice, 0),
        description,
        image_path: nextImagePath,
      };

      if (product) {
        await updateProduct(user.id, product.id, payload);
        toast({ variant: 'success', title: 'Product updated' });
      } else {
        await createProduct(user.id, businessId, payload);
        toast({ variant: 'success', title: 'Product added to catalog' });
      }

      // Remove old storage object only AFTER database commit succeeds
      if (previousImagePath && (newlyUploadedPath || removeExistingPhoto)) {
        await removeProductImage(previousImagePath);
      }

      onSaved();
      onClose();
    } catch (err) {
      // Clean up orphaned upload if DB write failed
      if (newlyUploadedPath) {
        await removeProductImage(newlyUploadedPath);
      }
      toast({
        variant: 'error',
        title: 'Failed to save product',
        description: getErrorMessage(err, 'Please try again.'),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={product ? 'Edit Product' : 'Add New Product'}
      description="Photos are stored in your private Supabase bucket and validated (JPG, PNG, WebP up to 5 MB)."
      footer={
        <>
          <Button variant="secondary" pill onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="product-form" pill isLoading={saving}>
            {product ? 'Save Changes' : 'Add Product'}
          </Button>
        </>
      }
    >
      <form id="product-form" onSubmit={handleSubmit} className="space-y-4">
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-medium text-ink-secondary">Product Photo</label>
            {previewUrl && (
              <button
                type="button"
                onClick={handleClearPhoto}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-status-danger hover:underline"
              >
                <Trash2 className="h-3 w-3" />
                Remove photo
              </button>
            )}
          </div>
          <label className="flex cursor-pointer items-center gap-4 rounded-lg border border-dashed border-line bg-surface-input p-3.5 transition-colors hover:border-brand-500">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Product preview"
                className="h-16 w-16 rounded-md object-cover border border-line-subtle"
              />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-md bg-surface-elevated text-ink-muted">
                <ImagePlus className="h-6 w-6" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 text-xs font-medium text-ink-primary">
                <Upload className="h-3.5 w-3.5 text-brand-400" />
                {file ? file.name : previewUrl ? 'Replace current photo' : 'Choose product photo'}
              </p>
              <p className="mt-1 text-[11px] text-ink-muted">JPG, PNG, or WebP · Max 5 MB</p>
            </div>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>
          {errors.image && <p className="mt-1.5 text-xs text-status-danger">{errors.image}</p>}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label="Product Name *"
            placeholder="e.g. Belgian Chocolate Truffle Cake"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={errors.name}
          />
          <Input
            label="Category"
            placeholder="e.g. Cakes, Kurta, Cold Brew"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label="Selling Price (₹) *"
            type="number"
            min={0}
            step="1"
            placeholder="450"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            error={errors.price}
          />
          <Input
            label="Cost Price (₹)"
            type="number"
            min={0}
            step="1"
            placeholder="210"
            value={costPrice}
            onChange={(e) => setCostPrice(e.target.value)}
            error={errors.costPrice}
          />
        </div>

        <Textarea
          label="Description"
          rows={3}
          placeholder="Key ingredients, sizing, occasion, or unique selling points..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </form>
    </Modal>
  );
}
