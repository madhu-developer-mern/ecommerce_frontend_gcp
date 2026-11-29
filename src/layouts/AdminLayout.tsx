import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3, Bell, Boxes, ClipboardList, CreditCard, FileSpreadsheet, FolderTree,
  LayoutDashboard, LogOut, Menu, Package, RotateCcw, Settings, Shield, ShoppingBag,
  Star, Store, Tag, Truck, Users, Warehouse, Activity, Cpu, UserCog, X,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const role = user?.primary_role || 'CUSTOMER';
  const isSuperAdmin = role === 'SUPER_ADMIN';
  const isAdmin = isSuperAdmin || role === 'ADMIN';

  const sections = [
    {
      title: 'Overview',
      items: [
        { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true, show: true },
        { to: '/admin/analytics', label: 'Analytics', icon: BarChart3, show: isAdmin },
      ],
    },
    {
      title: 'Catalog & Inventory',
      items: [
        { to: '/admin/products', label: 'Products', icon: Package, show: isAdmin },
        { to: '/admin/categories', label: 'Categories', icon: FolderTree, show: isAdmin },
        { to: '/admin/brands', label: 'Brands', icon: Store, show: isAdmin },
        { to: '/admin/inventory', label: 'Inventory', icon: Boxes, show: true },
        { to: '/admin/warehouses', label: 'Warehouses', icon: Warehouse, show: true },
        { to: '/admin/stock-movements', label: 'Stock Movements', icon: Activity, show: true },
      ],
    },
    {
      title: 'Sales & Fulfillment',
      items: [
        { to: '/admin/orders', label: 'Orders', icon: ClipboardList, show: isAdmin },
        { to: '/admin/payments', label: 'Payments', icon: CreditCard, show: isAdmin },
        { to: '/admin/shipments', label: 'Shipments', icon: Truck, show: isAdmin },
        { to: '/admin/returns', label: 'Returns & Refunds', icon: RotateCcw, show: isAdmin },
        { to: '/admin/coupons', label: 'Coupons', icon: Tag, show: isAdmin },
        { to: '/admin/reviews', label: 'Reviews', icon: Star, show: isAdmin },
      ],
    },
    {
      title: 'Customers & Insights',
      items: [
        { to: '/admin/customers', label: 'Customers', icon: Users, show: isAdmin },
        { to: '/admin/notifications', label: 'Notifications', icon: Bell, show: isAdmin },
        { to: '/admin/reports', label: 'Reports', icon: FileSpreadsheet, show: isAdmin },
      ],
    },
    {
      title: 'Governance & System',
      items: [
        { to: '/admin/users', label: 'Users', icon: UserCog, show: isSuperAdmin },
        { to: '/admin/roles', label: 'Roles & Permissions', icon: Shield, show: isSuperAdmin },
        { to: '/admin/audit-logs', label: 'Audit Logs', icon: ClipboardList, show: isSuperAdmin },
        { to: '/admin/jobs', label: 'Background Jobs', icon: Cpu, show: isAdmin },
        { to: '/admin/settings', label: 'App Settings', icon: Settings, show: isSuperAdmin },
        { to: '/admin/profile', label: 'My Admin Profile', icon: UserCog, show: true },
      ],
    },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  return (
    <div className="min-h-screen flex bg-slate-100">
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-slate-900 text-slate-200 flex flex-col transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
          <Link to="/admin" className="flex items-center gap-2.5 text-white font-bold">
            <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <span className="text-sm">Aurelia Admin</span>
          </Link>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {sections.map((section) => {
            const visible = section.items.filter((i) => i.show);
            if (!visible.length) return null;
            return (
              <div key={section.title}>
                <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  {section.title}
                </p>
                <div className="space-y-1">
                  {visible.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.end}
                        onClick={() => setSidebarOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                            isActive
                              ? 'bg-brand-600 text-white'
                              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                          }`
                        }
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{item.label}</span>
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-2">
          <Link
            to="/"
            className="block text-center py-2 rounded-lg border border-slate-700 text-xs font-medium text-slate-300 hover:bg-slate-800"
          >
            View Customer Storefront
          </Link>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-slate-800 hover:bg-rose-600 text-xs font-medium text-slate-200 hover:text-white transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100">
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm font-semibold text-slate-800">Enterprise Operations Portal</span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="px-2.5 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-semibold">
              {user?.primary_role}
            </span>
            <span className="hidden sm:inline text-slate-600 font-medium">{user?.email}</span>
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
