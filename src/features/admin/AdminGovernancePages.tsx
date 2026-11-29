import React, { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Download, Play, RefreshCw } from 'lucide-react';
import { apiClient, extractErrorMessage } from '@/api/client';
import { Pagination, Spinner } from '@/components/ui/Primitives';
import { ENV } from '@/config/env';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { formatDateTime } from '@/utils/format';
import type { StoreSettings, User } from '@/types';

export function AdminReportsPage() {
  const { showToast } = useToast();
  const [reportType, setReportType] = useState('daily_sales');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  const { data: types } = useQuery<{ key: string; title: string }[]>({
    queryKey: ['report-types'],
    queryFn: async () => (await apiClient.get('/reports/types')).data.data,
  });

  const { data: reportData, isLoading } = useQuery({
    queryKey: ['report-data', reportType, dateFrom, dateTo, page],
    queryFn: async () => {
      const p = new URLSearchParams({ report_type: reportType, page: String(page), page_size: '15' });
      if (dateFrom) p.set('date_from', dateFrom);
      if (dateTo) p.set('date_to', dateTo);
      return (await apiClient.get(`/reports/data?${p.toString()}`)).data.data;
    },
  });

  const { data: exportsList, refetch: refetchExports } = useQuery({
    queryKey: ['report-exports'],
    queryFn: async () => (await apiClient.get('/reports/exports')).data.data,
  });

  const exportMutation = useMutation({
    mutationFn: (export_format: 'CSV' | 'XLSX' | 'PDF') =>
      apiClient.post('/reports/export', { report_type: reportType, export_format, date_from: dateFrom || null, date_to: dateTo || null }),
    onSuccess: () => {
      refetchExports();
      showToast('Report exported and saved locally!', 'success');
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Reports & Exports</h1>
      <div className="bg-white rounded-xl border p-4 flex flex-wrap items-end gap-3">
        <div>
          <label className="block text-xs font-semibold mb-1">Report Type</label>
          <select value={reportType} onChange={(e) => { setReportType(e.target.value); setPage(1); }} className="px-3 py-2 rounded-lg border text-sm">
            {(types || []).map((t) => <option key={t.key} value={t.key}>{t.title}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">From Date</label>
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="px-3 py-2 rounded-lg border text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">To Date</label>
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="px-3 py-2 rounded-lg border text-sm" />
        </div>
        <div className="flex gap-2 ml-auto">
          {(['CSV', 'XLSX', 'PDF'] as const).map((fmt) => (
            <button key={fmt} onClick={() => exportMutation.mutate(fmt)} className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold">
              <Download className="w-3.5 h-3.5" /> Export {fmt}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? <Spinner /> : (
        <div className="bg-white rounded-xl border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase border-b">
                <tr>{(reportData?.columns || []).map((c: string) => <th key={c} className="px-4 py-3">{c}</th>)}</tr>
              </thead>
              <tbody className="divide-y">
                {(reportData?.items || []).map((row: Record<string, unknown>, idx: number) => (
                  <tr key={idx}>{(reportData.columns || []).map((c: string) => <td key={c} className="px-4 py-2.5 text-xs">{String(row[c] ?? '')}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="p-4"><Pagination meta={reportData?.meta} onPageChange={setPage} /></div>
        </div>
      )}

      <div className="bg-white rounded-xl border p-6 space-y-3">
        <h2 className="font-bold">Generated Report Files</h2>
        {(exportsList?.items || []).map((rep: { id: string; title: string; export_format: string; created_at: string }) => (
          <div key={rep.id} className="flex justify-between items-center border-b pb-2 text-sm">
            <span>{rep.title} ({rep.export_format}) · {formatDateTime(rep.created_at)}</span>
            <a href={`${ENV.API_BASE_URL}/reports/exports/${rep.id}/download`} target="_blank" rel="noreferrer" className="text-brand-600 font-semibold text-xs hover:underline">
              Download
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminUsersPage() {
  const { showToast } = useToast();
  const [page, setPage] = useState(1);
  const [form, setForm] = useState({ email: '', password: '', first_name: '', last_name: '', primary_role: 'ADMIN' });
  const { data, refetch } = useQuery({ queryKey: ['admin-users', page], queryFn: async () => (await apiClient.get(`/users/?page=${page}`)).data.data });

  const createUser = useMutation({
    mutationFn: () => apiClient.post('/users/', form),
    onSuccess: () => { setForm({ email: '', password: '', first_name: '', last_name: '', primary_role: 'ADMIN' }); refetch(); showToast('User created', 'success'); },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  const toggleActive = useMutation({
    mutationFn: ({ id, is_active }: { id: string; is_active: boolean }) => apiClient.patch(`/users/${id}`, { is_active }),
    onSuccess: () => { refetch(); showToast('User status updated', 'success'); },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">User Management</h1>
      <form onSubmit={(e) => { e.preventDefault(); createUser.mutate(); }} className="bg-white rounded-xl border p-4 grid sm:grid-cols-5 gap-3">
        <input required type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="px-3 py-2 rounded-lg border text-sm" />
        <input required placeholder="First Name" value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} className="px-3 py-2 rounded-lg border text-sm" />
        <input required type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="px-3 py-2 rounded-lg border text-sm" />
        <select value={form.primary_role} onChange={(e) => setForm({ ...form, primary_role: e.target.value })} className="px-3 py-2 rounded-lg border text-sm">
          <option value="ADMIN">ADMIN</option><option value="INVENTORY_MANAGER">INVENTORY_MANAGER</option><option value="SUPER_ADMIN">SUPER_ADMIN</option><option value="CUSTOMER">CUSTOMER</option>
        </select>
        <button className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-semibold">Create User</button>
      </form>
      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-xs text-slate-500 uppercase border-b"><tr><th className="px-4 py-3">User</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Action</th></tr></thead>
          <tbody className="divide-y">
            {(data?.items || []).map((u: User) => (
              <tr key={u.id}>
                <td className="px-4 py-3"><span className="font-semibold">{u.full_name}</span><br /><span className="text-xs text-slate-500">{u.email}</span></td>
                <td className="px-4 py-3 text-xs font-semibold">{u.primary_role}</td>
                <td className="px-4 py-3 text-xs">{u.is_active ? 'Active' : 'Disabled'}</td>
                <td className="px-4 py-3 text-right"><button onClick={() => toggleActive.mutate({ id: u.id, is_active: !u.is_active })} className="text-xs font-semibold text-brand-600">{u.is_active ? 'Deactivate' : 'Activate'}</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="p-4"><Pagination meta={data?.meta} onPageChange={setPage} /></div>
      </div>
    </div>
  );
}

export function AdminRolesPage() {
  const { showToast } = useToast();
  const { data: roles, refetch } = useQuery({ queryKey: ['admin-roles'], queryFn: async () => (await apiClient.get('/users/roles')).data.data });
  const { data: perms } = useQuery({ queryKey: ['admin-perms'], queryFn: async () => (await apiClient.get('/users/permissions')).data.data });

  const updatePerms = useMutation({
    mutationFn: ({ roleId, permission_ids }: { roleId: string; permission_ids: string[] }) =>
      apiClient.put(`/users/roles/${roleId}/permissions`, { permission_ids }),
    onSuccess: () => { refetch(); showToast('Permissions updated', 'success'); },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Roles & Permissions</h1>
      <div className="space-y-4">
        {(roles || []).map((r: { id: string; code: string; name: string; description: string; permissions: { id: string }[] }) => {
          const assigned = new Set(r.permissions.map((p) => p.id));
          return (
            <div key={r.id} className="bg-white rounded-xl border p-6 space-y-3">
              <div><h2 className="font-bold text-slate-900">{r.name} ({r.code})</h2><p className="text-xs text-slate-500">{r.description}</p></div>
              <div className="grid sm:grid-cols-3 gap-2 text-xs">
                {(perms || []).map((p: { id: string; code: string; name: string }) => (
                  <label key={p.id} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={assigned.has(p.id)}
                      onChange={(e) => {
                        const next = new Set(assigned);
                        if (e.target.checked) next.add(p.id);
                        else next.delete(p.id);
                        updatePerms.mutate({ roleId: r.id, permission_ids: Array.from(next) });
                      }}
                    />
                    <span>{p.code}</span>
                  </label>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AdminAuditLogsPage() {
  const [page, setPage] = useState(1);
  const [moduleFilter, setModuleFilter] = useState('');
  const { data, isLoading } = useQuery({
    queryKey: ['audit-logs', page, moduleFilter],
    queryFn: async () => (await apiClient.get(`/audit/?page=${page}&module=${encodeURIComponent(moduleFilter)}`)).data.data,
  });
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-slate-900">Audit Logs</h1>
        <input placeholder="Filter by module (e.g. orders)..." value={moduleFilter} onChange={(e) => { setModuleFilter(e.target.value); setPage(1); }} className="px-3 py-2 rounded-lg border bg-white text-sm" />
      </div>
      {isLoading ? <Spinner /> : (
        <div className="bg-white rounded-xl border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 uppercase border-b"><tr><th className="px-4 py-3">Timestamp</th><th className="px-4 py-3">User</th><th className="px-4 py-3">Action</th><th className="px-4 py-3">Module</th><th className="px-4 py-3">Entity</th><th className="px-4 py-3">Request ID</th></tr></thead>
              <tbody className="divide-y">
                {data?.items.map((a: { id: string; created_at: string; user_email: string; action: string; module: string; entity_type: string; entity_id: string; request_id: string }) => (
                  <tr key={a.id}>
                    <td className="px-4 py-2.5 text-slate-500">{formatDateTime(a.created_at)}</td>
                    <td className="px-4 py-2.5 font-medium">{a.user_email || 'anonymous'}</td>
                    <td className="px-4 py-2.5 font-bold">{a.action}</td>
                    <td className="px-4 py-2.5">{a.module}</td>
                    <td className="px-4 py-2.5 font-mono">{a.entity_type} {a.entity_id.slice(0, 8)}</td>
                    <td className="px-4 py-2.5 font-mono text-slate-400">{a.request_id.slice(0, 12)}</td>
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

export function AdminJobsPage() {
  const { showToast } = useToast();
  const [page, setPage] = useState(1);
  const { data, refetch } = useQuery({ queryKey: ['admin-jobs', page], queryFn: async () => (await apiClient.get(`/jobs/?page=${page}`)).data.data });

  const runPending = useMutation({
    mutationFn: () => apiClient.post('/jobs/run-pending'),
    onSuccess: (res) => { refetch(); showToast(res.data.message, 'success'); },
  });

  const enqueueMaint = useMutation({
    mutationFn: (job_type: string) => apiClient.post('/jobs/', { job_type, payload: {} }),
    onSuccess: () => { refetch(); showToast('Job enqueued', 'success'); },
  });

  const retryJob = useMutation({
    mutationFn: (id: string) => apiClient.post(`/jobs/${id}/retry`),
    onSuccess: () => { refetch(); showToast('Job queued for retry', 'info'); },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Background Jobs (PostgreSQL SKIP LOCKED)</h1>
        <div className="flex gap-2">
          <button onClick={() => enqueueMaint.mutate('EXPIRE_RESERVATIONS')} className="px-3 py-2 rounded-lg border bg-white text-xs font-semibold">Enqueue Reservation Cleanup</button>
          <button onClick={() => runPending.mutate()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-600 text-white text-xs font-semibold">
            <Play className="w-3.5 h-3.5" /> Run Pending Jobs
          </button>
        </div>
      </div>
      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 text-slate-500 uppercase border-b"><tr><th className="px-4 py-3">Type</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Retries</th><th className="px-4 py-3">Created</th><th className="px-4 py-3 text-right">Action</th></tr></thead>
          <tbody className="divide-y">
            {(data?.items || []).map((j: { id: string; job_type: string; status: string; retry_count: number; max_retries: number; created_at: string }) => (
              <tr key={j.id}>
                <td className="px-4 py-2.5 font-bold">{j.job_type}</td>
                <td className="px-4 py-2.5 font-semibold">{j.status}</td>
                <td className="px-4 py-2.5">{j.retry_count}/{j.max_retries}</td>
                <td className="px-4 py-2.5 text-slate-500">{formatDateTime(j.created_at)}</td>
                <td className="px-4 py-2.5 text-right">{j.status === 'FAILED' && <button onClick={() => retryJob.mutate(j.id)} className="text-brand-600 font-semibold"><RefreshCw className="w-3.5 h-3.5 inline mr-1" />Retry</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="p-4"><Pagination meta={data?.meta} onPageChange={setPage} /></div>
      </div>
    </div>
  );
}

export function AdminSettingsPage() {
  const { showToast } = useToast();
  const [form, setForm] = useState<Partial<StoreSettings>>({});
  const { data, refetch } = useQuery<StoreSettings>({ queryKey: ['store-settings'], queryFn: async () => (await apiClient.get('/settings/')).data.data });

  useEffect(() => {
    if (data) setForm(data);
  }, [data]);

  const saveMutation = useMutation({
    mutationFn: () => apiClient.put('/settings/', form),
    onSuccess: () => { refetch(); showToast('Application settings saved!', 'success'); },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });

  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Application Settings</h1>
      <form onSubmit={(e) => { e.preventDefault(); saveMutation.mutate(); }} className="bg-white rounded-2xl border p-6 space-y-4 text-sm">
        <div className="grid sm:grid-cols-2 gap-4">
          <div><label className="block text-xs font-semibold mb-1">Company Name</label><input value={form.company_name || ''} onChange={(e) => setForm({ ...form, company_name: e.target.value })} className="w-full px-3 py-2 rounded-lg border" /></div>
          <div><label className="block text-xs font-semibold mb-1">Currency</label><input value={form.currency || 'INR'} onChange={(e) => setForm({ ...form, currency: e.target.value })} className="w-full px-3 py-2 rounded-lg border" /></div>
          <div><label className="block text-xs font-semibold mb-1">Default Tax (%)</label><input value={form.tax_percentage || ''} onChange={(e) => setForm({ ...form, tax_percentage: e.target.value })} className="w-full px-3 py-2 rounded-lg border" /></div>
          <div><label className="block text-xs font-semibold mb-1">Standard Shipping (₹)</label><input value={form.shipping_charges || ''} onChange={(e) => setForm({ ...form, shipping_charges: e.target.value })} className="w-full px-3 py-2 rounded-lg border" /></div>
          <div><label className="block text-xs font-semibold mb-1">Free Shipping Threshold (₹)</label><input value={form.free_shipping_threshold || ''} onChange={(e) => setForm({ ...form, free_shipping_threshold: e.target.value })} className="w-full px-3 py-2 rounded-lg border" /></div>
          <div><label className="block text-xs font-semibold mb-1">Minimum Order Value (₹)</label><input value={form.minimum_order_value || ''} onChange={(e) => setForm({ ...form, minimum_order_value: e.target.value })} className="w-full px-3 py-2 rounded-lg border" /></div>
          <div><label className="block text-xs font-semibold mb-1">Support Email</label><input value={form.contact_email || ''} onChange={(e) => setForm({ ...form, contact_email: e.target.value })} className="w-full px-3 py-2 rounded-lg border" /></div>
          <div><label className="block text-xs font-semibold mb-1">Invoice Prefix</label><input value={form.invoice_prefix || ''} onChange={(e) => setForm({ ...form, invoice_prefix: e.target.value })} className="w-full px-3 py-2 rounded-lg border" /></div>
        </div>
        <div><label className="block text-xs font-semibold mb-1">Return Policy</label><textarea rows={2} value={form.return_policy || ''} onChange={(e) => setForm({ ...form, return_policy: e.target.value })} className="w-full px-3 py-2 rounded-lg border" /></div>
        <label className="flex items-center gap-2 font-medium"><input type="checkbox" checked={Boolean(form.maintenance_mode)} onChange={(e) => setForm({ ...form, maintenance_mode: e.target.checked })} /> Enable Store Maintenance Mode</label>
        <button className="px-5 py-2.5 rounded-xl bg-brand-600 text-white font-semibold">Save Settings</button>
      </form>
    </div>
  );
}

export function AdminProfilePage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [pw, setPw] = useState({ current_password: '', new_password: '' });
  const changePw = useMutation({
    mutationFn: () => apiClient.post('/auth/change-password', pw),
    onSuccess: () => { setPw({ current_password: '', new_password: '' }); showToast('Password changed!', 'success'); },
    onError: (err) => showToast(extractErrorMessage(err), 'error'),
  });
  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Admin Profile</h1>
      <div className="bg-white rounded-xl border p-6 space-y-2 text-sm">
        <p><span className="font-semibold">Name:</span> {user?.full_name}</p>
        <p><span className="font-semibold">Email:</span> {user?.email}</p>
        <p><span className="font-semibold">Role:</span> {user?.primary_role}</p>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); changePw.mutate(); }} className="bg-white rounded-xl border p-6 space-y-3">
        <h2 className="font-bold">Change Password</h2>
        <input type="password" required placeholder="Current Password" value={pw.current_password} onChange={(e) => setPw({ ...pw, current_password: e.target.value })} className="w-full px-3 py-2 rounded-lg border text-sm" />
        <input type="password" required minLength={8} placeholder="New Password" value={pw.new_password} onChange={(e) => setPw({ ...pw, new_password: e.target.value })} className="w-full px-3 py-2 rounded-lg border text-sm" />
        <button className="px-4 py-2 rounded-lg bg-brand-600 text-white text-sm font-semibold">Update Password</button>
      </form>
    </div>
  );
}
