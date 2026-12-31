"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { WaterGlassBackdrop } from "@/components/auth/WaterGlassBackdrop";
import { BranchMultiSelect } from "@/components/workspace/BranchMultiSelect";
import { WorkspaceSectionId, WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { useWorkspaceAuth } from "@/hooks/useWorkspaceAuth";
import { ApiClientError, catalogApi } from "@/lib/api-client";

export default function AddBoxPage() {
  const router = useRouter();
  const { me, branches, loading, activeMembership, handleLogout } = useWorkspaceAuth();
  const [section, setSection] = useState<WorkspaceSectionId>("add-box");
  const [name, setName] = useState("");
  const [codeName, setCodeName] = useState("");
  const [barcodeId, setBarcodeId] = useState("");
  const [shelfRack, setShelfRack] = useState("");
  const [storageType, setStorageType] = useState("bin");
  const [maxCapacity, setMaxCapacity] = useState(100);
  const [details, setDetails] = useState("");
  const [selectedBranches, setSelectedBranches] = useState<string[]>([]);
  const [status, setStatus] = useState(true);
  const [sortOrder, setSortOrder] = useState(0);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await catalogApi.createBox({ name, code_name: codeName, barcode_id: barcodeId, shelf_rack_number: shelfRack, storage_type: storageType, max_capacity_qty: maxCapacity, details, active_branches: selectedBranches, status, sort_order: sortOrder });
      router.push("/workspace/catalog/boxes");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.envelope.message : "Failed to save storage box.");
    }
  }

  if (loading) return <main className="relative flex min-h-screen items-center justify-center"><WaterGlassBackdrop /></main>;

  return (
    <WorkspaceShell user={me?.user ?? null} activeTenantId={me?.active_tenant_id ?? null} activeMembership={activeMembership} activeSection={section} onSelectSection={setSection} onLogout={handleLogout}>
      <form onSubmit={handleSubmit} className="ece-glass-card space-y-4 rounded-3xl p-6">
        <h1 className="ece-title-gradient text-2xl font-bold">Add Storage Box / Rack</h1>
        {error && <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-2 text-xs text-rose-100">{error}</div>}
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="box-name" className="mb-1.5 block text-xs font-medium text-slate-200">Box Name <span className="text-rose-400">*</span></label>
            <input id="box-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Red Bin A1" className="ece-glass-input w-full rounded-xl border border-white/20 px-3.5 py-2.5 text-sm text-white outline-none" />
          </div>
          <div>
            <label htmlFor="box-code" className="mb-1.5 block text-xs font-medium text-slate-200">Code Name <span className="text-rose-400">*</span></label>
            <input id="box-code" required value={codeName} onChange={(e) => setCodeName(e.target.value)} placeholder="e.g. BX-001" className="ece-glass-input w-full rounded-xl border border-white/20 px-3.5 py-2.5 text-sm text-white outline-none" />
          </div>
          <div>
            <label htmlFor="box-barcode" className="mb-1.5 block text-xs font-medium text-slate-200">Barcode ID <span className="text-rose-400">*</span></label>
            <input id="box-barcode" required value={barcodeId} onChange={(e) => setBarcodeId(e.target.value)} placeholder="Barcode ID" className="ece-glass-input w-full rounded-xl border border-white/20 px-3.5 py-2.5 text-sm text-white outline-none" />
          </div>
          <div>
            <label htmlFor="box-rack" className="mb-1.5 block text-xs font-medium text-slate-200">Shelf / Rack Number <span className="text-rose-400">*</span></label>
            <input id="box-rack" required value={shelfRack} onChange={(e) => setShelfRack(e.target.value)} placeholder="e.g. Rack-05" className="ece-glass-input w-full rounded-xl border border-white/20 px-3.5 py-2.5 text-sm text-white outline-none" />
          </div>
          <div>
            <label htmlFor="box-type" className="mb-1.5 block text-xs font-medium text-slate-200">Storage Type <span className="text-rose-400">*</span></label>
            <select id="box-type" value={storageType} onChange={(e) => setStorageType(e.target.value)} className="ece-glass-input w-full rounded-xl border border-white/20 bg-slate-950/60 px-3.5 py-2.5 text-sm text-white outline-none">
              <option value="bin" className="bg-slate-900">Bin</option>
              <option value="rack" className="bg-slate-900">Rack</option>
              <option value="pallet" className="bg-slate-900">Pallet</option>
            </select>
          </div>
          <div>
            <label htmlFor="box-cap" className="mb-1.5 block text-xs font-medium text-slate-200">Max Capacity Qty <span className="text-rose-400">*</span></label>
            <input id="box-cap" type="number" required value={maxCapacity} onFocus={(e) => e.currentTarget.select()} onChange={(e) => setMaxCapacity(Number(e.target.value))} className="ece-glass-input w-full rounded-xl border border-white/20 px-3.5 py-2.5 text-sm text-white outline-none" />
          </div>
        </div>
        <div>
          <label htmlFor="box-details" className="mb-1.5 block text-xs font-medium text-slate-200">Details</label>
          <textarea id="box-details" rows={2} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Details..." className="ece-glass-input w-full rounded-xl border border-white/20 px-3.5 py-2.5 text-sm text-white outline-none" />
        </div>
        <BranchMultiSelect label="Active Branches / Stores" branches={branches} selectedIds={selectedBranches} onChange={setSelectedBranches} />
        <div className="flex items-center gap-6 text-xs text-slate-200">
          <label className="flex items-center gap-2"><input type="checkbox" checked={status} onChange={(e) => setStatus(e.target.checked)} className="accent-teal-400" /> Active Operations</label>
          <input type="number" value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} placeholder="Sort Order" className="ece-glass-input w-28 rounded-xl border border-white/20 px-3 py-1.5 text-xs text-white outline-none" />
        </div>
        <div className="flex justify-center pt-2">
          <button type="submit" className="ece-save-btn rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 px-8 py-2.5 text-xs font-semibold text-slate-950">Save Box / Rack</button>
        </div>
      </form>
    </WorkspaceShell>
  );
}
