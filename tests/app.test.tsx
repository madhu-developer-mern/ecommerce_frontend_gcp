import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from '@/contexts/ToastContext';
import { ProductCard } from '@/components/common/ProductCard';
import { EmptyState, Pagination } from '@/components/ui/Primitives';

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: null, loading: false, isStaff: false }),
}));

describe('Frontend Component Tests', () => {
  it('renders ProductCard with INR price and discount badge', () => {
    const qc = new QueryClient();
    render(
      <QueryClientProvider client={qc}>
        <ToastProvider>
          <MemoryRouter>
            <ProductCard
              product={{
                id: 'p1',
                name: 'Aurelia Pro Headset',
                slug: 'aurelia-pro-headset',
                sku: 'SKU-001',
                category: { id: 'c1', name: 'Electronics', slug: 'electronics' },
                brand: { id: 'b1', name: 'Aurelia', slug: 'aurelia' },
                short_description: 'Wireless ANC',
                base_price: '2999.00',
                discount_price: '2499.00',
                effective_price: '2499.00',
                tax_rate: '18.00',
                is_active: true,
                is_featured: true,
                is_trending: false,
                popularity_score: 100,
                average_rating: '4.50',
                review_count: 12,
                primary_image_url: null,
                default_variant_id: 'v1',
                available_stock: 15,
                in_stock: true,
                created_at: new Date().toISOString(),
              }}
            />
          </MemoryRouter>
        </ToastProvider>
      </QueryClientProvider>,
    );
    expect(screen.getByText('Aurelia Pro Headset')).toBeInTheDocument();
    expect(screen.getByText('SALE')).toBeInTheDocument();
    expect(screen.getByText('Add to Cart')).toBeEnabled();
  });

  it('renders EmptyState and Pagination accurately', () => {
    render(
      <MemoryRouter>
        <EmptyState title="Nothing found" description="Try another query" />
        <Pagination meta={{ total: 40, page: 1, page_size: 20, total_pages: 2 }} onPageChange={() => {}} />
      </MemoryRouter>,
    );
    expect(screen.getByText('Nothing found')).toBeInTheDocument();
    expect(screen.getByText(/Page/i)).toBeInTheDocument();
  });
});
