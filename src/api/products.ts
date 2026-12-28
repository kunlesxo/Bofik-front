
import api from './client'
import { requestConfig, toRequestBody } from './formData'

export type ProductStatus = 'ACTIVE' | 'INACTIVE' | 'DISCONTINUED'
export type ProductUnitCode = 'CARTON' | 'BAG' | 'KEG'

// ─── Brand ──────────────────────────────────────────────

export interface Brand {
  id: number
  code: string
  name: string
  description: string
  is_active: boolean
  logo?: string | null
  created_by: number | null
  created_at: string
  updated_at: string
}

export interface BrandPayload {
  code: string
  name: string
  description?: string
  is_active?: boolean
  /** Only set when a new logo is chosen. */
  logo?: File
}

// ─── Product Category ───────────────────────────────────

export interface ProductCategory {
  id: number
  code: string
  name: string
  description: string
  parent: number | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface CategoryPayload {
  code: string
  name: string
  description?: string
  parent?: number | null
  is_active?: boolean
}

// ─── Product Unit ───────────────────────────────────────

export interface ProductUnit {
  id: number
  code: ProductUnitCode
  name: string
  symbol: string
  decimal_places: number
  is_active: boolean
}

// ─── Product ────────────────────────────────────────────

export interface Product {
  id: string
  brand: number | null
  brand_name: string | null
  sku: string
  barcode: string | null
  name: string
  wholesale_price: string | null;
  retail_price: string | null;
  image?: string | null;
  description: string
  category: number | null
  category_name?: string | null
  base_unit: number
  base_unit_name: string
  base_unit_code: ProductUnitCode
  status: ProductStatus
  created_by_email: string | null
  created_at: string
  updated_at: string
}

export interface ProductPayload {
  brand: number
  sku: string
  barcode?: string | null
  name: string
  description?: string
  category?: number | null
  base_unit: number
  status: ProductStatus
  wholesale_price: number;
retail_price: number;
  /** Only set when a new product image is chosen. */
  image?: File
}

// ─── API Response Handling ──────────────────────────────

interface PaginatedResponse<T> {
  results: T[]
}

function extractResults<T>(
  data: T[] | PaginatedResponse<T>,
): T[] {
  return Array.isArray(data) ? data : data.results
}

// ─── Brand API ──────────────────────────────────────────

export async function getBrands(
  active?: boolean,
): Promise<Brand[]> {
  const response = await api.get<
    Brand[] | PaginatedResponse<Brand>
  >('products/brands/', {
    params: active === undefined ? {} : { active: String(active) },
  })

  return extractResults(response.data)
}

export async function getBrand(id: number): Promise<Brand> {
  const response = await api.get<Brand>(
    `products/brands/${id}/`,
  )

  return response.data
}

export async function createBrand(
  payload: BrandPayload,
): Promise<Brand> {
  const body = toRequestBody(payload)
  const response = await api.post<Brand>(
    'products/brands/',
    body,
    requestConfig(body),
  )

  return response.data
}

export async function updateBrand(
  id: number,
  payload: Partial<BrandPayload>,
): Promise<Brand> {
  const body = toRequestBody(payload)
  const response = await api.patch<Brand>(
    `products/brands/${id}/`,
    body,
    requestConfig(body),
  )

  return response.data
}

// ─── Product API ────────────────────────────────────────

export async function getProducts(
  brandId?: number,
): Promise<Product[]> {
  const response = await api.get<
    Product[] | PaginatedResponse<Product>
  >('products/', {
    params: brandId === undefined
      ? {}
      : { brand: brandId },
  })

  return extractResults(response.data)
}

export async function createProduct(
  payload: ProductPayload,
): Promise<Product> {
  const body = toRequestBody(payload)
  const response = await api.post<Product>(
    'products/',
    body,
    requestConfig(body),
  )

  return response.data
}

export async function updateProduct(
  id: string,
  payload: Partial<ProductPayload>,
): Promise<Product> {
  const body = toRequestBody(payload)
  const response = await api.patch<Product>(
    `products/${id}/`,
    body,
    requestConfig(body),
  )

  return response.data
}

// ─── Product Category API ───────────────────────────────

export async function getProductCategories(): Promise<ProductCategory[]> {
  const response = await api.get<
    ProductCategory[] | PaginatedResponse<ProductCategory>
  >('products/categories/')

  return extractResults(response.data)
}

export async function createProductCategory(
  payload: CategoryPayload,
): Promise<ProductCategory> {
  const response = await api.post<ProductCategory>(
    'products/categories/',
    payload,
  )

  return response.data
}

export async function updateProductCategory(
  id: number,
  payload: Partial<CategoryPayload>,
): Promise<ProductCategory> {
  const response = await api.patch<ProductCategory>(
    `products/categories/${id}/`,
    payload,
  )

  return response.data
}

// ─── Product Units API ──────────────────────────────────

export async function getProductUnits(): Promise<ProductUnit[]> {
  const response = await api.get<
    ProductUnit[] | PaginatedResponse<ProductUnit>
  >('products/units/')

  return extractResults(response.data)
}
