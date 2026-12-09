import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Pencil, Plus, Search, Store, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/layout';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  Input,
  Modal,
  SkeletonCard,
} from '@/components/ui';
import { ProductModal } from '@/features/products/ProductModal';
import { useAuth } from '@/hooks/useAuth';
import { useBusiness } from '@/hooks/useBusiness';
import { useToast } from '@/hooks/useToast';
import { getErrorMessage } from '@/lib/errors';
import { formatINR } from '@/lib/formatters';
import { deleteProduct, fetchProducts, getSignedUrlsMap } from '@/services/productService';
import type { Product } from '@/types/database';

export function ProductsPage() {
  const { user } = useAuth();
  const { business, loading: businessLoading } = useBusiness();
  const { toast } = useToast();

  const [products, setProducts] = useState<Product[]>([]);
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadProducts = useCallback(async () => {
    if (!business) {
      setProducts([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const list = await fetchProducts(business.id);
      setProducts(list);
      const urlMap = await getSignedUrlsMap(list.map((p) => p.image_path));
      setSignedUrls(urlMap);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load products.'));
    } finally {
      setLoading(false);
    }
  }, [business]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const handleConfirmDelete = async () => {
    if (!user || !deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProduct(user.id, deleteTarget);
      toast({ variant: 'success', title: 'Product deleted' });
      setDeleteTarget(null);
      await loadProducts();
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Delete failed',
        description: getErrorMessage(err, 'Could not delete product.'),
      });
    } finally {
      setDeleting(false);
    }
  };

  const filtered = products.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q)
    );
  });

  if (businessLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  if (!business) {
    return (
      <div className="space-y-6">
        <PageHeader title="Products" description="Manage your catalog with private product photos." />
        <EmptyState
          icon={<Store className="h-5 w-5" />}
          title="Set up your Business Profile first"
          description="Products belong to your business workspace. Create your Business Profile in 30 seconds to start adding products."
          action={
            <Link to="/app/business">
              <Button pill>Go to Business Profile</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Products"
        description={`Catalog for ${business.name} (${products.length} items)`}
        actions={
          <Button
            pill
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => {
              setEditingProduct(null);
              setModalOpen(true);
            }}
          >
            Add Product
          </Button>
        }
      />

      {error && (
        <Alert variant="danger" title="Failed to load products">
          {error}
        </Alert>
      )}

      {products.length > 0 && (
        <div className="max-w-sm">
          <Input
            pill
            placeholder="Search products by name or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Package className="h-5 w-5" />}
          title={products.length === 0 ? 'No products added yet' : 'No matching products'}
          description={
            products.length === 0
              ? 'Upload your first product with a photo and ₹ price so you can reuse it in Photo-to-Marketing AI and Smart Offers.'
              : 'Try clearing or changing your search query.'
          }
          action={
            products.length === 0 ? (
              <Button
                pill
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={() => {
                  setEditingProduct(null);
                  setModalOpen(true);
                }}
              >
                Add First Product
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((product) => {
            const imgUrl = product.image_path ? signedUrls[product.image_path] : null;
            const margin =
              product.price > 0 && product.cost_price > 0
                ? Math.round(((product.price - product.cost_price) / product.price) * 100)
                : null;

            return (
              <Card key={product.id} interactive padding="none" className="overflow-hidden flex flex-col">
                <div className="relative h-44 w-full bg-surface-elevated">
                  {imgUrl ? (
                    <img
                      src={imgUrl}
                      alt={product.name}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-ink-muted">
                      <Package className="h-8 w-8 opacity-50" />
                    </div>
                  )}
                  <Badge className="absolute left-3 top-3 bg-surface-card/90 backdrop-blur-sm">
                    {product.category}
                  </Badge>
                </div>

                <CardContent className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-semibold text-ink-primary">{product.name}</h3>
                      <span className="tabular-nums shrink-0 text-sm font-bold text-brand-400">
                        {formatINR(product.price)}
                      </span>
                    </div>
                    {margin !== null && (
                      <p className="mt-1 text-[11px] text-ink-muted tabular-nums">
                        Cost {formatINR(product.cost_price)} · Gross margin {margin}%
                      </p>
                    )}
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-ink-secondary">
                      {product.description || 'No description added.'}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-end gap-2 border-t border-line-subtle pt-3">
                    <Button
                      variant="ghost"
                      size="sm"
                      leftIcon={<Pencil className="h-3.5 w-3.5" />}
                      onClick={() => {
                        setEditingProduct(product);
                        setModalOpen(true);
                      }}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-status-danger hover:bg-status-danger-soft hover:text-status-danger"
                      leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                      onClick={() => setDeleteTarget(product)}
                    >
                      Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <ProductModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        businessId={business.id}
        product={editingProduct}
        existingImageUrl={editingProduct?.image_path ? signedUrls[editingProduct.image_path] : null}
        onSaved={loadProducts}
      />

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete product?"
        description="This removes the product from your catalog and deletes its uploaded image from private storage."
        footer={
          <>
            <Button variant="secondary" pill onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="danger" pill isLoading={deleting} onClick={handleConfirmDelete}>
              Delete Product
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-secondary">
          Are you sure you want to delete <strong className="text-ink-primary">{deleteTarget?.name}</strong>?
        </p>
      </Modal>
    </div>
  );
}
