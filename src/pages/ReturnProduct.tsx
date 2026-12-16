import { useMemo, useState, type FormEvent } from "react";
import PageTitle from "../components/ui/PageTitle";
import type { PaymentSearchResult } from "../types/payment";
import { ReturnProductService } from "@/services/returnProduct.service";

type ReturnQuantity = Record<string, number>;

type ReturnRecord = {
  invoice: string;
  customerName: string;
  saleDate: string;
  reason: string;
  itemCount: number;
  quantity: number;
  refundAmount: number;
  createdAt: string;
};

const RETURN_HISTORY_KEY = "house-paint-return-history";

const fieldClassName =
  "h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10";

const getRowKey = (row: PaymentSearchResult, index: number) =>
  String(row.saleItemId ?? `${row.saleId ?? row.invoice ?? "sale"}-${row.itemName ?? "item"}-${index}`);

const getStoredHistory = (): ReturnRecord[] => {
  try {
    const stored = localStorage.getItem(RETURN_HISTORY_KEY);
    return stored ? (JSON.parse(stored) as ReturnRecord[]) : [];
  } catch {
    return [];
  }
};

const ReturnProduct: React.FC = () => {
  const [paymentDate, setPaymentDate] = useState("");
  const [invoice, setInvoice] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [searchResults, setSearchResults] = useState<PaymentSearchResult[]>([]);
  const [selectedInvoice, setSelectedInvoice] = useState<PaymentSearchResult | null>(null);
  const [returnQuantities, setReturnQuantities] = useState<ReturnQuantity>({});
  const [reason, setReason] = useState("Damaged / defective");
  const [note, setNote] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [history, setHistory] = useState<ReturnRecord[]>(getStoredHistory);

  const selectedRows = useMemo(() => {
    if (!selectedInvoice?.invoice) return [];
    return searchResults.filter((row) => (row.invoice || "") === selectedInvoice.invoice);
  }, [searchResults, selectedInvoice]);

  const refundSummary = useMemo(() => {
    let quantity = 0;
    let amount = 0;
    let itemCount = 0;

    selectedRows.forEach((row, index) => {
      const key = getRowKey(row, index);
      const qty = returnQuantities[key] ?? 0;
      if (qty > 0) {
        itemCount += 1;
        quantity += qty;
        amount += qty * Number(row.salesPrice ?? 0);
      }
    });

    return { itemCount, quantity, amount };
  }, [selectedRows, returnQuantities]);

  const handleSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setIsSearching(true);
    setSelectedInvoice(null);
    setReturnQuantities({});

    try {
      const response = await ReturnProductService.search({
        paymentDate,
        invoice: invoice.trim(),
        customerName: customerName.trim(),
      });
      const data = Array.isArray(response) ? response : response.data ?? [];
      console.log("Search results:", data);
      setSearchResults(data);
      if (data.length === 0) setError("No matching sales were found.");
    } catch (searchError: unknown) {
      setSearchResults([]);
      const axiosError = searchError as { response?: { data?: { message?: string } } };
      setError(axiosError.response?.data?.message || "Failed to search sales invoices.");
    } finally {
      setIsSearching(false);
    }
  };

  const clearFilters = () => {
    setPaymentDate("");
    setInvoice("");
    setCustomerName("");
    setSearchResults([]);
    setSelectedInvoice(null);
    setReturnQuantities({});
    setError(null);
  };

  const handleSelectInvoice = (row: PaymentSearchResult) => {
    setSelectedInvoice(row);
    setReturnQuantities({});
    setSuccess(null);
  };

  const handleQuantityChange = (row: PaymentSearchResult, index: number, value: string) => {
    const key = getRowKey(row, index);
    const max = Number(row.quantity ?? 0);
    const next = Math.max(0, Math.min(max, Number.parseInt(value, 10) || 0));
    setReturnQuantities((current) => ({ ...current, [key]: next }));
  };

  const handleConfirmReturn = () => {
    if (!selectedInvoice) {
      setError("Please select a sales invoice first.");
      return;
    }
    if (refundSummary.quantity === 0) {
      setError("Enter at least one return quantity.");
      return;
    }

    const record: ReturnRecord = {
      invoice: selectedInvoice.invoice || "-",
      customerName: selectedInvoice.customerName || "Walk-in Customer",
      saleDate: selectedInvoice.saleDate || selectedInvoice.paymentDate || "-",
      reason,
      itemCount: refundSummary.itemCount,
      quantity: refundSummary.quantity,
      refundAmount: refundSummary.amount,
      createdAt: new Date().toLocaleString(),
    };

    const nextHistory = [record, ...history];
    setHistory(nextHistory);
    localStorage.setItem(RETURN_HISTORY_KEY, JSON.stringify(nextHistory));
    setSuccess(`Return confirmed for invoice ${record.invoice}.`);
    setReturnQuantities({});
    setNote("");
  };

  const invoiceOptions = useMemo(() => {
    const unique = new Map<string, PaymentSearchResult>();
    searchResults.forEach((row) => {
      const key = row.invoice || String(row.saleId ?? row.paymentId ?? "");
      if (key && !unique.has(key)) unique.set(key, row);
    });
    return Array.from(unique.values());
  }, [searchResults]);

  return (
    <div className="min-h-screen px-4 py-6 md:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-5">
        <PageTitle title="Return Product" />

        {error && (
          <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            <span>{error}</span>
            <button type="button" onClick={() => setError(null)} className="rounded-lg px-2 py-1 hover:bg-red-100">×</button>
          </div>
        )}

        {success && (
          <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
            <span>{success}</span>
            <button type="button" onClick={() => setSuccess(null)} className="rounded-lg px-2 py-1 hover:bg-emerald-100">×</button>
          </div>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <form onSubmit={handleSearch} className="grid gap-4 md:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto_auto] lg:items-end">
            <label className="space-y-2 text-sm font-medium text-slate-700">
              <span>Payment date</span>
              <input type="date" value={paymentDate} onChange={(event) => setPaymentDate(event.target.value)} className={fieldClassName} />
            </label>
            <label className="space-y-2 text-sm font-medium text-slate-700">
              <span>Invoice</span>
              <input type="text" value={invoice} onChange={(event) => setInvoice(event.target.value)} placeholder="Enter invoice number" className={fieldClassName} />
            </label>
            <label className="space-y-2 text-sm font-medium text-slate-700">
              <span>Customer</span>
              <input type="text" value={customerName} onChange={(event) => setCustomerName(event.target.value)} placeholder="Search customer" className={fieldClassName} />
            </label>
            <button type="button" onClick={clearFilters} className="h-11 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              Clear
            </button>
            <button type="submit" disabled={isSearching} className="h-11 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60">
              {isSearching ? "Searching..." : "Search Invoice"}
            </button>
          </form>
        </section>

        {searchResults.length > 0 && (
          <section className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
            <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
              <div className="px-2 pb-3 pt-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Invoices</p>
                <p className="mt-1 text-sm text-slate-600">{invoiceOptions.length} result(s)</p>
              </div>
              <div className="space-y-2">
                {invoiceOptions.map((row) => {
                  const active = selectedInvoice?.invoice === row.invoice;
                  return (
                    <button
                      key={row.invoice || String(row.saleId)}
                      type="button"
                      onClick={() => handleSelectInvoice(row)}
                      className={`w-full rounded-xl border p-3 text-left transition ${active ? "border-blue-500 bg-blue-50 ring-2 ring-blue-500/10" : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"}`}
                    >
                      <div className="font-bold text-slate-800">{row.invoice || "-"}</div>
                      <div className="mt-1 text-xs text-slate-500">{row.customerName || "Walk-in Customer"}</div>
                      <div className="mt-1 text-xs text-slate-400">{row.saleDate || row.paymentDate || "-"}</div>
                    </button>
                  );
                })}
              </div>
            </aside>

            <main className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              {selectedInvoice ? (
                <>
                  <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">Selected invoice</p>
                      <h2 className="mt-1 text-xl font-bold text-slate-800">{selectedInvoice.invoice}</h2>
                    </div>
                    <div className="text-sm text-slate-500">
                      <span className="font-medium text-slate-700">{selectedInvoice.customerName || "Walk-in Customer"}</span>
                      <span className="mx-2">•</span>
                      <span>{selectedInvoice.saleDate || selectedInvoice.paymentDate || "-"}</span>
                    </div>
                  </div>

                  <div className="overflow-x-auto px-5 py-4">
                    <table className="w-full min-w-[700px] border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                          <th className="py-3">Item</th>
                          <th className="py-3 text-center">Purchased</th>
                          <th className="py-3 text-right">Unit price</th>
                          <th className="w-36 py-3 text-center">Return qty</th>
                          <th className="py-3 text-right">Refund</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {selectedRows.map((row, index) => {
                          const key = getRowKey(row, index);
                          const qty = returnQuantities[key] ?? 0;
                          const price = Number(row.salesPrice ?? 0);
                          return (
                            <tr key={key}>
                              <td className="py-4 font-semibold text-slate-800">{row.itemName || "Unknown item"}</td>
                              <td className="py-4 text-center text-slate-600">{row.quantity ?? 0}</td>
                              <td className="py-4 text-right text-slate-700">{price.toLocaleString()} Ks</td>
                              <td className="py-4 text-center">
                                <input
                                  type="number"
                                  min="0"
                                  max={Number(row.quantity ?? 0)}
                                  value={qty}
                                  onChange={(event) => handleQuantityChange(row, index, event.target.value)}
                                  className="h-10 w-24 rounded-lg border border-slate-300 text-center outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                                />
                              </td>
                              <td className="py-4 text-right font-bold text-slate-800">{(qty * price).toLocaleString()} Ks</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="grid gap-4 border-t border-slate-200 bg-slate-50/70 p-5 md:grid-cols-[1fr_1fr_280px]">
                    <label className="space-y-2 text-sm font-medium text-slate-700">
                      <span>Return reason</span>
                      <select value={reason} onChange={(event) => setReason(event.target.value)} className={fieldClassName}>
                        <option>Damaged / defective</option>
                        <option>Wrong item delivered</option>
                        <option>Customer changed mind</option>
                        <option>Other</option>
                      </select>
                    </label>
                    <label className="space-y-2 text-sm font-medium text-slate-700">
                      <span>Note (optional)</span>
                      <input type="text" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Add a note" className={fieldClassName} />
                    </label>
                    <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">Total refund</p>
                      <p className="mt-1 text-2xl font-bold text-blue-900">{refundSummary.amount.toLocaleString()} Ks</p>
                      <p className="mt-1 text-xs text-blue-700">{refundSummary.quantity} item(s) selected</p>
                    </div>
                  </div>

                  <div className="flex justify-end border-t border-slate-200 px-5 py-4">
                    <button type="button" onClick={handleConfirmReturn} disabled={refundSummary.quantity === 0} className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50">
                      Confirm Return
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex min-h-72 flex-col items-center justify-center px-6 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-2xl">↩</div>
                  <h3 className="mt-3 font-semibold text-slate-800">Select an invoice</h3>
                  <p className="mt-1 max-w-sm text-sm text-slate-500">Choose an invoice from the left to review purchased items and enter return quantities.</p>
                </div>
              )}
            </main>
          </section>
        )}

        {history.length > 0 && (
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="font-bold text-slate-800">Recent returns</h2>
            </div>
            <div className="divide-y divide-slate-100">
              {history.slice(0, 5).map((record, index) => (
                <div key={`${record.invoice}-${record.createdAt}-${index}`} className="grid gap-2 px-5 py-3 text-sm sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-center">
                  <div><span className="font-semibold text-slate-800">{record.invoice}</span><div className="text-xs text-slate-500">{record.createdAt}</div></div>
                  <div className="text-slate-600">{record.customerName}</div>
                  <div className="text-slate-600">{record.reason} • {record.quantity} item(s)</div>
                  <div className="font-bold text-red-600">{record.refundAmount.toLocaleString()} Ks</div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default ReturnProduct;