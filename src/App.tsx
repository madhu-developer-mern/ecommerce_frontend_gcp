import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/contexts/AuthContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { CustomerLayout } from '@/layouts/CustomerLayout';
import { AdminLayout } from '@/layouts/AdminLayout';
import { RequireAuth, RequireStaff } from '@/routes/ProtectedRoute';

import { HomePage } from '@/features/products/HomePage';
import { ProductDetailPage, ProductListingPage } from '@/features/products/CatalogPages';
import { ForgotPasswordPage, LoginPage, RegisterPage, ResetPasswordPage } from '@/features/auth/AuthPages';
import { CartPage, WishlistPage } from '@/features/cart/CartAndWishlistPages';
import { CheckoutPage, OrderConfirmationPage, PaymentPage } from '@/features/checkout/CheckoutAndPaymentPages';
import { MyOrdersPage, OrderDetailPage, OrderTrackingPage, ReturnRefundPage } from '@/features/orders/OrderPages';
import {
  AboutPage, AccountSettingsPage, AddressesPage, ContactPage, CustomerProfilePage, FaqPage, NotificationsPage,
} from '@/features/profile/ProfileAndAccountPages';

import { AdminDashboardPage } from '@/features/admin/AdminDashboardPage';
import {
  AdminBrandsPage, AdminCategoriesPage, AdminInventoryPage, AdminProductFormPage,
  AdminProductsPage, AdminStockMovementsPage, AdminWarehousesPage,
} from '@/features/admin/AdminCatalogInventoryPages';
import {
  AdminCouponsPage, AdminCustomersPage, AdminNotificationsPage, AdminOrderDetailPage,
  AdminOrdersPage, AdminPaymentsPage, AdminReturnsRefundsPage, AdminReviewsPage, AdminShipmentsPage,
} from '@/features/admin/AdminSalesEngagementPages';
import {
  AdminAuditLogsPage, AdminJobsPage, AdminProfilePage, AdminReportsPage,
  AdminRolesPage, AdminSettingsPage, AdminUsersPage,
} from '@/features/admin/AdminGovernancePages';

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* Customer Storefront */}
              <Route element={<CustomerLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="/products" element={<ProductListingPage mode="catalog" />} />
                <Route path="/products/:idOrSlug" element={<ProductDetailPage />} />
                <Route path="/categories/:slug" element={<ProductListingPage mode="category" />} />
                <Route path="/search" element={<ProductListingPage mode="search" />} />
                <Route path="/cart" element={<CartPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/faq" element={<FaqPage />} />

                <Route path="/wishlist" element={<RequireAuth><WishlistPage /></RequireAuth>} />
                <Route path="/checkout" element={<RequireAuth><CheckoutPage /></RequireAuth>} />
                <Route path="/payment/:paymentId" element={<RequireAuth><PaymentPage /></RequireAuth>} />
                <Route path="/order-confirmation/:orderId" element={<RequireAuth><OrderConfirmationPage /></RequireAuth>} />
                <Route path="/orders" element={<RequireAuth><MyOrdersPage /></RequireAuth>} />
                <Route path="/orders/:orderId" element={<RequireAuth><OrderDetailPage /></RequireAuth>} />
                <Route path="/orders/:orderId/track" element={<RequireAuth><OrderTrackingPage /></RequireAuth>} />
                <Route path="/returns" element={<RequireAuth><ReturnRefundPage /></RequireAuth>} />
                <Route path="/profile" element={<RequireAuth><CustomerProfilePage /></RequireAuth>} />
                <Route path="/addresses" element={<RequireAuth><AddressesPage /></RequireAuth>} />
                <Route path="/notifications" element={<RequireAuth><NotificationsPage /></RequireAuth>} />
                <Route path="/settings" element={<RequireAuth><AccountSettingsPage /></RequireAuth>} />
              </Route>

              {/* Admin Portal */}
              <Route path="/admin/login" element={<LoginPage isAdminLogin />} />
              <Route path="/admin" element={<RequireStaff><AdminLayout /></RequireStaff>}>
                <Route index element={<AdminDashboardPage />} />
                <Route path="analytics" element={<AdminDashboardPage analyticsMode />} />
                <Route path="products" element={<AdminProductsPage />} />
                <Route path="products/new" element={<AdminProductFormPage />} />
                <Route path="products/:productId/edit" element={<AdminProductFormPage />} />
                <Route path="categories" element={<AdminCategoriesPage />} />
                <Route path="brands" element={<AdminBrandsPage />} />
                <Route path="inventory" element={<AdminInventoryPage />} />
                <Route path="warehouses" element={<AdminWarehousesPage />} />
                <Route path="stock-movements" element={<AdminStockMovementsPage />} />
                <Route path="customers" element={<AdminCustomersPage />} />
                <Route path="orders" element={<AdminOrdersPage />} />
                <Route path="orders/:orderId" element={<AdminOrderDetailPage />} />
                <Route path="payments" element={<AdminPaymentsPage />} />
                <Route path="shipments" element={<AdminShipmentsPage />} />
                <Route path="returns" element={<AdminReturnsRefundsPage focus="returns" />} />
                <Route path="refunds" element={<AdminReturnsRefundsPage focus="refunds" />} />
                <Route path="coupons" element={<AdminCouponsPage />} />
                <Route path="reviews" element={<AdminReviewsPage />} />
                <Route path="notifications" element={<AdminNotificationsPage />} />
                <Route path="reports" element={<AdminReportsPage />} />
                <Route path="users" element={<AdminUsersPage />} />
                <Route path="roles" element={<AdminRolesPage />} />
                <Route path="audit-logs" element={<AdminAuditLogsPage />} />
                <Route path="jobs" element={<AdminJobsPage />} />
                <Route path="settings" element={<AdminSettingsPage />} />
                <Route path="profile" element={<AdminProfilePage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}

export default App;
