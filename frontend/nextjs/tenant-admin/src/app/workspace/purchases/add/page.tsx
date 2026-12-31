"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { emitWaterRipple, WaterGlassBackdrop } from "@/components/auth/WaterGlassBackdrop";
import { WorkspaceSectionId, WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { useWorkspaceAuth } from "@/hooks/useWorkspaceAuth";
import {
  ApiClientError,
  catalogApi,
  procurementApi,
  ProductItem,
  SupplierItem,
} from "@/lib/api-client";

interface RowItem {
  productId: string;
  qty: number;
  cost: number;
  sellPrice: number;
  tax: number;
}

export default function NewPurchasePage() {
  const { me, branches, loading, activeMembership, handleLogout } = useWorkspaceAuth();
  const [section, setSection] = useState<WorkspaceSectionId>("purchases");
  const [suppliers, setSuppliers] = useState<SupplierItem[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);

  const [purchaseDate, setPurchaseDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [referenceNo, setReferenceNo] = useState(() => `PO-${Date.now().toString().slice(-6)}`);
  const [supplierId, setSupplierId] = useState("");
  const [branchId, setBranchId] = useState("");
  const [rows, setRows] = useState<RowItem[]>([{ productId: "", qty: 1, cost: 0, sellPrice: 0, tax: 0 }]);
  const [noteRemarks, setNoteRemarks] = useState("");
  const [orderTaxPct, setOrderTaxPct] = useState(0);
  const [shippingCharge, setShippingCharge] = useState(0);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [amountPaid, setAmountPaid] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([procurementApi.listSuppliers(), catalogApi.listProducts()])
      .then(([sups, prods]) => {
        setSuppliers(sups);
        setProducts(prods);
        if (sups[0]) setSupplierId(sups[0].id);
      })
      .catch(() => {});
  }, []);

  const subtotal = useMemo(() => rows.reduce((sum, r) => sum + r.qty * r.cost + r.tax, 0), [rows]);
  const payableAmount = useMemo(() => Math.max(0, subtotal + (subtotal * orderTaxPct) / 100 + shippingCharge - discountAmount), [subtotal, orderTaxPct, shippingCharge, discountAmount]);
  const dueAmount = Math.max(0, payableAmount - amountPaid);
  const changeAmount = Math.max(0, amountPaid - payableAmount);

  async function handleConfirm(e: FormEvent) {
    e.preventDefault();
    emitWaterRipple();
    setError(null);
    setNotice(null);
    try {
      await procurementApi.createPurchase({
        branch: branchId || null,
        supplier: supplierId,
        purchase_date: purchaseDate,
        reference_no: referenceNo,
        note_remarks: noteRemarks,
        order_tax_pct: orderTaxPct,
        shipping_charge: shippingCharge,
        discount_amount: discountAmount,
        payment_method: paymentMethod,
        amount_paid: amountPaid,
        items: rows.filter((r) => r.productId).map((r) => ({
          product: r.productId,
          qty: r.qty,
          cost: r.cost,
          sell_price: r.sellPrice,
          tax_amount: r.tax,
        })),
      });
      setNotice(`Purchase ${referenceNo} confirmed and stock ledger updated.`);
      setReferenceNo(`PO-${Date.now().toString().slice(-6)}`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.envelope.message : "Failed to confirm purchase.");
    }
  }

  if (loading) return <main className="relative flex min-h-screen items-center justify-center"><WaterGlassBackdrop /></main>;

  return (
    <WorkspaceShell user={me?.user ?? null} activeTenantId={me?.active_tenant_id ?? null} activeMembership={activeMembership} activeSection={section} onSelectSection={setSection} onLogout={handleLogout}>
      <form onSubmit={handleConfirm} className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          <section className="ece-glass-card space-y-4 rounded-3xl p-6">
            <h1 className="ece-title-gradient text-xl font-bold">New Purchase</h1>
            {error && <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-2 text-xs text-rose-100">{error}</div>}
            {notice && <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-2 text-xs text-emerald-100">{notice}</div>}
            <div className="grid gap-3 sm:grid-cols-4">
              <input type="date" required value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} className="ece-glass-input rounded-xl border border-white/20 px-3 py-2 text-xs text-white outline-none" />
              <input required value={referenceNo} onChange={(e) => setReferenceNo(e.target.value)} placeholder="Reference No" className="ece-glass-input rounded-xl border border-white/20 px-3 py-2 font-mono text-xs text-white outline-none" />
              <select required value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className="ece-glass-input rounded-xl border border-white/20 bg-slate-950/60 px-3 py-2 text-xs text-white outline-none">
                {suppliers.map((s) => <option key={s.id} value={s.id} className="bg-slate-900">{s.name}</option>)}
              </select>
              <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className="ece-glass-input rounded-xl border border-white/20 bg-slate-950/60 px-3 py-2 text-xs text-white outline-none">
                <option value="" className="bg-slate-900">All / Default Branch</option>
                {branches.map((b) => <option key={b.id} value={b.id} className="bg-slate-900">{b.name}</option>)}
              </select>
            </div>
          </section>

          <section className="ece-glass-card space-y-3 rounded-3xl p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-widest text-teal-200">Stock Items</h2>
              <button type="button" onClick={() => setRows((p) => [...p, { productId: "", qty: 1, cost: 0, sellPrice: 0, tax: 0 }])} className="rounded-xl border border-cyan-300/40 bg-cyan-400/15 px-3 py-1.5 text-xs font-semibold text-cyan-100">+ Add Row</button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 text-[10px] uppercase text-cyan-200/80">
                  <tr><th className="py-2">Product</th><th className="py-2">Stock</th><th className="py-2">Qty</th><th className="py-2">Cost</th><th className="py-2">Total</th><th className="py-2"></th></tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {rows.map((row, idx) => {
                    const prod = products.find((p) => p.id === row.productId);
                    return (
                      <tr key={idx}>
                        <td className="py-2 pr-2">
                          <select required value={row.productId} onChange={(e) => {
                            const selected = products.find((p) => p.id === e.target.value);
                            setRows((prev) => prev.map((r, i) => i === idx ? { ...r, productId: e.target.value, cost: selected ? Number(selected.purchase_price) : 0, sellPrice: selected ? Number(selected.selling_price) : 0 } : r));
                          }} className="ece-glass-input w-44 rounded-lg border border-white/20 bg-slate-950/60 px-2 py-1.5 text-xs text-white">
                            <option value="" className="bg-slate-900">Select product...</option>
                            {products.map((p) => <option key={p.id} value={p.id} className="bg-slate-900">{p.name} ({p.product_code})</option>)}
                          </select>
                        </td>
                        <td className="py-2 pr-2 text-slate-300">{prod ? prod.current_stock : "—"}</td>
                        <td className="py-2 pr-2"><input type="number" min="1" value={row.qty} onChange={(e) => setRows((prev) => prev.map((r, i) => i === idx ? { ...r, qty: Number(e.target.value) } : r))} className="ece-glass-input w-16 rounded-lg border border-white/20 px-2 py-1 text-white" /></td>
                        <td className="py-2 pr-2"><input type="number" step="0.01" value={row.cost} onChange={(e) => setRows((prev) => prev.map((r, i) => i === idx ? { ...r, cost: Number(e.target.value) } : r))} className="ece-glass-input w-20 rounded-lg border border-white/20 px-2 py-1 text-white" /></td>
                        <td className="py-2 pr-2 font-semibold text-white">{(row.qty * row.cost + row.tax).toFixed(2)}</td>
                        <td className="py-2"><button type="button" onClick={() => setRows((prev) => prev.filter((_, i) => i !== idx))} className="text-rose-300">✕</button></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <div className="lg:col-span-4">
          <section className="ece-glass-card space-y-3 rounded-3xl p-6 text-xs">
            <h2 className="font-semibold uppercase tracking-widest text-teal-200">Summary &amp; Payment</h2>
            <textarea rows={2} value={noteRemarks} onChange={(e) => setNoteRemarks(e.target.value)} placeholder="Remarks..." className="ece-glass-input w-full rounded-xl border border-white/20 px-3 py-2 text-white outline-none" />
            <div className="flex justify-between text-slate-300"><span>Subtotal</span><span className="font-semibold text-white">{subtotal.toFixed(2)}</span></div>
            <div className="grid grid-cols-3 gap-2">
              <input type="number" value={orderTaxPct} onChange={(e) => setOrderTaxPct(Number(e.target.value))} placeholder="Tax %" className="ece-glass-input rounded-lg border border-white/20 px-2 py-1.5 text-white" />
              <input type="number" value={shippingCharge} onChange={(e) => setShippingCharge(Number(e.target.value))} placeholder="Shipping" className="ece-glass-input rounded-lg border border-white/20 px-2 py-1.5 text-white" />
              <input type="number" value={discountAmount} onChange={(e) => setDiscountAmount(Number(e.target.value))} placeholder="Discount" className="ece-glass-input rounded-lg border border-white/20 px-2 py-1.5 text-white" />
            </div>
            <div className="rounded-xl border border-teal-300/35 bg-teal-400/15 p-3 text-center">
              <p className="text-[10px] uppercase text-teal-200">Payable Amount</p>
              <p className="text-xl font-bold text-white">{payableAmount.toFixed(2)}</p>
            </div>
            <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="ece-glass-input w-full rounded-xl border border-white/20 bg-slate-950/60 px-3 py-2 text-white">
              <option value="cash" className="bg-slate-900">Cash</option>
              <option value="bank" className="bg-slate-900">Bank Transfer</option>
              <option value="card" className="bg-slate-900">Card</option>
            </select>
            <input type="number" step="0.01" required value={amountPaid} onChange={(e) => setAmountPaid(Number(e.target.value))} placeholder="Amount Paid" className="ece-glass-input w-full rounded-xl border border-white/20 px-3 py-2 text-white" />
            <div className="flex justify-between text-[11px]">
              <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 text-amber-200">DUE: {dueAmount.toFixed(2)}</span>
              <span className="rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-emerald-200">CHANGE: {changeAmount.toFixed(2)}</span>
            </div>
            <button type="submit" className="w-full rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 py-2.5 text-sm font-semibold text-slate-950">Confirm Purchase</button>
          </section>
        </div>
      </form>
    </WorkspaceShell>
  );
}
