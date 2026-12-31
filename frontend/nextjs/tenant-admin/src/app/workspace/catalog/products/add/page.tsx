"use client";

import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { emitWaterRipple, WaterGlassBackdrop } from "@/components/auth/WaterGlassBackdrop";
import { BranchMultiSelect } from "@/components/workspace/BranchMultiSelect";
import { SearchableSelect } from "@/components/workspace/SearchableSelect";
import { WorkspaceSectionId, WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { useWorkspaceAuth } from "@/hooks/useWorkspaceAuth";
import {
  ApiClientError,
  BrandItem,
  catalogApi,
  CategoryItem,
  CurrencyItem,
  StorageBoxItem,
  TaxRateItem,
  UnitItem,
} from "@/lib/api-client";

export default function AddProductPage() {
  const router = useRouter();
  const { me, branches, loading, activeMembership, handleLogout } = useWorkspaceAuth();
  const [section, setSection] = useState<WorkspaceSectionId>("add-product");

  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [brands, setBrands] = useState<BrandItem[]>([]);
  const [units, setUnits] = useState<UnitItem[]>([]);
  const [boxes, setBoxes] = useState<StorageBoxItem[]>([]);
  const [currencies, setCurrencies] = useState<CurrencyItem[]>([]);
  const [taxRates, setTaxRates] = useState<TaxRateItem[]>([]);

  const [name, setName] = useState("");
  const [productCode, setProductCode] = useState("");
  const [symbology, setSymbology] = useState("Code 128 (Standard)");
  const [categoryId, setCategoryId] = useState("");
  const [brandId, setBrandId] = useState("");
  const [unitId, setUnitId] = useState("");
  const [boxId, setBoxId] = useState("");
  const [currencyId, setCurrencyId] = useState("");
  const [purchasePrice, setPurchasePrice] = useState("0");
  const [profitPercent, setProfitPercent] = useState("20");
  const [sellingPrice, setSellingPrice] = useState("0");
  const [wholesalePrice, setWholesalePrice] = useState("");
  const [taxRateId, setTaxRateId] = useState("");
  const [taxMethod, setTaxMethod] = useState<"exclusive" | "inclusive">("exclusive");
  const [openingStock, setOpeningStock] = useState("0");
  const [alertQty, setAlertQty] = useState("5");
  const [expireDate, setExpireDate] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [status, setStatus] = useState(true);
  const [description, setDescription] = useState("");
  const [selectedBranches, setSelectedBranches] = useState<string[]>([]);
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      catalogApi.listCategories(),
      catalogApi.listBrands(),
      catalogApi.listUnits(),
      catalogApi.listBoxes(),
      catalogApi.listCurrencies(),
      catalogApi.listTaxRates(),
    ])
      .then(([c, b, u, bx, cur, tr]) => {
        setCategories(c);
        setBrands(b);
        setUnits(u);
        setBoxes(bx);
        setCurrencies(cur);
        setTaxRates(tr);
        if (c[0]) setCategoryId(c[0].id);
        if (u[0]) setUnitId(u[0].id);
      })
      .catch(() => {});
  }, []);

  function updatePurchaseAndProfit(costStr: string, profitStr: string) {
    setPurchasePrice(costStr);
    setProfitPercent(profitStr);
    const cost = parseFloat(costStr) || 0;
    const pct = parseFloat(profitStr) || 0;
    setSellingPrice((cost + (cost * pct) / 100).toFixed(2));
  }

  async function handleGalleryUpload(e: ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files) return;
    for (const file of Array.from(files)) {
      try {
        const uploaded = await catalogApi.uploadImage(file);
        setGalleryImages((prev) => [...prev, uploaded.url]);
      } catch {
        setError("Failed to upload image to project media storage.");
      }
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    emitWaterRipple();
    setError(null);
    if (!categoryId) {
      setError("Please select a Category.");
      return;
    }
    try {
      await catalogApi.createProduct({
        name,
        product_code: productCode,
        barcode_symbology: symbology,
        category: categoryId,
        brand: brandId || null,
        unit: unitId,
        box_shelf: boxId || null,
        currency: currencyId || null,
        purchase_price: purchasePrice,
        profit_percent: profitPercent,
        selling_price: sellingPrice,
        wholesale_price: wholesalePrice || null,
        tax_rate: taxRateId || null,
        tax_method: taxMethod,
        opening_stock: openingStock,
        alert_quantity: alertQty,
        expire_date: expireDate || null,
        sort_order: sortOrder,
        status,
        description,
        available_branches: selectedBranches,
        gallery_images: galleryImages,
      });
      router.push("/workspace/catalog/products");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.envelope.message : "Failed to save product.");
    }
  }

  if (loading) {
    return (
      <main className="relative flex min-h-screen items-center justify-center">
        <WaterGlassBackdrop />
      </main>
    );
  }

  return (
    <WorkspaceShell
      user={me?.user ?? null}
      activeTenantId={me?.active_tenant_id ?? null}
      activeMembership={activeMembership}
      activeSection={section}
      onSelectSection={setSection}
      onLogout={handleLogout}
    >
      <form onSubmit={handleSubmit} className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          <section className="ece-glass-card relative z-20 space-y-4 rounded-3xl p-6">
            <h1 className="ece-title-gradient text-xl font-bold">Add Product — Basic Information</h1>
            {error && (
              <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-2 text-xs text-rose-100">
                {error}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="prod-name" className="mb-1.5 block text-xs font-medium text-slate-200">
                  Product Name <span className="text-rose-400">*</span>
                </label>
                <input
                  id="prod-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Wireless Mouse"
                  className="ece-glass-input w-full rounded-xl border border-white/20 px-3.5 py-2.5 text-sm text-white outline-none"
                />
              </div>

              <div>
                <label htmlFor="prod-code" className="mb-1.5 block text-xs font-medium text-slate-200">
                  Product Code (Pcode) <span className="text-rose-400">*</span>
                </label>
                <div className="flex gap-2">
                  <input
                    id="prod-code"
                    required
                    value={productCode}
                    onChange={(e) => setProductCode(e.target.value)}
                    placeholder="SCAN OR ENTER CODE"
                    className="ece-glass-input min-w-0 flex-1 rounded-xl border border-white/20 px-3.5 py-2.5 text-sm text-white outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setProductCode(`SKU-${Math.floor(100000 + Math.random() * 900000)}`)}
                    className="rounded-xl border border-cyan-300/40 bg-cyan-400/15 px-3 text-xs font-semibold text-cyan-100"
                  >
                    Auto
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="prod-symbology" className="mb-1.5 block text-xs font-medium text-slate-200">
                  Barcode Symbology <span className="text-rose-400">*</span>
                </label>
                <select
                  id="prod-symbology"
                  value={symbology}
                  onChange={(e) => setSymbology(e.target.value)}
                  className="ece-glass-input w-full rounded-xl border border-white/20 bg-slate-950/60 px-3 py-2.5 text-sm text-white outline-none"
                >
                  <option value="Code 128 (Standard)" className="bg-slate-900">Code 128 (Standard)</option>
                  <option value="EAN-13" className="bg-slate-900">EAN-13</option>
                  <option value="UPC-A" className="bg-slate-900">UPC-A</option>
                </select>
              </div>

              <SearchableSelect
                label="Category"
                required
                placeholder="Search Category..."
                options={categories.map((c) => ({ value: c.id, label: c.name }))}
                value={categoryId}
                onChange={setCategoryId}
              />

              <SearchableSelect
                label="Brand"
                placeholder="Search Brand..."
                options={brands.map((b) => ({ value: b.id, label: b.name }))}
                value={brandId}
                onChange={setBrandId}
              />

              <SearchableSelect
                label="Unit"
                required
                placeholder="Search Unit..."
                options={units.map((u) => ({ value: u.id, label: `${u.name} (${u.short_name})` }))}
                value={unitId}
                onChange={setUnitId}
              />

              <SearchableSelect
                label="Box / Shelf Placement"
                placeholder="Search Box/Shelf..."
                options={boxes.map((bx) => ({ value: bx.id, label: bx.name }))}
                value={boxId}
                onChange={setBoxId}
              />

              <div>
                <label htmlFor="prod-currency" className="mb-1.5 block text-xs font-medium text-slate-200">
                  Currency
                </label>
                <select
                  id="prod-currency"
                  value={currencyId}
                  onChange={(e) => setCurrencyId(e.target.value)}
                  className="ece-glass-input w-full rounded-xl border border-white/20 bg-slate-950/60 px-3 py-2.5 text-sm text-white outline-none"
                >
                  <option value="" className="bg-slate-900">Default Currency</option>
                  {currencies.map((cur) => (
                    <option key={cur.id} value={cur.id} className="bg-slate-900">
                      {cur.name} ({cur.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          <section className="ece-glass-card relative z-20 space-y-4 rounded-3xl p-6">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-teal-200">
              Pricing &amp; Inventory Setup
            </h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="prod-purchase" className="mb-1.5 block text-xs font-medium text-slate-200">
                  Purchase Price <span className="text-rose-400">*</span>
                </label>
                <input
                  id="prod-purchase"
                  type="number"
                  step="0.01"
                  required
                  value={purchasePrice}
                  onFocus={(e) => e.currentTarget.select()}
                  onChange={(e) => updatePurchaseAndProfit(e.target.value, profitPercent)}
                  className="ece-glass-input w-full rounded-xl border border-white/20 px-3 py-2 text-sm text-white outline-none"
                />
              </div>

              <div>
                <label htmlFor="prod-profit" className="mb-1.5 block text-xs font-medium text-slate-200">
                  Profit (%)
                </label>
                <input
                  id="prod-profit"
                  type="number"
                  step="0.01"
                  value={profitPercent}
                  onFocus={(e) => e.currentTarget.select()}
                  onChange={(e) => updatePurchaseAndProfit(purchasePrice, e.target.value)}
                  className="ece-glass-input w-full rounded-xl border border-white/20 px-3 py-2 text-sm text-white outline-none"
                />
              </div>

              <div>
                <label htmlFor="prod-selling" className="mb-1.5 block text-xs font-medium text-slate-200">
                  Selling Price <span className="text-rose-400">*</span>
                </label>
                <input
                  id="prod-selling"
                  type="number"
                  step="0.01"
                  required
                  value={sellingPrice}
                  onFocus={(e) => e.currentTarget.select()}
                  onChange={(e) => setSellingPrice(e.target.value)}
                  className="ece-glass-input w-full rounded-xl border border-white/20 px-3 py-2 text-sm text-white outline-none"
                />
              </div>

              <div>
                <label htmlFor="prod-wholesale" className="mb-1.5 block text-xs font-medium text-slate-200">
                  Wholesale Price
                </label>
                <input
                  id="prod-wholesale"
                  type="number"
                  step="0.01"
                  value={wholesalePrice}
                  onChange={(e) => setWholesalePrice(e.target.value)}
                  placeholder="0.00"
                  className="ece-glass-input w-full rounded-xl border border-white/20 px-3 py-2 text-sm text-white outline-none"
                />
              </div>

              <SearchableSelect
                label="Tax Rate"
                placeholder="Search Tax Rate..."
                options={taxRates.map((t) => ({ value: t.id, label: t.name }))}
                value={taxRateId}
                onChange={setTaxRateId}
              />

              <div>
                <label htmlFor="prod-tax-method" className="mb-1.5 block text-xs font-medium text-slate-200">
                  Tax Method
                </label>
                <select
                  id="prod-tax-method"
                  value={taxMethod}
                  onChange={(e) => setTaxMethod(e.target.value as "exclusive" | "inclusive")}
                  className="ece-glass-input w-full rounded-xl border border-white/20 bg-slate-950/60 px-3 py-2 text-sm text-white outline-none"
                >
                  <option value="exclusive" className="bg-slate-900">Exclusive</option>
                  <option value="inclusive" className="bg-slate-900">Inclusive</option>
                </select>
              </div>

              <div>
                <label htmlFor="prod-opening" className="mb-1.5 block text-xs font-medium text-slate-200">
                  Opening Stock
                </label>
                <input
                  id="prod-opening"
                  type="number"
                  step="0.01"
                  value={openingStock}
                  onFocus={(e) => e.currentTarget.select()}
                  onChange={(e) => setOpeningStock(e.target.value)}
                  className="ece-glass-input w-full rounded-xl border border-white/20 px-3 py-2 text-sm text-white outline-none"
                />
              </div>

              <div>
                <label htmlFor="prod-alert" className="mb-1.5 block text-xs font-medium text-slate-200">
                  Alert Quantity <span className="text-rose-400">*</span>
                </label>
                <input
                  id="prod-alert"
                  type="number"
                  step="0.01"
                  required
                  value={alertQty}
                  onFocus={(e) => e.currentTarget.select()}
                  onChange={(e) => setAlertQty(e.target.value)}
                  className="ece-glass-input w-full rounded-xl border border-white/20 px-3 py-2 text-sm text-white outline-none"
                />
              </div>

              <div>
                <label htmlFor="prod-expire" className="mb-1.5 block text-xs font-medium text-slate-200">
                  Expire Date
                </label>
                <input
                  id="prod-expire"
                  type="date"
                  value={expireDate}
                  onChange={(e) => setExpireDate(e.target.value)}
                  className="ece-glass-input w-full rounded-xl border border-white/20 px-3 py-2 text-sm text-white outline-none"
                />
              </div>
            </div>
          </section>
        </div>

        <div className="space-y-5 lg:col-span-4">
          {/* Product Gallery */}
          <section className="ece-glass-card space-y-3 rounded-3xl p-6">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-teal-200">
              Product Gallery
            </h2>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-cyan-300/40 bg-white/[0.04] p-5 text-center transition hover:border-teal-300/70 hover:bg-white/[0.08]">
              <span className="text-xs font-semibold text-white">Click to upload multiple images</span>
              <span className="mt-1 text-[10px] text-cyan-200/70">PNG, JPG, JPEG, WebP, GIF, SVG</span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleGalleryUpload}
                className="hidden"
              />
            </label>
            {galleryImages.length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {galleryImages.map((src, idx) => (
                  <div key={idx} className="group relative overflow-hidden rounded-xl border border-white/20">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt={`Preview ${idx + 1}`} className="h-16 w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setGalleryImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute right-1 top-1 rounded bg-slate-950/80 px-1 text-[10px] text-rose-300"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="ece-glass-card relative z-20 space-y-4 rounded-3xl p-6">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-200">
              <input
                type="checkbox"
                checked={status}
                onChange={(e) => setStatus(e.target.checked)}
                className="accent-teal-400"
              />
              Product Status (Active Operations)
            </label>

            <div>
              <label htmlFor="prod-desc" className="mb-1.5 block text-xs font-medium text-slate-200">
                Description
              </label>
              <textarea
                id="prod-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter product details..."
                className="ece-glass-input w-full rounded-xl border border-white/20 px-3 py-2 text-xs text-white outline-none"
              />
            </div>

            <div>
              <label htmlFor="prod-sort" className="mb-1.5 block text-xs font-medium text-slate-200">
                Sort Order
              </label>
              <input
                id="prod-sort"
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                className="ece-glass-input w-full rounded-xl border border-white/20 px-3 py-2 text-xs text-white outline-none"
              />
            </div>

            <BranchMultiSelect
              branches={branches}
              selectedIds={selectedBranches}
              onChange={setSelectedBranches}
            />

            <button
              type="submit"
              className="w-full rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950"
            >
              Save Product
            </button>
          </section>
        </div>
      </form>
    </WorkspaceShell>
  );
}
