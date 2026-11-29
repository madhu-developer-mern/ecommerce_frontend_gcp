export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  phone: string;
  primary_role: 'SUPER_ADMIN' | 'ADMIN' | 'INVENTORY_MANAGER' | 'CUSTOMER' | string;
  roles: string[];
  permissions: string[];
  is_active: boolean;
  is_staff: boolean;
  is_email_verified: boolean;
  created_at: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface PaginatedData<T> {
  items: T[];
  meta: PaginationMeta;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  parent_id: string | null;
  parent_name: string | null;
  description: string;
  image_url: string | null;
  is_active: boolean;
  display_order: number;
  subcategories?: Category[];
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  description: string;
  logo_url: string | null;
  website: string;
  is_active: boolean;
}

export interface ProductVariant {
  id: string;
  sku: string;
  name: string;
  size: string;
  color: string;
  storage_capacity: string;
  weight: string;
  material: string;
  price: string;
  discount_price: string | null;
  effective_price: string;
  is_active: boolean;
  is_default: boolean;
  available_stock: number;
  reserved_stock: number;
  in_stock: boolean;
}

export interface ProductSummary {
  id: string;
  name: string;
  slug: string;
  sku: string;
  category: { id: string; name: string; slug: string };
  brand: { id: string; name: string; slug: string } | null;
  short_description: string;
  base_price: string;
  discount_price: string | null;
  effective_price: string;
  tax_rate: string;
  is_active: boolean;
  is_featured: boolean;
  is_trending: boolean;
  popularity_score: number;
  average_rating: string;
  review_count: number;
  primary_image_url: string | null;
  default_variant_id: string | null;
  available_stock: number;
  in_stock: boolean;
  created_at: string;
}

export interface ProductDetail extends ProductSummary {
  description: string;
  specifications: Record<string, string>;
  tags: string[];
  images: { id: string; url: string; alt_text: string; is_primary: boolean }[];
  variants: ProductVariant[];
  related_products: ProductSummary[];
}

export interface CartItem {
  id: string;
  product_id: string;
  product_name: string;
  product_slug: string;
  variant_id: string;
  variant_name: string;
  sku: string;
  image_url: string | null;
  quantity: number;
  unit_price: string;
  line_subtotal: string;
  tax_rate: string;
  available_stock: number;
  in_stock: boolean;
}

export interface CartData {
  id: string;
  currency: string;
  items: CartItem[];
  item_count: number;
  subtotal: string;
  discount_amount: string;
  tax_amount: string;
  shipping_amount: string;
  total_amount: string;
  free_shipping_threshold: string;
  coupon: { id: string; code: string; name: string } | null;
}

export interface Address {
  id: string;
  label: string;
  address_type: string;
  full_name: string;
  phone: string;
  address_line_1: string;
  address_line_2: string;
  landmark: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  is_default_shipping: boolean;
  is_default_billing: boolean;
}

export interface OrderSummary {
  id: string;
  order_number: string;
  user_email: string;
  customer_name: string;
  status: string;
  delivery_method: string;
  currency: string;
  subtotal_amount: string;
  discount_amount: string;
  tax_amount: string;
  shipping_amount: string;
  total_amount: string;
  coupon_code: string;
  placed_at: string;
  invoice_url: string | null;
  payment: {
    id: string;
    payment_method: string;
    status: string;
    reference_id: string;
    amount: string;
    refunded_amount: string;
  } | null;
  shipment: {
    id: string;
    tracking_number: string;
    shipping_provider: string;
    status: string;
    estimated_delivery_date: string | null;
  } | null;
}

export interface StoreSettings {
  company_name: string;
  company_logo_url: string | null;
  currency: string;
  tax_percentage: string;
  shipping_charges: string;
  express_shipping_charges: string;
  same_day_shipping_charges: string;
  free_shipping_threshold: string;
  minimum_order_value: string;
  return_policy: string;
  cancellation_policy: string;
  maintenance_mode: boolean;
  contact_email: string;
  contact_phone: string;
  contact_address: string;
  invoice_prefix: string;
  invoice_footer: string;
  gstin: string;
}
