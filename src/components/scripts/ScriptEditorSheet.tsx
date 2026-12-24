import { useEffect, useState, type FormEvent } from "react";
import { Sheet } from "../layout/Sheet.tsx";
import type {
  CreateScriptInput,
  MarketCode,
  Script,
  UpdateScriptInput,
} from "../../types/domain.ts";

interface ScriptEditorSheetProps {
  open: boolean;
  editingScript: Script | null;
  onClose: () => void;
  onCreate: (input: CreateScriptInput) => Promise<unknown>;
  onUpdate: (input: UpdateScriptInput) => Promise<unknown>;
}

const MARKETS: MarketCode[] = [
  "NSE",
  "BSE",
  "NASDAQ",
  "NYSE",
  "CRYPTO",
  "FOREX",
];

export function ScriptEditorSheet({
  open,
  editingScript,
  onClose,
  onCreate,
  onUpdate,
}: ScriptEditorSheetProps) {
  const [symbol, setSymbol] = useState("");
  const [name, setName] = useState("");
  const [market, setMarket] = useState<MarketCode>("NSE");
  const [referencePrice, setReferencePrice] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingScript) {
      setSymbol(editingScript.symbol);
      setName(editingScript.name ?? "");
      setMarket(editingScript.market);
      setReferencePrice(
        editingScript.referencePrice !== undefined
          ? String(editingScript.referencePrice)
          : "",
      );
      setNotes(editingScript.notes);
    } else {
      setSymbol("");
      setName("");
      setMarket("NSE");
      setReferencePrice("");
      setNotes("");
    }
  }, [open, editingScript]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!symbol.trim()) {
      setError("Symbol is required (e.g. RELIANCE, AAPL, BTCUSD).");
      return;
    }

    const parsedPrice = referencePrice.trim()
      ? Number(referencePrice)
      : undefined;
    if (parsedPrice !== undefined && Number.isNaN(parsedPrice)) {
      setError("Reference price must be a valid number.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      if (editingScript) {
        await onUpdate({
          id: editingScript.id,
          symbol: symbol.trim().toUpperCase(),
          name: name.trim() || undefined,
          market,
          referencePrice: parsedPrice,
          notes: notes.trim(),
        });
      } else {
        await onCreate({
          symbol: symbol.trim().toUpperCase(),
          name: name.trim() || undefined,
          market,
          referencePrice: parsedPrice,
          notes: notes.trim(),
        });
      }
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unable to save script.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={
        editingScript ? `Edit ${editingScript.symbol}` : "Add Tracked Script"
      }
      subtitle="Bind one or multiple reusable strategies to each script after saving."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="script-symbol-input"
              className="block text-xs font-medium text-slate-300"
            >
              Symbol
            </label>
            <input
              id="script-symbol-input"
              type="text"
              value={symbol}
              onChange={(e) => setSymbol(e.target.value.toUpperCase())}
              placeholder="e.g. HDFCBANK"
              className="font-tabular mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0F15] px-3.5 py-2.5 text-sm uppercase text-slate-100 placeholder:text-slate-600 focus:border-emerald-500/60 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="script-market-select"
              className="block text-xs font-medium text-slate-300"
            >
              Market
            </label>
            <select
              id="script-market-select"
              value={market}
              onChange={(e) => setMarket(e.target.value as MarketCode)}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0F15] px-3 py-2.5 text-sm text-slate-100 focus:border-emerald-500/60 focus:outline-none"
            >
              {MARKETS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="script-name-input"
              className="block text-xs font-medium text-slate-300"
            >
              Display Name (opt)
            </label>
            <input
              id="script-name-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. HDFC Bank"
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0F15] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-emerald-500/60 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="script-price-input"
              className="block text-xs font-medium text-slate-300"
            >
              Last / Ref Price (opt)
            </label>
            <input
              id="script-price-input"
              type="number"
              step="any"
              value={referencePrice}
              onChange={(e) => setReferencePrice(e.target.value)}
              placeholder="e.g. 1685.50"
              className="font-tabular mt-1.5 w-full rounded-xl border border-white/10 bg-[#0B0F15] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-emerald-500/60 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="script-notes-input"
            className="block text-xs font-medium text-slate-300"
          >
            Desk Notes
          </label>
          <textarea
            id="script-notes-input"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Support levels, sizing plan, earnings dates, or key watch notes..."
            className="mt-1.5 w-full resize-none rounded-xl border border-white/10 bg-[#0B0F15] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-emerald-500/60 focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-white/[0.08] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/10 px-4 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-white/[0.05]"
          >
            Cancel
          </button>
          <button
            id="save-script-submit-btn"
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400 disabled:opacity-50"
          >
            {submitting
              ? "Saving..."
              : editingScript
                ? "Save Script"
                : "Add Script"}
          </button>
        </div>
      </form>
    </Sheet>
  );
}
