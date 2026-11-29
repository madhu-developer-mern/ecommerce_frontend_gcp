import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Edit, Plus, Trash2 } from 'lucide-react';
import { apiClient, extractErrorMessage } from '@/api/client';
import { Pagination, Spinner } from '@/components/ui/Primitives';
import { useToast } from '@/contexts/ToastContext';
import { formatCurrency, formatDateTime } from '@/utils/format';
import type { Brand, Category, PaginatedData, ProductSummary } from '@/types';

export function AdminProductsPage() {
  const { showToast } = useToast();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');

  const { data, isLoading, refetch } = useQuery<PaginatedData<ProductSummary>>({
    queryKey: ['admin-products', page, search],
    queryFn: async () => {
      const p = new URLSearchParams({ page: String(page), page_size: '20', include_inactive: 'true' });
      if (search) p.set('q', search);
      return (await apiClient.get(`/products/?${p.toString()}`)).data.data;
    },
  });

  const toggleActive = useMutation({
    mutationFn: ({ id, is_active }: { id: string; is_active: boolean }) =>
      apiClient.patch(`/products/${id}`, { is_active }),
    onSuccess: () => {
      refetch();
      showToast('Product status updated', 'success');
    },
  });

  const deleteProd = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/products/${id}`),
    onSuccess: () => {
      refetch();
      showToast('Product deleted', 'info');
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-slate-900">Product Management</h1>
        <Link to="/admin/products/new" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-semibold">
          <Plus className="w-4 h-4" /> Create Product
        </Link>
      </div>
      <input
        value={search}
        onChange={(e) => { setSearch(e.target.value); setPage(1); }}
        placeholder="Search by product name or SKU..."
        className="w-full max-w-md px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm"
      />

      {isLoading ? <Spinner /> : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase border-b">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3 text-right">Price</th>
                  <th className="px-4 py-3 text-right">Stock</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data?.items.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-medium text-slate-900">{p.name}</td>
                    <td className="px-4 py-3 text-slate-500">{p.sku}</td>
                    <td className="px-4 py-3">{p.category.name}</td>
                    <td className="px-4 py-3 text-right font-semibold">{formatCurrency(p.effective_price)}</td>
                    <td className="px-4 py-3 text-right">{p.available_stock}</td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => toggleActive.mutate({ id: p.id, is_active: !p.is_active })}
                        className={`px-2 py-0.5 rounded-full text-xs font-semibold ${p.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}
                      >
                        {p.is_active ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <Link to={`/admin/products/${p.id}/edit`} className="inline-flex items-center text-brand-600 hover:underline text-xs font-semibold">
                        <Edit className="w-3.5 h-3.5 mr-1" /> Edit
                      </Link>
                      <button onClick={() => deleteProd.mutate(p.id)} className="text-rose-600 text-xs font-semibold hover:underline">
                        <Trash2 className="w-3.5 h-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="p-4"><Pagination meta={data?.meta} onPageChange={setPage} /></div>
        </div>
      )}
    </div>
  );
}

export function AdminProductFormPage() {
  const { productId } = useParams();
  const isEdit = Boolean(productId);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    name: '', sku: '', category_id: '', brand_id: '', short_description: '', description: '',
    base_price: '999.00', discount_price: '', tax_rate: '18.00', initial_stock: 25, is_featured: false, is_trending: false,
  });
  const [imageFile, setImageFile] = useState<File | null>(null);

  const { data: categories } = useQuery<Category[]>({ queryKey: ['categories-flat'], queryFn: async () => (await apiClient.get('/categories/?include_inactive=true')).data.data });
  const { data: brands } = useQuery<Brand[]>({ queryKey: ['brands'], queryFn: async () => (await apiClient.get('/brands/?include_inactive=true')).data.data });
  const { data: existing } = useQuery({
    queryKey: ['product', productId],
    queryFn: async () => (await apiClient.get(`/products/${productId}`)).data.data,
    enabled: isEdit,
  });

  useEffect(() => {
    if (existing) {
      setForm({
        name: existing.name,
        sku: existing.sku,
        category_id: existing.category.id,
        brand_id: existing.brand?.id || '',
        short_description: existing.short_description || '',
        description: existing.description || '',
        base_price: existing.base_price,
        discount_price: existing.discount_price || '',
        tax_rate: existing.tax_rate,
        initial_stock: existing.available_stock,
        is_featured: existing.is_featured,
        is_trending: existing.is_trending,
      });
    }
  }, [existing]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        brand_id: form.brand_id || null,
        discount_price: form.discount_price ? form.discount_price : null,
      };
      let savedId = productId;
      if (isEdit) {
        await apiClient.patch(`/products/${productId}`, payload);
      } else {
        const res = await apiClient.post('/products/', payload);
        savedId = res.data.data.id;
      }
      if (imageFile && savedId) {
        const fd = new FormData();
        fd.append('file', imageFile);
        await apiClient.post(`/products/${savedId}/images?is_primary=true`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      }
      showToast(isEdit ? 'Product updated!' : 'Product created!', 'success');
      navigate('/admin/products');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">{isEdit ? 'Edit Product' : 'Create Product'}</h1>
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Product Name</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 rounded-lg border text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">SKU</label>
            <input required disabled={isEdit} value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className="w-full px-3 py-2 rounded-lg border text-sm disabled:bg-slate-100" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Category</label>
            <select required value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="w-full px-3 py-2 rounded-lg border text-sm">
              <option value="">Select category</option>
              {(categories || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Brand</label>
            <select value={form.brand_id} onChange={(e) => setForm({ ...form, brand_id: e.target.value })} className="w-full px-3 py-2 rounded-lg border text-sm">
              <option value="">No brand</option>
              {(brands || []).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Base Price (₹)</label>
            <input required type="number" step="0.01" value={form.base_price} onChange={(e) => setForm({ ...form, base_price: e.target.value })} className="w-full px-3 py-2 rounded-lg border text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Discount Price (₹ optional)</label>
            <input type="number" step="0.01" value={form.discount_price} onChange={(e) => setForm({ ...form, discount_price: e.target.value })} className="w-full px-3 py-2 rounded-lg border text-sm" />
          </div>
          {!isEdit && (
            <div>
              <label className="block text-xs font-semibold mb-1">Initial Stock</label>
              <input type="number" min={0} value={form.initial_stock} onChange={(e) => setForm({ ...form, initial_stock: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border text-sm" />
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold mb-1">Primary Image</label>
            <input type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files?.[0] || null)} className="w-full text-xs" />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Short Description</label>
          <input value={form.short_description} onChange={(e) => setForm({ ...form, short_description: e.target.value })} className="w-full px-3 py-2 rounded-lg border text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Full Description</label>
          <textarea required rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 rounded-lg border text-sm" />
        </div>
        <div className="flex gap-6 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" checked={form.is_featured} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} /> Featured</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={form.is_trending} onChange={(e) => setForm({ ...form, is_trending: e.target.checked })} /> Trending</label>
        </div>
        <button type="submit" className="px-5 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold">
          {isEdit ? 'Save Changes' : 'Create Product'}
        </button>
      </form>
    </div>
  );
}

export function AdminCategoriesPage() {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [parentId, setParentId] = useState('');
  const { data, refetch } = useQuery<Category[]>({ queryKey: ['admin-categories'], queryFn: async () => (await apiClient.get('/categories/?include_inactive=true')).data.data });

  const createCat = useMutation({
    mutationFn: () => apiClient.post('/categories/', { name, parent_id: parentId || null }),
    onSuccess: () => { setName(''); refetch(); showToast('Category created', 'success'); },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Category Management</h1>
      <form onSubmit={(e) => { e.preventDefault(); createCat.mutate(); }} className="bg-white rounded-xl border p-4 flex flex-wrap gap-3">
        <input required placeholder="Category Name" value={name} onChange={(e) => setName(e.target.value)} className="px-3 py-2 rounded-lg border text-sm flex-1" />
        <select value={parentId} onChange={(e) => setParentId(e.target.value)} className="px-3 py-2 rounded-lg border text-sm">
          <option value="">Top-Level Category</option>
          {(data || []).filter((c) => !c.parent_id).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <button className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-semibold">Add Category</button>
      </form>
      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-xs text-slate-500 uppercase border-b"><tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Slug</th><th className="px-4 py-3">Parent</th></tr></thead>
          <tbody className="divide-y">{(data || []).map((c) => <tr key={c.id}><td className="px-4 py-3 font-medium">{c.name}</td><td className="px-4 py-3 text-slate-500">{c.slug}</td><td className="px-4 py-3">{c.parent_name || '—'}</td></tr>)}</tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminBrandsPage() {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const { data, refetch } = useQuery<Brand[]>({ queryKey: ['admin-brands'], queryFn: async () => (await apiClient.get('/brands/?include_inactive=true')).data.data });
  const createBrand = useMutation({
    mutationFn: () => apiClient.post('/brands/', { name }),
    onSuccess: () => { setName(''); refetch(); showToast('Brand created', 'success'); },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Brand Management</h1>
      <form onSubmit={(e) => { e.preventDefault(); createBrand.mutate(); }} className="bg-white rounded-xl border p-4 flex gap-3 max-w-lg">
        <input required placeholder="Brand Name" value={name} onChange={(e) => setName(e.target.value)} className="px-3 py-2 rounded-lg border text-sm flex-1" />
        <button className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-semibold">Add Brand</button>
      </form>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {(data || []).map((b) => <div key={b.id} className="bg-white rounded-xl border p-4 font-semibold text-sm">{b.name}</div>)}
      </div>
    </div>
  );
}

export function AdminInventoryPage() {
  const { showToast } = useToast();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [lowOnly, setLowOnly] = useState(false);
  const [adjustQty, setAdjustQty] = useState<Record<string, number>>({});

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['admin-inventory', page, search, lowOnly],
    queryFn: async () => {
      const p = new URLSearchParams({ page: String(page), page_size: '25' });
      if (search) p.set('search', search);
      if (lowOnly) p.set('low_stock_only', 'true');
      return (await apiClient.get(`/inventory/?${p.toString()}`)).data.data;
    },
  });

  const adjustMutation = useMutation({
    mutationFn: (payload: { warehouse_id: string; variant_id: string; movement_type: string; quantity: number }) =>
      apiClient.post('/inventory/adjust', { ...payload, reason: 'Admin stock adjustment' }),
    onSuccess: () => { refetch(); showToast('Inventory updated', 'success'); },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Inventory Management</h1>
      <div className="flex flex-wrap gap-4 items-center">
        <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search SKU, product, warehouse..." className="px-3 py-2 rounded-lg border bg-white text-sm w-72" />
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" checked={lowOnly} onChange={(e) => setLowOnly(e.target.checked)} /> Low Stock Alerts Only
        </label>
      </div>
      {isLoading ? <Spinner /> : (
        <div className="bg-white rounded-xl border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase border-b">
                <tr><th className="px-4 py-3">SKU</th><th className="px-4 py-3">Product</th><th className="px-4 py-3">Warehouse</th><th className="px-4 py-3 text-right">Available</th><th className="px-4 py-3 text-right">Reserved</th><th className="px-4 py-3">Quick Adjust</th></tr>
              </thead>
              <tbody className="divide-y">
                {data?.items.map((row: { id: string; warehouse: { id: string; name: string }; variant: { id: string; sku: string; product_name: string }; available_quantity: number; reserved_quantity: number; is_low_stock: boolean; is_out_of_stock: boolean }) => (
                  <tr key={row.id}>
                    <td className="px-4 py-3 font-mono text-xs">{row.variant.sku}</td>
                    <td className="px-4 py-3 font-medium">{row.variant.product_name}</td>
                    <td className="px-4 py-3 text-slate-600">{row.warehouse.name}</td>
                    <td className={`px-4 py-3 text-right font-bold ${row.is_out_of_stock ? 'text-rose-600' : row.is_low_stock ? 'text-amber-600' : 'text-emerald-700'}`}>{row.available_quantity}</td>
                    <td className="px-4 py-3 text-right text-slate-500">{row.reserved_quantity}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={1}
                          value={adjustQty[row.id] ?? 10}
                          onChange={(e) => setAdjustQty({ ...adjustQty, [row.id]: Number(e.target.value) })}
                          className="w-16 px-2 py-1 rounded border text-xs"
                        />
                        <button
                          onClick={() => adjustMutation.mutate({ warehouse_id: row.warehouse.id, variant_id: row.variant.id, movement_type: 'ADDITION', quantity: adjustQty[row.id] ?? 10 })}
                          className="px-2 py-1 rounded bg-emerald-600 text-white text-xs font-semibold"
                        >
                          +Add
                        </button>
                        <button
                          onClick={() => adjustMutation.mutate({ warehouse_id: row.warehouse.id, variant_id: row.variant.id, movement_type: 'DEDUCTION', quantity: adjustQty[row.id] ?? 10 })}
                          className="px-2 py-1 rounded bg-rose-600 text-white text-xs font-semibold"
                        >
                          -Deduct
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="p-4"><Pagination meta={data?.meta} onPageChange={setPage} /></div>
        </div>
      )}
    </div>
  );
}

export function AdminWarehousesPage() {
  const { showToast } = useToast();
  const [form, setForm] = useState({ code: '', name: '', address: '', city: '', state: '', postal_code: '' });
  const { data, refetch } = useQuery({ queryKey: ['admin-warehouses'], queryFn: async () => (await apiClient.get('/warehouses/')).data.data });
  const createWh = useMutation({
    mutationFn: () => apiClient.post('/warehouses/', form),
    onSuccess: () => { setForm({ code: '', name: '', address: '', city: '', state: '', postal_code: '' }); refetch(); showToast('Warehouse created', 'success'); },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Warehouse Management</h1>
      <form onSubmit={(e) => { e.preventDefault(); createWh.mutate(); }} className="bg-white rounded-xl border p-4 grid sm:grid-cols-3 gap-3">
        <input required placeholder="Code (WH-PUN)" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className="px-3 py-2 rounded-lg border text-sm" />
        <input required placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="px-3 py-2 rounded-lg border text-sm" />
        <input required placeholder="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="px-3 py-2 rounded-lg border text-sm" />
        <input required placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="px-3 py-2 rounded-lg border text-sm" />
        <input required placeholder="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="px-3 py-2 rounded-lg border text-sm" />
        <div className="flex gap-2">
          <input required placeholder="Postal Code" value={form.postal_code} onChange={(e) => setForm({ ...form, postal_code: e.target.value })} className="px-3 py-2 rounded-lg border text-sm flex-1" />
          <button className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-semibold">Add</button>
        </div>
      </form>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {(data || []).map((w: { id: string; code: string; name: string; city: string; state: string; address: string }) => (
          <div key={w.id} className="bg-white rounded-xl border p-5 text-sm">
            <span className="text-xs font-mono text-brand-600 font-bold">{w.code}</span>
            <h3 className="font-bold text-slate-900 mt-1">{w.name}</h3>
            <p className="text-xs text-slate-500 mt-1">{w.address}, {w.city}, {w.state}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminStockMovementsPage() {
  const [page, setPage] = useState(1);
  const { data, isLoading } = useQuery({
    queryKey: ['stock-movements', page],
    queryFn: async () => (await apiClient.get(`/inventory/movements?page=${page}`)).data.data,
  });
  if (isLoading) return <Spinner />;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Stock Movement History</h1>
      <div className="bg-white rounded-xl border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-500 uppercase border-b">
              <tr><th className="px-4 py-3">Time</th><th className="px-4 py-3">SKU</th><th className="px-4 py-3">Warehouse</th><th className="px-4 py-3">Type</th><th className="px-4 py-3 text-right">Delta</th><th className="px-4 py-3 text-right">New Avail</th><th className="px-4 py-3">Actor</th></tr>
            </thead>
            <tbody className="divide-y">
              {data?.items.map((m: { id: string; created_at: string; sku: string; warehouse: string; movement_type: string; quantity_delta: number; new_available: number; performed_by: string }) => (
                <tr key={m.id}>
                  <td className="px-4 py-2.5 text-xs text-slate-500">{formatDateTime(m.created_at)}</td>
                  <td className="px-4 py-2.5 font-mono text-xs">{m.sku}</td>
                  <td className="px-4 py-2.5">{m.warehouse}</td>
                  <td className="px-4 py-2.5 font-semibold text-xs">{m.movement_type}</td>
                  <td className={`px-4 py-2.5 text-right font-bold ${m.quantity_delta >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>{m.quantity_delta}</td>
                  <td className="px-4 py-2.5 text-right">{m.new_available}</td>
                  <td className="px-4 py-2.5 text-xs text-slate-500">{m.performed_by}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="p-4"><Pagination meta={data?.meta} onPageChange={setPage} /></div>
      </div>
    </div>
  );
}
