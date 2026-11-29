import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck, MapPin, Plus, Trash2, User as UserIcon } from 'lucide-react';
import { apiClient, extractErrorMessage } from '@/api/client';
import { Breadcrumbs, EmptyState, Spinner } from '@/components/ui/Primitives';
import { resolveMediaUrl } from '@/config/env';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { formatDateTime } from '@/utils/format';
import type { Address, StoreSettings } from '@/types';

export function CustomerProfilePage() {
  const { refreshUser } = useAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState({ first_name: '', last_name: '', phone: '', company_name: '', gst_number: '' });
  const [delReason, setDelReason] = useState('');

  const { data: profile, isLoading, refetch } = useQuery({
    queryKey: ['my-profile'],
    queryFn: async () => (await apiClient.get('/customers/me')).data.data,
  });

  useEffect(() => {
    if (profile) {
      setForm({
        first_name: profile.first_name || '',
        last_name: profile.last_name || '',
        phone: profile.phone || '',
        company_name: profile.company_name || '',
        gst_number: profile.gst_number || '',
      });
    }
  }, [profile]);

  const updateMutation = useMutation({
    mutationFn: () => apiClient.patch('/customers/me', form),
    onSuccess: async () => {
      await refetch();
      await refreshUser();
      showToast('Profile updated!', 'success');
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    try {
      await apiClient.post('/customers/me/avatar', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      await refetch();
      showToast('Avatar updated!', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const deletionMutation = useMutation({
    mutationFn: () => apiClient.post('/customers/me/deletion-request', { reason: delReason }),
    onSuccess: () => {
      refetch();
      showToast('Account deletion request recorded.', 'info');
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  if (isLoading) return <Spinner label="Loading profile..." />;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <Breadcrumbs items={[{ label: 'My Profile' }]} />
      <div className="flex flex-wrap gap-3 text-xs font-semibold">
        <Link to="/orders" className="px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50">My Orders</Link>
        <Link to="/addresses" className="px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50">Address Book</Link>
        <Link to="/returns" className="px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50">Returns & Refunds</Link>
        <Link to="/settings" className="px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50">Account Settings</Link>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 space-y-6">
        <div className="flex items-center gap-5">
          <div className="w-20 h-20 rounded-full bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center">
            {profile?.avatar_url ? (
              <img src={resolveMediaUrl(profile.avatar_url)} alt="Avatar" className="w-full h-full object-cover" />
            ) : (
              <UserIcon className="w-8 h-8 text-slate-400" />
            )}
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">{profile?.full_name}</h1>
            <p className="text-sm text-slate-500">{profile?.email} · Status: {profile?.account_status}</p>
            <label className="inline-block mt-2 text-xs font-semibold text-brand-600 cursor-pointer hover:underline">
              Upload Profile Photo
              <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
            </label>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateMutation.mutate();
          }}
          className="grid grid-cols-1 sm:grid-cols-2 gap-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">First Name</label>
            <input value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} className="w-full px-3 py-2 rounded-lg border text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Last Name</label>
            <input value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} className="w-full px-3 py-2 rounded-lg border text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Phone</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 rounded-lg border text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Company Name</label>
            <input value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} className="w-full px-3 py-2 rounded-lg border text-sm" />
          </div>
          <div className="sm:col-span-2">
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold">
              Save Profile Changes
            </button>
          </div>
        </form>
      </div>

      <div className="bg-white rounded-2xl border border-rose-200 p-6 space-y-3">
        <h2 className="font-bold text-rose-800 text-sm">Request Account Deletion</h2>
        <div className="flex gap-3">
          <input
            value={delReason}
            onChange={(e) => setDelReason(e.target.value)}
            placeholder="Reason for deletion request..."
            className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
          <button
            disabled={delReason.trim().length < 3}
            onClick={() => deletionMutation.mutate()}
            className="px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold disabled:opacity-40"
          >
            Submit Request
          </button>
        </div>
      </div>
    </div>
  );
}

export function AddressesPage() {
  const { showToast } = useToast();
  const [form, setForm] = useState({
    label: 'Home', address_type: 'BOTH', full_name: '', phone: '', address_line_1: '', address_line_2: '',
    city: '', state: '', postal_code: '', country: 'India', is_default_shipping: true, is_default_billing: true,
  });

  const { data: addresses, isLoading, refetch } = useQuery<Address[]>({
    queryKey: ['addresses'],
    queryFn: async () => (await apiClient.get('/addresses/')).data.data,
  });

  const createMutation = useMutation({
    mutationFn: () => apiClient.post('/addresses/', form),
    onSuccess: () => {
      refetch();
      setForm({ ...form, full_name: '', phone: '', address_line_1: '', city: '', state: '', postal_code: '' });
      showToast('Address added!', 'success');
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/addresses/${id}`),
    onSuccess: () => {
      refetch();
      showToast('Address deleted', 'info');
    },
  });

  if (isLoading) return <Spinner label="Loading addresses..." />;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <Breadcrumbs items={[{ label: 'Profile', to: '/profile' }, { label: 'Addresses' }]} />
      <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2"><MapPin className="w-6 h-6 text-brand-600" /> Saved Addresses</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(addresses || []).map((a) => (
          <div key={a.id} className="bg-white rounded-xl border border-slate-200 p-5 flex justify-between items-start">
            <div className="text-sm">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900">{a.label}</span>
                {a.is_default_shipping && <span className="px-2 py-0.5 rounded bg-brand-50 text-brand-700 text-[11px] font-semibold">Default Shipping</span>}
                {a.is_default_billing && <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[11px] font-semibold">Default Billing</span>}
              </div>
              <p className="font-medium mt-1">{a.full_name}</p>
              <p className="text-slate-600 text-xs mt-0.5">{a.address_line_1}, {a.city}, {a.state} - {a.postal_code}</p>
              <p className="text-slate-500 text-xs mt-1">{a.phone}</p>
            </div>
            <button onClick={() => deleteMutation.mutate(a.id)} className="text-rose-600 p-1.5 hover:bg-rose-50 rounded-lg">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          createMutation.mutate();
        }}
        className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
      >
        <h2 className="font-bold text-slate-900 flex items-center gap-1.5"><Plus className="w-4 h-4" /> Add New Address</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input required placeholder="Label (Home/Office)" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} className="px-3 py-2 rounded-lg border text-sm" />
          <input required placeholder="Full Name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="px-3 py-2 rounded-lg border text-sm" />
          <input required placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="px-3 py-2 rounded-lg border text-sm" />
        </div>
        <input required placeholder="Address Line 1" value={form.address_line_1} onChange={(e) => setForm({ ...form, address_line_1: e.target.value })} className="w-full px-3 py-2 rounded-lg border text-sm" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input required placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="px-3 py-2 rounded-lg border text-sm" />
          <input required placeholder="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="px-3 py-2 rounded-lg border text-sm" />
          <input required placeholder="Postal Code" value={form.postal_code} onChange={(e) => setForm({ ...form, postal_code: e.target.value })} className="px-3 py-2 rounded-lg border text-sm" />
        </div>
        <button type="submit" className="px-5 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold">
          Save Address
        </button>
      </form>
    </div>
  );
}

export function NotificationsPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['notifications-list'],
    queryFn: async () => (await apiClient.get('/notifications/?page=1&page_size=30')).data.data,
  });

  const markAllMutation = useMutation({
    mutationFn: () => apiClient.post('/notifications/mark-all-read'),
    onSuccess: () => {
      refetch();
      queryClient.invalidateQueries({ queryKey: ['notifications-unread'] });
      showToast('All notifications marked as read', 'success');
    },
  });

  const markOneMutation = useMutation({
    mutationFn: (id: string) => apiClient.post(`/notifications/${id}/read`),
    onSuccess: () => {
      refetch();
      queryClient.invalidateQueries({ queryKey: ['notifications-unread'] });
    },
  });

  if (isLoading) return <Spinner label="Loading notifications..." />;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Breadcrumbs items={[{ label: 'Notifications' }]} />
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2"><Bell className="w-6 h-6 text-brand-600" /> Notifications</h1>
        <button onClick={() => markAllMutation.mutate()} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold">
          <CheckCheck className="w-4 h-4" /> Mark All Read
        </button>
      </div>
      {!data?.items.length ? (
        <EmptyState title="No notifications yet" />
      ) : (
        <div className="space-y-3">
          {data.items.map((n: { id: string; title: string; message: string; is_read: boolean; notification_type: string; created_at: string }) => (
            <div
              key={n.id}
              onClick={() => !n.is_read && markOneMutation.mutate(n.id)}
              className={`rounded-xl border p-4 cursor-pointer transition-colors ${
                n.is_read ? 'bg-white border-slate-200' : 'bg-brand-50/40 border-brand-200'
              }`}
            >
              <div className="flex justify-between items-start">
                <h3 className="font-semibold text-sm text-slate-900">{n.title}</h3>
                <span className="text-[11px] text-slate-400">{formatDateTime(n.created_at)}</span>
              </div>
              <p className="text-xs text-slate-600 mt-1">{n.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AccountSettingsPage() {
  const { showToast } = useToast();
  const [pw, setPw] = useState({ current_password: '', new_password: '' });

  const { data: prefs, refetch } = useQuery({
    queryKey: ['notification-prefs'],
    queryFn: async () => (await apiClient.get('/notifications/preferences')).data.data,
  });

  const { data: loginHistory } = useQuery({
    queryKey: ['login-history'],
    queryFn: async () => (await apiClient.get('/auth/login-history?page_size=10')).data.data,
  });

  const changePw = useMutation({
    mutationFn: () => apiClient.post('/auth/change-password', pw),
    onSuccess: () => {
      setPw({ current_password: '', new_password: '' });
      showToast('Password updated!', 'success');
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const savePrefs = useMutation({
    mutationFn: (next: Record<string, boolean>) => apiClient.put('/notifications/preferences', next),
    onSuccess: () => {
      refetch();
      showToast('Notification preferences updated', 'success');
    },
  });

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <Breadcrumbs items={[{ label: 'Account Settings' }]} />
      <h1 className="text-2xl font-bold text-slate-900">Account & Security Settings</h1>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          changePw.mutate();
        }}
        className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
      >
        <h2 className="font-bold text-slate-900">Change Password</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <input
            type="password"
            required
            placeholder="Current Password"
            value={pw.current_password}
            onChange={(e) => setPw({ ...pw, current_password: e.target.value })}
            className="px-3 py-2 rounded-lg border text-sm"
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder="New Password"
            value={pw.new_password}
            onChange={(e) => setPw({ ...pw, new_password: e.target.value })}
            className="px-3 py-2 rounded-lg border text-sm"
          />
        </div>
        <button type="submit" className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-semibold">
          Update Password
        </button>
      </form>

      {prefs && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
          <h2 className="font-bold text-slate-900">Notification Preferences</h2>
          {[
            ['in_app_orders', 'In-App Order & Delivery Updates'],
            ['in_app_promotions', 'In-App Promotional Offers'],
            ['email_orders', 'Email Order Receipts'],
            ['email_promotions', 'Email Marketing & Deals'],
          ].map(([key, label]) => (
            <label key={key} className="flex items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={Boolean(prefs[key])}
                onChange={(e) => savePrefs.mutate({ ...prefs, [key]: e.target.checked })}
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <h2 className="font-bold text-slate-900 mb-3">Recent Login Activity</h2>
        <div className="divide-y divide-slate-100 text-xs">
          {(loginHistory?.items || []).map((lh: { id: string; success: boolean; ip_address: string; failure_reason: string; created_at: string }) => (
            <div key={lh.id} className="py-2 flex justify-between">
              <span className={lh.success ? 'text-emerald-700 font-semibold' : 'text-rose-700 font-semibold'}>
                {lh.success ? 'Success' : `Failed (${lh.failure_reason})`} · IP: {lh.ip_address || 'local'}
              </span>
              <span className="text-slate-400">{formatDateTime(lh.created_at)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { data } = useQuery<StoreSettings>({
    queryKey: ['store-settings'],
    queryFn: async () => (await apiClient.get('/settings/')).data.data,
  });
  return (
    <div className="max-w-3xl mx-auto px-4 py-12 space-y-4">
      <h1 className="text-3xl font-bold text-slate-900">Contact Us</h1>
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3 text-sm text-slate-700">
        <p><span className="font-semibold">Company:</span> {data?.company_name}</p>
        <p><span className="font-semibold">Support Email:</span> {data?.contact_email}</p>
        <p><span className="font-semibold">Phone:</span> {data?.contact_phone}</p>
        <p><span className="font-semibold">Office Address:</span> {data?.contact_address}</p>
        <p><span className="font-semibold">GSTIN:</span> {data?.gstin}</p>
      </div>
    </div>
  );
}

export function AboutPage() {
  const { data } = useQuery<StoreSettings>({
    queryKey: ['store-settings'],
    queryFn: async () => (await apiClient.get('/settings/')).data.data,
  });
  return (
    <div className="max-w-3xl mx-auto px-4 py-12 space-y-4">
      <h1 className="text-3xl font-bold text-slate-900">About {data?.company_name || 'Aurelia Commerce'}</h1>
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 text-sm text-slate-700 leading-relaxed">
        <p>Aurelia Commerce is a full-stack enterprise eCommerce platform engineered with modular Clean Architecture, transactional PostgreSQL inventory management, and cloud-ready service abstractions.</p>
        <p><span className="font-semibold">Return Policy:</span> {data?.return_policy}</p>
        <p><span className="font-semibold">Cancellation Policy:</span> {data?.cancellation_policy}</p>
      </div>
    </div>
  );
}

export function FaqPage() {
  const { data } = useQuery<StoreSettings>({
    queryKey: ['store-settings'],
    queryFn: async () => (await apiClient.get('/settings/')).data.data,
  });
  const faqs = [
    { q: 'How does shipping pricing work?', a: `Standard shipping is ₹${data?.shipping_charges || '99.00'} and FREE on orders above ₹${data?.free_shipping_threshold || '999.00'}.` },
    { q: 'What is the return policy?', a: data?.return_policy || 'Returns accepted within 14 days of delivery.' },
    { q: 'Can I cancel my order?', a: data?.cancellation_policy || 'Orders may be cancelled before shipment dispatch.' },
    { q: 'Are invoices provided?', a: 'Yes, GST tax invoices are automatically generated in PDF format for every order.' },
  ];
  return (
    <div className="max-w-3xl mx-auto px-4 py-12 space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">Frequently Asked Questions</h1>
      <div className="space-y-4">
        {faqs.map((f) => (
          <div key={f.q} className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="font-semibold text-slate-900">{f.q}</h3>
            <p className="text-sm text-slate-600 mt-1">{f.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
