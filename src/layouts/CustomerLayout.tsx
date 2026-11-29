import React, { useState } from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Bell, Heart, Menu, Search, ShieldCheck, ShoppingBag, ShoppingCart, User as UserIcon, X, LogOut,
} from 'lucide-react';
import { apiClient } from '@/api/client';
import { useAuth } from '@/contexts/AuthContext';
import type { CartData, StoreSettings } from '@/types';

export function CustomerLayout() {
  const { user, isStaff, logout } = useAuth();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { data: settingsData } = useQuery<StoreSettings>({
    queryKey: ['store-settings'],
    queryFn: async () => (await apiClient.get('/settings/')).data.data,
    staleTime: 60000,
  });

  const { data: cartData } = useQuery<CartData>({
    queryKey: ['cart'],
    queryFn: async () => (await apiClient.get('/cart/')).data.data,
  });

  const { data: notifData } = useQuery<{ unread_count: number }>({
    queryKey: ['notifications-unread'],
    queryFn: async () => (await apiClient.get('/notifications/?page=1&page_size=5')).data.data,
    enabled: Boolean(user),
    refetchInterval: 15000,
  });

  const { data: suggestions } = useQuery<{ id: string; name: string; slug: string; effective_price: string }[]>({
    queryKey: ['search-suggestions', searchTerm],
    queryFn: async () => (await apiClient.get(`/products/suggestions?q=${encodeURIComponent(searchTerm)}`)).data.data,
    enabled: searchTerm.trim().length >= 2 && showSuggestions,
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSuggestions(false);
    if (searchTerm.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchTerm.trim())}`);
    } else {
      navigate('/products');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
        <div className="bg-slate-900 text-slate-200 text-xs py-1.5 px-4 text-center">
          Free standard shipping on orders over ₹{settingsData?.free_shipping_threshold || '999.00'} · Use code{' '}
          <span className="font-semibold text-white">WELCOME10</span> for 10% off
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <Link to="/" className="flex items-center gap-2 font-bold text-lg text-slate-900 tracking-tight">
              <div className="w-8 h-8 rounded-lg bg-brand-600 text-white flex items-center justify-center">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <span>{settingsData?.company_name || 'Aurelia Commerce'}</span>
            </Link>
          </div>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600">
            <Link to="/products" className="hover:text-brand-600">Shop All</Link>
            <Link to="/categories/electronics" className="hover:text-brand-600">Electronics</Link>
            <Link to="/categories/fashion" className="hover:text-brand-600">Fashion</Link>
            <Link to="/categories/home-kitchen" className="hover:text-brand-600">Home & Kitchen</Link>
          </nav>

          <form onSubmit={handleSearch} className="hidden md:block flex-1 max-w-md relative">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setShowSuggestions(true);
                }}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
                placeholder="Search products, SKUs, brands..."
                className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-300 bg-slate-50 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
            {showSuggestions && suggestions && suggestions.length > 0 && (
              <div className="absolute left-0 right-0 mt-1 bg-white rounded-xl border border-slate-200 shadow-lg overflow-hidden z-50">
                {suggestions.map((item) => (
                  <button
                    type="button"
                    key={item.id}
                    onMouseDown={() => {
                      setShowSuggestions(false);
                      navigate(`/products/${item.slug}`);
                    }}
                    className="w-full text-left px-4 py-2.5 text-sm hover:bg-slate-50 flex items-center justify-between"
                  >
                    <span className="font-medium text-slate-800 truncate">{item.name}</span>
                    <span className="text-xs font-semibold text-brand-600 ml-2">₹{item.effective_price}</span>
                  </button>
                ))}
              </div>
            )}
          </form>

          <div className="flex items-center gap-2 sm:gap-3">
            {isStaff && (
              <Link
                to="/admin"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
              >
                <ShieldCheck className="w-3.5 h-3.5" /> Admin
              </Link>
            )}
            {user && (
              <>
                <Link to="/wishlist" className="p-2 rounded-lg text-slate-600 hover:bg-slate-100" title="Wishlist">
                  <Heart className="w-5 h-5" />
                </Link>
                <Link to="/notifications" className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100" title="Notifications">
                  <Bell className="w-5 h-5" />
                  {(notifData?.unread_count || 0) > 0 && (
                    <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                      {notifData!.unread_count}
                    </span>
                  )}
                </Link>
              </>
            )}
            <Link to="/cart" className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100" title="Cart">
              <ShoppingCart className="w-5 h-5" />
              {(cartData?.item_count || 0) > 0 && (
                <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-brand-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {cartData!.item_count}
                </span>
              )}
            </Link>
            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/profile"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <UserIcon className="w-4 h-4" />
                  <span className="hidden sm:inline max-w-[110px] truncate">{user.first_name || user.email}</span>
                </Link>
                <button
                  onClick={logout}
                  title="Logout"
                  className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-rose-600"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login" className="text-sm font-medium text-slate-700 hover:text-brand-600 px-2 py-1.5">
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="text-sm font-semibold bg-brand-600 text-white px-3.5 py-1.5 rounded-lg hover:bg-brand-700"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
            <form onSubmit={handleSearch}>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search products..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </form>
            <div className="flex flex-col gap-2 text-sm font-medium">
              <Link to="/products" onClick={() => setMobileMenuOpen(false)}>All Products</Link>
              <Link to="/orders" onClick={() => setMobileMenuOpen(false)}>My Orders</Link>
              <Link to="/addresses" onClick={() => setMobileMenuOpen(false)}>Addresses</Link>
              <Link to="/settings" onClick={() => setMobileMenuOpen(false)}>Account Settings</Link>
              {isStaff && <Link to="/admin" onClick={() => setMobileMenuOpen(false)}>Admin Portal</Link>}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-slate-900 text-slate-300 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-4 gap-8 text-sm">
          <div>
            <h3 className="text-white font-bold text-base mb-3">{settingsData?.company_name || 'Aurelia Commerce'}</h3>
            <p className="text-slate-400 leading-relaxed">
              Enterprise-grade eCommerce storefront built on React, TypeScript, Django Ninja, and PostgreSQL.
            </p>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-3">Shop</h4>
            <ul className="space-y-2">
              <li><Link to="/products" className="hover:text-white">All Products</Link></li>
              <li><Link to="/categories/electronics" className="hover:text-white">Electronics</Link></li>
              <li><Link to="/categories/fashion" className="hover:text-white">Fashion</Link></li>
              <li><Link to="/cart" className="hover:text-white">Shopping Cart</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-3">Customer Care</h4>
            <ul className="space-y-2">
              <li><Link to="/orders" className="hover:text-white">Track Orders</Link></li>
              <li><Link to="/returns" className="hover:text-white">Returns & Refunds</Link></li>
              <li><Link to="/faq" className="hover:text-white">FAQ</Link></li>
              <li><Link to="/contact" className="hover:text-white">Contact Us</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-3">Company</h4>
            <ul className="space-y-2">
              <li><Link to="/about" className="hover:text-white">About Us</Link></li>
              <li className="text-slate-400">{settingsData?.contact_email}</li>
              <li className="text-slate-400">{settingsData?.contact_phone}</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} {settingsData?.company_name || 'Aurelia Commerce'}. All prices in {settingsData?.currency || 'INR'}.
        </div>
      </footer>
    </div>
  );
}
