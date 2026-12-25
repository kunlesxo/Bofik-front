import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  Building2,
  Check,
  ChevronRight,
  CircleAlert,
  Edit3,
  Package,
  Plus,
  RefreshCw,
  Search,
  Tag,
  X,
} from 'lucide-react'

import {
  createBrand,
  createProduct,
  getBrands,
  getProducts,
  getProductUnits,
  updateBrand,
  updateProduct,
  type Brand,
  type BrandPayload,
  type Product,
  type ProductPayload,
  type ProductStatus,
  type ProductUnit,
} from '../api/products'
import ImageUpload from '../components/ImageUpload'

const emptyBrandForm: BrandPayload = {
  code: '',
  name: '',
  description: '',
  is_active: true,
}

const emptyProductForm = {
  sku: '',
  barcode: '',
  name: '',
  description: '',
  wholesale_price: '',
  retail_price: '',
  base_unit: '',
  status: 'ACTIVE' as ProductStatus,
}

function errorMessage(error: unknown): string {
  const candidate = error as {
    response?: { data?: Record<string, unknown> }
    message?: string
  }

  const data = candidate.response?.data

  if (data) {
    const firstValue = Object.values(data)[0]
    if (Array.isArray(firstValue)) return String(firstValue[0])
    if (typeof firstValue === 'string') return firstValue
    if (typeof data.detail === 'string') return data.detail
  }

  return candidate.message || 'Something went wrong. Please try again.'
}

function StatusBadge({ status }: { status: ProductStatus }) {
  const styles: Record<ProductStatus, string> = {
    ACTIVE: 'bg-emerald-50 text-emerald-700',
    INACTIVE: 'bg-slate-100 text-slate-600',
    DISCONTINUED: 'bg-amber-50 text-amber-700',
  }

  return (
    <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${styles[status]}`}>
      {status}
    </span>
  )
}

function BrandStatusBadge({ active }: { active: boolean }) {
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
        active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
      }`}
    >
      {active ? 'ACTIVE' : 'INACTIVE'}
    </span>
  )
}

export default function ProductCataloguePage() {
  const [brands, setBrands] = useState<Brand[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [units, setUnits] = useState<ProductUnit[]>([])
  const [selectedBrandId, setSelectedBrandId] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [productsLoading, setProductsLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [brandSearch, setBrandSearch] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [brandModal, setBrandModal] = useState(false)
  const [productModal, setProductModal] = useState(false)
  const [editingBrand, setEditingBrand] = useState<Brand | null>(null)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [brandForm, setBrandForm] = useState<BrandPayload>(emptyBrandForm)
  const [productForm, setProductForm] = useState(emptyProductForm)
  const [brandLogo, setBrandLogo] = useState<File | null>(null)
  const [productImage, setProductImage] = useState<File | null>(null)

  const selectedBrand =
    brands.find((brand) => brand.id === selectedBrandId) || null

  async function loadInitialData() {
    try {
      setLoading(true)
      setError('')

      const [brandData, unitData] = await Promise.all([
        getBrands(),
        getProductUnits(),
      ])

      setBrands(brandData)
      setUnits(unitData)

      setSelectedBrandId((current) => {
        if (current && brandData.some((brand) => brand.id === current)) {
          return current
        }

        return (
          brandData.find((brand) => brand.is_active)?.id ??
          brandData[0]?.id ??
          null
        )
      })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  async function loadBrandProducts(brandId: number) {
    try {
      setProductsLoading(true)
      setError('')
      setProducts(await getProducts(brandId))
    } catch (err) {
      setProducts([])
      setError(errorMessage(err))
    } finally {
      setProductsLoading(false)
    }
  }

  useEffect(() => {
    void loadInitialData()
  }, [])

  useEffect(() => {
    if (selectedBrandId === null) {
      setProducts([])
      return
    }

    void loadBrandProducts(selectedBrandId)
  }, [selectedBrandId])

  const filteredBrands = useMemo(() => {
    const term = brandSearch.trim().toLowerCase()

    return brands.filter(
      (brand) =>
        !term ||
        brand.name.toLowerCase().includes(term) ||
        brand.code.toLowerCase().includes(term),
    )
  }, [brands, brandSearch])

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase()

    return products.filter((product) => {
      const matchesSearch =
        !term ||
        product.name.toLowerCase().includes(term) ||
        product.sku.toLowerCase().includes(term) ||
        (product.barcode || '').toLowerCase().includes(term)

      const matchesStatus =
        statusFilter === 'ALL' || product.status === statusFilter

      return matchesSearch && matchesStatus
    })
  }, [products, search, statusFilter])

  const activeBrands = brands.filter((brand) => brand.is_active).length

  const activeProducts = products.filter(
    (product) => product.status === 'ACTIVE',
  ).length

  const inactiveProducts = products.filter(
    (product) => product.status === 'INACTIVE',
  ).length

  function selectBrand(brand: Brand) {
    setSelectedBrandId(brand.id)
    setSearch('')
    setStatusFilter('ALL')
    setError('')
    setSuccess('')
  }

  function openNewBrand() {
    setEditingBrand(null)
    setBrandForm(emptyBrandForm)
    setBrandLogo(null)
    setError('')
    setBrandModal(true)
  }

  function openEditBrand(brand: Brand) {
    setEditingBrand(brand)
    setBrandLogo(null)

    setBrandForm({
      code: brand.code,
      name: brand.name,
      description: brand.description || '',
      is_active: brand.is_active,
    })

    setError('')
    setBrandModal(true)
  }

  function openNewProduct() {
    if (!selectedBrand?.is_active) return

    setEditingProduct(null)
    setProductForm(emptyProductForm)
    setProductImage(null)
    setError('')
    setProductModal(true)
  }

  function openEditProduct(product: Product) {
    setEditingProduct(product)
    setProductImage(null)

    setProductForm({
      sku: product.sku,
      barcode: product.barcode || '',
      name: product.name,
      description: product.description || '',
      wholesale_price:
        product.wholesale_price == null ? '' : String(product.wholesale_price),
      retail_price:
        product.retail_price == null ? '' : String(product.retail_price),
      base_unit: String(product.base_unit),
      status: product.status,
    })

    setError('')
    setProductModal(true)
  }

  async function handleBrandSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    setSaving(true)
    setError('')
    setSuccess('')

    const payload: BrandPayload = {
      code: brandForm.code.trim().toUpperCase(),
      name: brandForm.name.trim(),
      description: brandForm.description?.trim() || '',
      is_active: brandForm.is_active,
    }

    if (brandLogo) payload.logo = brandLogo

    try {
      const savedBrand = editingBrand
        ? await updateBrand(editingBrand.id, payload)
        : await createBrand(payload)

      setSuccess(
        editingBrand
          ? 'Brand details updated successfully.'
          : 'Brand created successfully.',
      )

      setBrandModal(false)
      setBrands(await getBrands())
      setSelectedBrandId(savedBrand.id)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  async function handleProductSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!selectedBrand) {
      setError('Select a brand before creating a product.')
      return
    }

    if (!productForm.base_unit) {
      setError('Select a base unit.')
      return
    }

    const wholesalePrice = Number(productForm.wholesale_price)
    const retailPrice = Number(productForm.retail_price)

    if (
      productForm.wholesale_price.trim() === '' ||
      productForm.retail_price.trim() === '' ||
      !Number.isFinite(wholesalePrice) ||
      !Number.isFinite(retailPrice) ||
      wholesalePrice < 0 ||
      retailPrice < 0
    ) {
      setError('Enter valid, non-negative wholesale and retail prices.')
      return
    }

    setSaving(true)
    setError('')
    setSuccess('')

    const payload: ProductPayload = {
      brand: selectedBrand.id,
      sku: productForm.sku.trim(),
      barcode: productForm.barcode.trim() || null,
      name: productForm.name.trim(),
      description: productForm.description.trim(),
      wholesale_price: Number(productForm.wholesale_price),
      retail_price: Number(productForm.retail_price),
      base_unit: Number(productForm.base_unit),
      status: productForm.status,
    }

    if (productImage) payload.image = productImage

    try {
      if (editingProduct) {
        await updateProduct(editingProduct.id, payload)
        setSuccess('Product details updated successfully.')
      } else {
        await createProduct(payload)
        setSuccess(`Product added under ${selectedBrand.name}.`)
      }

      setProductModal(false)
      await loadBrandProducts(selectedBrand.id)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  async function refreshCatalogue() {
    await loadInitialData()

    if (selectedBrandId !== null) {
      await loadBrandProducts(selectedBrandId)
    }
  }


  return (
    <div className="space-y-7">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.15em] text-teal-700">
            <Package size={14} />
            Inventory Department
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Product Catalogue
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage the central product catalogue by brand and the products
            registered under each brand.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={openNewBrand}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Plus size={15} />
            Create brand
          </button>

          <button
            type="button"
            onClick={openNewProduct}
            disabled={!selectedBrand?.is_active}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--surface-primary)] px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[var(--surface-primary-hover)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus size={15} />
            Add product
          </button>
        </div>
      </div>

      {/* Notifications */}
      {error && !brandModal && !productModal && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <CircleAlert size={18} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          <Check size={17} />
          {success}

          <button
            type="button"
            onClick={() => setSuccess('')}
            className="ml-auto"
            aria-label="Dismiss success message"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Registered brands
            </span>
            <Building2 size={18} className="text-teal-700" />
          </div>

          <p className="mt-3 text-2xl font-bold text-slate-900">
            {brands.length}
          </p>

          <p className="mt-1 text-[11px] text-slate-400">
            Central brand registry
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Active brands
            </span>
            <Check size={18} className="text-emerald-600" />
          </div>

          <p className="mt-3 text-2xl font-bold text-slate-900">
            {activeBrands}
          </p>

          <p className="mt-1 text-[11px] text-slate-400">
            Available for product registration
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Products in selected brand
            </span>
            <Package size={18} className="text-violet-600" />
          </div>

          <p className="mt-3 text-2xl font-bold text-slate-900">
            {products.length}
          </p>

          <p className="mt-1 text-[11px] text-slate-400">
            {selectedBrand?.name || 'No brand selected'}
          </p>
        </div>
      </div>

      {/* Main catalogue layout */}
      <div className="grid items-start gap-5 xl:grid-cols-[320px_minmax(0,1fr)]">
        {/* Brand directory */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Brand directory
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Select a brand to view its products.
                </p>
              </div>

              <button
                type="button"
                onClick={openNewBrand}
                className="rounded-lg bg-teal-50 p-2 text-teal-700 hover:bg-teal-100"
                title="Create brand"
              >
                <Plus size={16} />
              </button>
            </div>

            <div className="relative mt-4">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                value={brandSearch}
                onChange={(event) => setBrandSearch(event.target.value)}
                placeholder="Search brands..."
                className="form-input pl-9"
              />
            </div>
          </div>

          {loading ? (
            <div className="flex min-h-48 items-center justify-center">
              <RefreshCw
                size={20}
                className="animate-spin text-teal-700"
              />
            </div>
          ) : filteredBrands.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <Building2 size={28} className="mx-auto text-slate-300" />

              <p className="mt-3 text-sm font-semibold text-slate-700">
                No brands found
              </p>

              <p className="mt-1 text-xs text-slate-400">
                Create a brand to begin registering products.
              </p>

              <button
                type="button"
                onClick={openNewBrand}
                className="mt-4 text-xs font-semibold text-teal-700"
              >
                Create your first brand
              </button>
            </div>
          ) : (
            <div className="max-h-[620px] divide-y divide-slate-100 overflow-y-auto">
              {filteredBrands.map((brand) => {
                const selected = selectedBrandId === brand.id

                return (
                  <div
                    key={brand.id}
                    className={`flex items-center gap-2 px-4 py-3 transition ${
                      selected
                        ? 'bg-teal-50/70'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => selectBrand(brand)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                          selected
                            ? 'bg-teal-700 text-white'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        <Tag size={17} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-slate-800">
                          {brand.name}
                        </p>

                        <p className="mt-1 text-[10px] text-slate-400">
                          {brand.code}
                        </p>

                        <div className="mt-1.5">
                          <BrandStatusBadge active={brand.is_active} />
                        </div>
                      </div>

                      {selected && (
                        <ChevronRight
                          size={16}
                          className="shrink-0 text-teal-700"
                        />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditBrand(brand)}
                      className="rounded-md p-2 text-slate-400 hover:bg-white hover:text-teal-700"
                      title={`Edit ${brand.name}`}
                    >
                      <Edit3 size={14} />
                    </button>
                  </div>
                )
              })}
            </div>
          )}

          <div className="border-t border-slate-100 px-5 py-3">
            <p className="text-[10px] text-slate-400">
              {brands.length} registered brand
              {brands.length === 1 ? '' : 's'}
            </p>
          </div>
        </section>

        {/* Products under selected brand */}
        <section className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 p-5">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
                  Selected brand
                </p>

                <h2 className="mt-1 truncate text-lg font-bold text-slate-900">
                  {selectedBrand?.name || 'Select a brand'}
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  {selectedBrand
                    ? `Products registered under ${selectedBrand.name}.`
                    : 'Choose a brand from the directory to view its products.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {selectedBrand && (
                  <>
                    <BrandStatusBadge active={selectedBrand.is_active} />

                    <button
                      type="button"
                      onClick={() => openEditBrand(selectedBrand)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      <Edit3 size={13} />
                      Edit brand
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => void refreshCatalogue()}
                  className="inline-flex items-center justify-center rounded-lg border border-slate-200 px-3 py-2 text-slate-600 hover:bg-slate-50"
                  title="Refresh catalogue"
                >
                  <RefreshCw size={14} />
                </button>
              </div>
            </div>
          </div>

          {selectedBrand ? (
            <>
              {/* Product summary */}
              <div className="grid grid-cols-3 border-b border-slate-100">
                <div className="p-4">
                  <p className="text-[10px] text-slate-400">
                    Total products
                  </p>
                  <p className="mt-1 text-lg font-bold text-slate-900">
                    {products.length}
                  </p>
                </div>

                <div className="border-x border-slate-100 p-4">
                  <p className="text-[10px] text-slate-400">Active</p>
                  <p className="mt-1 text-lg font-bold text-emerald-700">
                    {activeProducts}
                  </p>
                </div>

                <div className="p-4">
                  <p className="text-[10px] text-slate-400">Inactive</p>
                  <p className="mt-1 text-lg font-bold text-slate-700">
                    {inactiveProducts}
                  </p>
                </div>
              </div>

              {/* Product search and filters */}
              <div className="flex flex-col gap-3 border-b border-slate-100 p-5 lg:flex-row">
                <div className="relative min-w-0 flex-1">
                  <Search
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search name, SKU or barcode"
                    className="form-input pl-9"
                  />
                </div>

                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  className="form-input lg:w-40"
                >
                  <option value="ALL">All statuses</option>
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                  <option value="DISCONTINUED">Discontinued</option>
                </select>

                <button
                  type="button"
                  onClick={openNewProduct}
                  disabled={!selectedBrand.is_active}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[var(--surface-primary)] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[var(--surface-primary-hover)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plus size={14} />
                  Add product
                </button>
              </div>

              {/* Product table */}
              {productsLoading ? (
                <div className="flex min-h-64 items-center justify-center">
                  <div className="text-center">
                    <RefreshCw
                      size={22}
                      className="mx-auto animate-spin text-teal-700"
                    />
                    <p className="mt-3 text-xs text-slate-500">
                      Loading {selectedBrand.name} products...
                    </p>
                  </div>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[900px] text-left">
                    <thead className="bg-slate-50">
                      <tr className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        <th className="px-5 py-3">Product</th>
                        <th className="px-5 py-3">SKU / Barcode</th>
                        <th className="px-5 py-3">Base unit</th>
                        <th className="px-5 py-3">Wholesale price</th>
                        <th className="px-5 py-3">Retail price</th>
                        <th className="px-5 py-3">Status</th>
                        <th className="px-5 py-3 text-right">Action</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {filteredProducts.map((product) => (
                        <tr
                          key={product.id}
                          className="transition hover:bg-slate-50/70"
                        >
                          <td className="px-5 py-4">
                            <p className="text-xs font-semibold text-slate-800">
                              {product.name}
                            </p>

                            <p className="mt-1 max-w-xs truncate text-[10px] text-slate-400">
                              {product.description || 'No description provided'}
                            </p>
                          </td>

                          <td className="px-5 py-4">
                            <p className="font-mono text-[11px] font-semibold text-slate-700">
                              {product.sku}
                            </p>

                            <p className="mt-1 text-[10px] text-slate-400">
                              {product.barcode || 'No barcode'}
                            </p>
                          </td>

                          <td className="px-5 py-4">
                            <span className="rounded-md bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-700">
                              {product.base_unit_name}
                            </span>
                          </td>

                          <td className="px-5 py-4 text-xs font-semibold text-slate-700">
                            {product.wholesale_price == null
                              ? '—'
                              : `₦${Number(product.wholesale_price).toLocaleString('en-NG', {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })}`}
                          </td>

                          <td className="px-5 py-4 text-xs font-semibold text-slate-700">
                            {product.retail_price == null
                              ? '—'
                              : `₦${Number(product.retail_price).toLocaleString('en-NG', {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })}`}
                          </td>

                          <td className="px-5 py-4">
                            <StatusBadge status={product.status} />
                          </td>

                          <td className="px-5 py-4 text-right">
                            <button
                              type="button"
                              onClick={() => openEditProduct(product)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-semibold text-slate-600 hover:border-teal-200 hover:text-teal-700"
                            >
                              <Edit3 size={13} />
                              Edit
                            </button>
                          </td>
                        </tr>
                      ))}

                      {filteredProducts.length === 0 && (
                        <tr>
                          <td colSpan={7} className="px-5 py-16 text-center">
                            <Package
                              size={28}
                              className="mx-auto text-slate-300"
                            />

                            <p className="mt-3 text-sm font-semibold text-slate-700">
                              No products found
                            </p>

                            <p className="mt-1 text-xs text-slate-400">
                              {products.length === 0
                                ? 'This brand does not have any registered products yet.'
                                : 'Try another search or status filter.'}
                            </p>

                            {products.length === 0 &&
                              selectedBrand.is_active && (
                                <button
                                  type="button"
                                  onClick={openNewProduct}
                                  className="mt-4 text-xs font-semibold text-teal-700"
                                >
                                  Add the first product
                                </button>
                              )}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3">
                <p className="text-[11px] text-slate-500">
                  Showing {filteredProducts.length} of {products.length} products
                </p>

                <p className="text-[10px] text-slate-400">
                  {selectedBrand.code}
                </p>
              </div>
            </>
          ) : (
            <div className="px-5 py-20 text-center">
              <Building2 size={34} className="mx-auto text-slate-300" />

              <h3 className="mt-4 text-sm font-bold text-slate-800">
                No brand selected
              </h3>

              <p className="mt-1 text-xs text-slate-400">
                Create a brand or select one from the brand directory.
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Create/Edit Brand Modal */}
      {brandModal && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-lg rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {editingBrand ? 'Edit brand' : 'Register new brand'}
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Maintain an approved brand in the central product catalogue.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setBrandModal(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleBrandSubmit} className="space-y-4 p-6">
              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                  {error}
                </div>
              )}

              <label className="block text-xs font-semibold text-slate-700">
                Brand name *
                <input
                  required
                  value={brandForm.name}
                  onChange={(event) =>
                    setBrandForm({
                      ...brandForm,
                      name: event.target.value,
                    })
                  }
                  className="form-input mt-2"
                  placeholder="e.g. Golden Penny"
                />
              </label>

              <label className="block text-xs font-semibold text-slate-700">
                Brand code *
                <input
                  required
                  value={brandForm.code}
                  onChange={(event) =>
                    setBrandForm({
                      ...brandForm,
                      code: event.target.value.toUpperCase(),
                    })
                  }
                  className="form-input mt-2"
                  placeholder="e.g. GOLDEN-PENNY"
                />

                <span className="mt-1 block text-[10px] font-normal text-slate-400">
                  Use a unique code for each brand.
                </span>
              </label>

              <label className="block text-xs font-semibold text-slate-700">
                Description
                <textarea
                  rows={3}
                  value={brandForm.description || ''}
                  onChange={(event) =>
                    setBrandForm({
                      ...brandForm,
                      description: event.target.value,
                    })
                  }
                  className="form-input mt-2"
                  placeholder="Enter a short description of the brand..."
                />
              </label>

              <ImageUpload
                label="Brand logo"
                currentUrl={editingBrand?.logo}
                onChange={setBrandLogo}
                helper="Square PNG, JPG or WebP, under 5 MB."
              />

              {editingBrand && (
                <label className="flex items-center gap-3 rounded-lg border border-slate-100 p-3 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={Boolean(brandForm.is_active)}
                    onChange={(event) =>
                      setBrandForm({
                        ...brandForm,
                        is_active: event.target.checked,
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                  />
                  Brand is active
                </label>
              )}

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setBrandModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>

                <button
                  disabled={saving}
                  type="submit"
                  className="rounded-lg bg-[var(--surface-primary)] px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-60"
                >
                  {saving
                    ? 'Saving...'
                    : editingBrand
                      ? 'Save changes'
                      : 'Create brand'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create/Edit Product Modal */}
      {productModal && selectedBrand && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {editingProduct ? 'Edit product' : 'Register new product'}
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Register a product under {selectedBrand.name}.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setProductModal(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleProductSubmit} className="space-y-4 p-6">
              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                  {error}
                </div>
              )}

              <div className="rounded-lg border border-teal-100 bg-teal-50/60 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
                  Product brand
                </p>

                <p className="mt-1 text-sm font-bold text-slate-800">
                  {selectedBrand.name}
                </p>

                <p className="mt-0.5 text-[10px] text-slate-500">
                  {selectedBrand.code}
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-xs font-semibold text-slate-700">
                  Product name *
                  <input
                    required
                    value={productForm.name}
                    onChange={(event) =>
                      setProductForm({
                        ...productForm,
                        name: event.target.value,
                      })
                    }
                    className="form-input mt-2"
                    placeholder="e.g. Semovita"
                  />
                </label>

                <label className="text-xs font-semibold text-slate-700">
                  SKU *
                  <input
                    required
                    value={productForm.sku}
                    onChange={(event) =>
                      setProductForm({
                        ...productForm,
                        sku: event.target.value,
                      })
                    }
                    className="form-input mt-2"
                    placeholder="e.g. SEM-001"
                  />
                </label>

                <label className="text-xs font-semibold text-slate-700">
                  Barcode
                  <input
                    value={productForm.barcode}
                    onChange={(event) =>
                      setProductForm({
                        ...productForm,
                        barcode: event.target.value,
                      })
                    }
                    className="form-input mt-2"
                    placeholder="Optional barcode"
                  />
                </label>

                {/* Product Unit Selection */}
                <label className="text-xs font-semibold text-slate-700">
                  Base unit *

                  <select
                    required
                    value={productForm.base_unit}
                    onChange={(event) =>
                      setProductForm({
                        ...productForm,
                        base_unit: event.target.value,
                      })
                    }
                    className="form-input mt-2"
                  >
                    <option value="">Select unit</option>

                    {units
                      .filter((unit) => unit.is_active)
                      .map((unit) => (
                        <option key={unit.id} value={String(unit.id)}>
                          {unit.name}
                        </option>
                      ))}
                  </select>

                  {units.filter((unit) => unit.is_active).length === 0 && (
                    <span className="mt-2 block text-[11px] font-normal text-amber-700">
                      No active product units are available. Check that product
                      units have been created and activated in the backend, then
                      refresh this page.
                    </span>
                  )}

                  <span className="mt-1 block text-[10px] font-normal text-slate-400">
                    Select the approved base measurement unit for this product.
                  </span>
                </label>        
                                <label className="text-xs font-semibold text-slate-700">
                  Wholesale Price (₦) *
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={productForm.wholesale_price}
                    onChange={(event) =>
                      setProductForm({
                        ...productForm,
                        wholesale_price: event.target.value,
                      })
                    }
                    className="form-input mt-2"
                    placeholder="Enter wholesale price"
                  />
                </label>

                <label className="text-xs font-semibold text-slate-700">
                  Retail Price (₦) *
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={productForm.retail_price}
                    onChange={(event) =>
                      setProductForm({
                        ...productForm,
                        retail_price: event.target.value,
                      })
                    }
                    className="form-input mt-2"
                    placeholder="Enter retail price"
                  />
                </label>

                <label className="text-xs font-semibold text-slate-700 sm:col-span-2">
                  Status

                  <select
                    value={productForm.status}
                    onChange={(event) =>
                      setProductForm({
                        ...productForm,
                        status: event.target.value as ProductStatus,
                      })
                    }
                    className="form-input mt-2"
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="INACTIVE">Inactive</option>
                    <option value="DISCONTINUED">Discontinued</option>
                  </select>
                </label>
              </div>

              <label className="block text-xs font-semibold text-slate-700">
                Product description

                <textarea
                  value={productForm.description}
                  onChange={(event) =>
                    setProductForm({
                      ...productForm,
                      description: event.target.value,
                    })
                  }
                  rows={3}
                  className="form-input mt-2"
                  placeholder="Enter product details..."
                />
              </label>

              <ImageUpload
                label="Product image"
                currentUrl={editingProduct?.image}
                onChange={setProductImage}
                helper="Shown on the product card. PNG, JPG or WebP, under 5 MB."
              />

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setProductModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>

                <button
                  disabled={saving}
                  type="submit"
                  className="rounded-lg bg-[var(--surface-primary)] px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-60"
                >
                  {saving
                    ? 'Saving...'
                    : editingProduct
                      ? 'Save changes'
                      : 'Create product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
