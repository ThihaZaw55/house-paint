import { useMemo, useState, type FormEvent } from "react";
import PageTitle from "../components/ui/PageTitle";
import type { PaymentSearchResult } from "../types/payment";
import PaymentService from "@/services/payment.service";
import type { InvoiceGroup, ReturnRecord } from "@/types/productReturn";
import useProductReturn from "@/hooks/useProductReturn";

type ReturnSelection = Record<string, { quantity: number; refundAmount: number }>;

const PAGE_SIZE = 8;

const fieldClassName =
  "h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10";

const getRowKey = (row: PaymentSearchResult, index: number) =>
  String(row.saleItemId ?? `${row.saleId ?? row.invoice ?? "sale"}-${row.itemName ?? "item"}-${index}`);

const getProductId = (row: PaymentSearchResult): number | undefined => {
  const rawId = row.productId ??
    (row as PaymentSearchResult & { productID?: number | string; product_id?: number | string }).productID ??
    (row as PaymentSearchResult & { product_id?: number | string }).product_id;
  const productId = Number(rawId);
  return Number.isInteger(productId) && productId > 0 ? productId : undefined;
};

const ProductReturn: React.FC = () => {
  const [paymentDate, setPaymentDate] = useState("");
  const [invoice, setInvoice] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [searchResults, setSearchResults] = useState<PaymentSearchResult[]>([]);
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceGroup | null>(null);
  const [returnSelection, setReturnSelection] = useState<ReturnSelection>({});
  const [page, setPage] = useState(1);
  const [reason, setReason] = useState("Damaged / defective");
  const [note, setNote] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const { isLoading, saveProductReturn } = useProductReturn();

  const invoiceGroups = useMemo<InvoiceGroup[]>(() => {
    const groups = new Map<string, InvoiceGroup>();
    searchResults.forEach((row) => {
      const invoiceNumber = row.invoice || String(row.saleId ?? row.paymentId ?? "");
      if (!invoiceNumber) return;
      const group = groups.get(invoiceNumber);
      if (group) {
        group.items.push(row);
      } else {
        groups.set(invoiceNumber, {
          invoice: invoiceNumber,
          customerName: row.customerName || "Walk-in Customer",
          saleDate: row.saleDate || row.paymentDate || "-",
          items: [row],
        });
      }
    });
    return Array.from(groups.values());
  }, [searchResults]);

  const pageCount = Math.max(1, Math.ceil(invoiceGroups.length / PAGE_SIZE));
  const paginatedInvoices = invoiceGroups.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const refundSummary = useMemo(() => {
    let amount = 0;
    let itemCount = 0;
    Object.values(returnSelection).forEach((selection) => {
      if (selection.quantity > 0) {
        itemCount += 1;
        amount += selection.refundAmount;
      }
    });
    return { itemCount, amount };
  }, [returnSelection]);

  const handleSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setIsSearching(true);
    setSelectedInvoice(null);
    setReturnSelection({});

    try {
      const response = await PaymentService.search({
        paymentDate,
        invoice: invoice.trim(),
        customerName: customerName.trim(),
      });
      const data = Array.isArray(response) ? response : response.data ?? [];
      setSearchResults(data);
      setPage(1);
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
    setReturnSelection({});
    setPage(1);
    setError(null);
  };

  const handleSelectInvoice = (group: InvoiceGroup) => {
    setSelectedInvoice(group);
    setReturnSelection({});
    setSuccess(null);
    setError(null);
  };

  const handleProductToggle = (row: PaymentSearchResult, index: number, checked: boolean) => {
    const key = getRowKey(row, index);
    const price = Number(row.salesPrice ?? 0);
    setReturnSelection((current) => {
      if (!checked) {
        const next = { ...current };
        delete next[key];
        return next;
      }
      return { ...current, [key]: { quantity: 1, refundAmount: price } };
    });
  };

  const handleQuantityChange = (row: PaymentSearchResult, index: number, value: string) => {
    const key = getRowKey(row, index);
    const max = Number(row.quantity ?? 0);
    const quantity = Math.max(1, Math.min(max, Number.parseInt(value, 10) || 1));
    setReturnSelection((current) => ({
      ...current,
      [key]: { quantity, refundAmount: quantity * Number(row.salesPrice ?? 0) },
    }));
  };

  const handleRefundAmountChange = (row: PaymentSearchResult, index: number, value: string) => {
    const key = getRowKey(row, index);
    setReturnSelection((current) => ({
      ...current,
      [key]: { ...current[key], refundAmount: Math.max(0, Number(value) || 0) },
    }));
  };

  const handleConfirmReturn = async () => {
    setError(null);
    if (!selectedInvoice) {
      setError("Please select a sales invoice first.");
      return;
    }
    if (refundSummary.itemCount === 0) {
      setError("Choose at least one product to return.");
      return;
    }

    const selectedItems = selectedInvoice.items.flatMap((row, index) => {
      const key = getRowKey(row, index);
      const selection = returnSelection[key];
      return selection ? [{ row, selection }] : [];
    });
    console.log("Selected return items:", selectedItems.map(({ row }) => row));
    const itemsWithoutProductId = selectedItems.filter(({ row }) => getProductId(row) === undefined);
    if (itemsWithoutProductId.length > 0) {
      console.error("Cannot submit product return: selected invoice item is missing productId.", itemsWithoutProductId);
      setError(`Cannot confirm return: ${itemsWithoutProductId.map(({ row }) => row.itemName || "selected product").join(", ")} is missing a product ID. Check the invoice search response.`);
      return;
    }

    const record: ReturnRecord = {
      invoice: selectedInvoice.invoice,
      customerName: selectedInvoice.customerName,
      refundAmount: refundSummary.amount,
      returnProducts: selectedItems.map(({ row, selection }) => ({
        productId: getProductId(row)!,
        returnQuantity: selection.quantity,
        salePrice: Number(row.salesPrice ?? 0),
      })),
    };
   // try {
      console.log("Submitting product return:", record);
      const response = await saveProductReturn(record);
    //  if (response) {
     //   setSuccess(`Return confirmed for invoice ${record.invoice}.`);
     //   setSelectedInvoice(null);
     //   setReturnSelection({});
     //   setNote("");
     // } else {
     //   setError("Failed to confirm the product return.");
    //  }
   // } catch (saveError: unknown) {
   //   const requestError = saveError as { response?: { data?: { message?: string } }; message?: string };
   //   setError(requestError.response?.data?.message || requestError.message || "Failed to confirm the product return. Please try again.");
   // }
  };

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

        {selectedInvoice ? (
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">Return products</p>
                <h2 className="mt-1 text-xl font-bold text-slate-800">Invoice {selectedInvoice.invoice}</h2>
                <p className="mt-1 text-sm text-slate-500">{selectedInvoice.customerName} · {selectedInvoice.saleDate}</p>
              </div>
              <button type="button" onClick={() => { setSelectedInvoice(null); setReturnSelection({}); }} className="h-10 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">Back to invoices</button>
            </div>

            <div className="overflow-x-auto px-5 py-4">
              <table className="w-full min-w-212.5 border-collapse text-left text-sm">
                <thead><tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500"><th className="py-3">Choose</th><th className="py-3">Product</th><th className="py-3 text-center">Purchased</th><th className="py-3 text-right">Unit price</th><th className="py-3 text-center">Return qty</th><th className="py-3 text-right">Refund amount (Ks)</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedInvoice.items.map((row, index) => {
                    const key = getRowKey(row, index);
                    const selection = returnSelection[key];
                    const maxQuantity = Number(row.quantity ?? 0);
                    return <tr key={key}>
                      <td className="py-4"><input type="checkbox" checked={Boolean(selection)} onChange={(event) => handleProductToggle(row, index, event.target.checked)} aria-label={`Select ${row.itemName || "product"} for return`} /></td>
                      <td className="py-4 font-semibold text-slate-800">{row.itemName || "Unknown item"}</td>
                      <td className="py-4 text-center text-slate-600">{maxQuantity}</td>
                      <td className="py-4 text-right text-slate-700">{Number(row.salesPrice ?? 0).toLocaleString()}</td>
                      <td className="py-4 text-center"><input type="number" min="1" max={maxQuantity} disabled={!selection} value={selection?.quantity ?? 1} onChange={(event) => handleQuantityChange(row, index, event.target.value)} className="h-10 w-24 rounded-lg border border-slate-300 text-center disabled:bg-slate-100" /></td>
                      <td className="py-4 text-right"><input type="number" min="0" step="1" disabled={!selection} value={selection?.refundAmount ?? 0} onChange={(event) => handleRefundAmountChange(row, index, event.target.value)} className="h-10 w-36 rounded-lg border border-slate-300 px-2 text-right disabled:bg-slate-100" /></td>
                    </tr>;
                  })}
                </tbody>
              </table>
            </div>

            <div className="grid gap-4 border-t border-slate-200 bg-slate-50/70 p-5 md:grid-cols-[1fr_1fr_280px]">
              <label className="space-y-2 text-sm font-medium text-slate-700"><span>Return reason</span><select value={reason} onChange={(event) => setReason(event.target.value)} className={fieldClassName}><option>Damaged / defective</option><option>Wrong item delivered</option><option>Customer changed mind</option><option>Other</option></select></label>
              <label className="space-y-2 text-sm font-medium text-slate-700"><span>Note (optional)</span><input type="text" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Add a note" className={fieldClassName} /></label>
              <div className="rounded-xl border border-blue-200 bg-blue-50 p-4"><p className="text-xs font-semibold uppercase tracking-wider text-blue-600">Total refund</p><p className="mt-1 text-2xl font-bold text-blue-900">{refundSummary.amount.toLocaleString()} Ks</p><p className="mt-1 text-xs text-blue-700">{refundSummary.itemCount} product(s) selected</p></div>
            </div>
            <div className="flex flex-col items-end gap-3 border-t border-slate-200 px-5 py-4">
              {error && <p role="alert" className="w-full text-sm font-medium text-red-700">{error}</p>}
              <button type="button" onClick={handleConfirmReturn} disabled={isLoading} className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50">{isLoading ? "Confirming..." : "Confirm Return"}</button>
            </div>
          </section>
        ) : searchResults.length > 0 ? (
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-5 py-4"><h2 className="font-bold text-slate-800">Sales invoices</h2><p className="mt-1 text-sm text-slate-500">{invoiceGroups.length} invoice(s) found</p></div>
            <div className="overflow-x-auto"><table className="w-full min-w-175 text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500"><tr><th className="px-5 py-3">Invoice</th><th className="px-5 py-3">Customer</th><th className="px-5 py-3">Date</th><th className="px-5 py-3">Products</th><th className="px-5 py-3 text-right">Action</th></tr></thead><tbody className="divide-y divide-slate-100">{paginatedInvoices.map((group) => <tr key={group.invoice} className="hover:bg-slate-50"><td className="px-5 py-4 font-semibold text-slate-800">{group.invoice}</td><td className="px-5 py-4 text-slate-600">{group.customerName}</td><td className="px-5 py-4 text-slate-600">{group.saleDate}</td><td className="px-5 py-4 text-slate-600">{group.items.length}</td><td className="px-5 py-4 text-right"><button type="button" onClick={() => handleSelectInvoice(group)} className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700">Return</button></td></tr>)}</tbody></table></div>
            <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3 text-sm"><span className="text-slate-500">Page {page} of {pageCount}</span><div className="flex gap-2"><button type="button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)} className="rounded-lg border border-slate-300 px-3 py-1.5 disabled:opacity-50">Previous</button><button type="button" disabled={page >= pageCount} onClick={() => setPage((current) => current + 1)} className="rounded-lg border border-slate-300 px-3 py-1.5 disabled:opacity-50">Next</button></div></div>
          </section>
        ) : null}
      </div>
    </div>
  );
};

export default ProductReturn;