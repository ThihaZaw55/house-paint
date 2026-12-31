import { useCallback, useState } from "react";
import ErrorPopup from "../components/ui/ErrorPopup";
import SuccessPopup from "../components/ui/SuccessPopup";
import usePurchase from "@/hooks/usePurchase";
import type { CreatePurchase, PurchaseItemTable, PurchaseSearch } from "@/types/purchase";
import PageTitle from "@/components/ui/PageTitle";
import { ChevronLeft, ChevronRight, Plus, SquarePen, Trash } from "lucide-react";
import { useNavigate } from "react-router-dom";

const PAGE_SIZE = 10;

const fieldClassName =
  "h-11 w-full rounded-xl border border-slate-500 px-3 text-sm placeholder:text-slate-500 outline-none transition focus:border-blue-400  focus:ring-2 focus:ring-blue-500/30 disabled:cursor-not-allowed disabled:opacity-60";

//const today = () => new Date().toISOString().slice(0, 10);

export default function PurchasePage() {
  const navigate = useNavigate();

  const {
    purchases,
    fetchPurchases,
    fetchPurchaseById,
    search,
    searchResults = [],
    isLoading: purchaseListLoading,
    error: purchaseError,
    deletePurchase,
    updatePurchase,
  } = usePurchase();

  //const [supplierName, setSupplierName] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [supplierFilter, setSupplierFilter] = useState("");
  const [purchaseIdFilter, setpurchaseIdFilter] = useState("");
 // const [cart, setCart] = useState<PurchaseCartItem[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [editingPurchaseItem, setEditingPurchaseItem] = useState<PurchaseItemTable | null>(null);
  const [itemQuantity, setItemQuantity] = useState("");
  const [itemCostPrice, setItemCostPrice] = useState("");
  const [itemSalePrice, setItemSalePrice] = useState("");
  const displayedPurchases = hasSearched ? [] : purchases;
  const displayedSearchResults = hasSearched ? searchResults : [];
  const displayedRowCount = hasSearched ? displayedSearchResults.length : displayedPurchases.length;
  const totalPages = Math.max(1, Math.ceil(displayedRowCount / PAGE_SIZE));
  const page = Math.min(currentPage, totalPages);
  const pageResults = displayedSearchResults.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const pagePurchases = displayedPurchases.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const firstVisibleRow = displayedRowCount === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const lastVisibleRow = Math.min(page * PAGE_SIZE, displayedRowCount);

  const handleEdit = (purchaseId: number) => {
    navigate(`/purchaseAddNew/${purchaseId}`);
  };

  const handleDelete = async (purchaseId: number) => {
    if (!window.confirm("Are you sure you want to delete this purchase?")) return;
    const deleted = await deletePurchase(purchaseId);
    if (deleted) setMessage("Purchase deleted successfully.");
  };

  const getPurchaseIdForSearchResult = (purchaseItemId?: number) => {
    if (purchaseItemId === undefined) return undefined;
    return purchases.find((purchase) =>
      purchase.purchaseItems?.some((item) => Number(item.purchaseItemId) === Number(purchaseItemId)),
    )?.purchaseId;
  };

  const getPurchaseForItem = async (item: PurchaseItemTable) => {
    const purchaseId = item.purchaseId ?? getPurchaseIdForSearchResult(item.purchaseItemId);
    if (purchaseId === undefined || !Number.isFinite(Number(purchaseId))) return null;

    const cachedPurchase = purchases.find((purchase) => Number(purchase.purchaseId) === Number(purchaseId));
    if (cachedPurchase?.purchaseItems?.length) return cachedPurchase;

    return await fetchPurchaseById(Number(purchaseId));
  };

  const refreshCurrentResults = async () => {
    if (hasSearched) {
      await search({
        purchaseDate: dateFilter || "",
        supplierName: supplierFilter.trim(),
        purchaseId: purchaseIdFilter.trim(),
      });
      return;
    }
    await fetchPurchases();
  };

  const savePurchaseItem = async () => {
    if (!editingPurchaseItem) return;

    const purchase = await getPurchaseForItem(editingPurchaseItem);
    if (!purchase?.purchaseItems) {
      setError("Could not find the purchase containing this item.");
      return;
    }

    const quantity = Number(itemQuantity);
    const costPrice = Number(itemCostPrice);
    const salePrice = Number(itemSalePrice);
    if (!Number.isFinite(quantity) || quantity <= 0 || !Number.isFinite(costPrice) || costPrice < 0 || !Number.isFinite(salePrice) || salePrice < 0) {
      setError("Enter a quantity greater than zero and valid non-negative prices.");
      return;
    }

    const updatedItems = purchase.purchaseItems.map((item) => ({
      productId: item.productId,
      buyQuantity: Number(item.purchaseItemId) === Number(editingPurchaseItem.purchaseItemId) ? quantity : item.buyQuantity,
      costPrice: Number(item.purchaseItemId) === Number(editingPurchaseItem.purchaseItemId) ? costPrice : item.costPrice,
      salePrice: Number(item.purchaseItemId) === Number(editingPurchaseItem.purchaseItemId) ? salePrice : item.salePrice,
    }));
    const payload: CreatePurchase = {
      supplierName: purchase.supplierName,
      purchaseDate: purchase.purchaseDate,
      purchaseItems: updatedItems,
      totalCost: updatedItems.reduce((sum, item) => sum + Number(item.buyQuantity) * Number(item.costPrice), 0),
    };

    const updated = await updatePurchase(purchase.purchaseId, payload);
    if (updated) {
      setEditingPurchaseItem(null);
      setMessage("Purchase item updated successfully.");
      await refreshCurrentResults();
    }
  };

  const deletePurchaseItem = async (item: PurchaseItemTable) => {
    if (!item.purchaseItemId) {
      setError("This purchase item has no item ID, so it cannot be deleted.");
      return;
    }
    if (!window.confirm("Are you sure you want to delete this purchase item?")) return;

    const purchase = await getPurchaseForItem(item);
    if (!purchase?.purchaseItems) {
      setError("Could not find the purchase containing this item.");
      return;
    }

    const remainingItems = purchase.purchaseItems
      .filter((purchaseItem) => Number(purchaseItem.purchaseItemId) !== Number(item.purchaseItemId))
      .map(({ productId, buyQuantity, costPrice, salePrice }) => ({ productId, buyQuantity, costPrice, salePrice }));
    const payload: CreatePurchase = {
      supplierName: purchase.supplierName,
      purchaseDate: purchase.purchaseDate,
      purchaseItems: remainingItems,
      totalCost: remainingItems.reduce((sum, purchaseItem) => sum + Number(purchaseItem.buyQuantity) * Number(purchaseItem.costPrice), 0),
    };

    const updated = await updatePurchase(purchase.purchaseId, payload);
    if (updated) {
      setMessage("Purchase item deleted successfully.");
      await refreshCurrentResults();
    }
  };

  const handleSearchPurchase = useCallback(async () => {
    setError(null);
    setCurrentPage(1);

    const hasFilters = Boolean(
      dateFilter || supplierFilter.trim() || purchaseIdFilter.trim(),
    );

    if (!hasFilters) {
      setHasSearched(false);
      await fetchPurchases();
      return;
    }

    const payload: PurchaseSearch = {
      purchaseDate: dateFilter || "",
      supplierName: supplierFilter.trim() || "",
      purchaseId: purchaseIdFilter.trim() || "",
    };

    await search(payload);
    setHasSearched(true);
  }, [dateFilter, supplierFilter, purchaseIdFilter, fetchPurchases, search, setCurrentPage]);

  return (
    <main className="min-h-screen px-4 py-4 md:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-4">
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
  <PageTitle title="Purchases" />
  <button
    type="button"
    onClick={() => navigate('/purchaseAddNew')}
    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
  >
    <Plus className="h-4 w-4 shrink-0" />
    <span>Add Purchase</span>
  </button>
</div>

        <ErrorPopup
          error={error ?? purchaseError}
          setError={(nextValue) => {
            setError(nextValue);
          }}
        />
        <SuccessPopup message={message} setMessage={setMessage} />

        {/* Filters Section */}
        <section className="rounded-2xl border border-slate-300">
          <div className="px-5 py-5">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="text-xl font-bold">Filters</h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDateFilter("");
                  setSupplierFilter("");
                  setpurchaseIdFilter("");
                  setHasSearched(false);
                  setCurrentPage(1);
                }}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-medium hover:border-slate-700"
              >
                Clear All
              </button>
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-4">
              <label className="space-y-2 text-sm">
                <span className="font-medium">Date</span>
                <input
                  type="date"
                  value={dateFilter}
                  onChange={(event) => setDateFilter(event.target.value)}
                  className={fieldClassName}
                />
              </label>

              <label className="space-y-2 text-sm">
                <span className="font-medium">Supplier Name</span>
                <input
                  type="text"
                  value={supplierFilter}
                  onChange={(event) => setSupplierFilter(event.target.value)}
                  placeholder="Search supplier"
                  className={fieldClassName}
                />
              </label>

              <label className="space-y-2 text-sm">
                <span className="font-medium">Purchase ID</span>
                <input
                  type="text"
                  value={purchaseIdFilter}
                  onChange={(event) => setpurchaseIdFilter(event.target.value)}
                  placeholder="Search Purchase ID"
                  className={fieldClassName}
                />
              </label>

              <div className="flex items-end xl:col-span-1">
                <button
                  type="button"
                  onClick={handleSearchPurchase}
                  disabled={purchaseListLoading}
                  className="h-11 w-full rounded-xl bg-blue-500 px-4 text-sm font-semibold text-white shadow-lg shadow-blue-500/20 transition hover:bg-blue-700 disabled:opacity-60"
                >
                  {purchaseListLoading ? "Searching..." : "Search Purchases"}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Purchase Records Section */}
        <section className="overflow-hidden rounded-2xl border border-slate-300">
          <div className="flex flex-col gap-2 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-xl font-bold">{hasSearched ? "Purchase Search Results" : "All Purchases"}</h2>
            <p className="text-sm text-slate-500">{displayedRowCount} record(s)</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600 uppercase tracking-[0.12em]">
                <tr>
                  {hasSearched ? (
                    <>
                      <th className="px-4 py-3 font-semibold">Date</th>
                      <th className="px-4 py-3 font-semibold">Item</th>
                      <th className="px-4 py-3 font-semibold">Unit</th>
                      <th className="px-4 py-3 text-right font-semibold">Qty</th>
                      <th className="px-4 py-3 text-right font-semibold">Cost</th>
                      <th className="px-4 py-3 text-right font-semibold">Sale</th>
                      <th className="px-4 py-3 text-center font-semibold">Actions</th>
                    </>
                  ) : (
                    <>
                      <th className="px-4 py-3 font-semibold">Purchase ID</th>
                      <th className="px-4 py-3 font-semibold">Date</th>
                      <th className="px-4 py-3 font-semibold">Supplier</th>
                      <th className="px-4 py-3 text-right font-semibold">Total Cost</th>
                      <th className="px-4 py-3 text-center font-semibold">Actions</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                {purchaseListLoading ? (
                  <tr>
                    <td colSpan={hasSearched ? 7 : 5} className="px-4 py-10 text-center text-slate-400">
                      {hasSearched ? "Searching purchases..." : "Loading purchases..."}
                    </td>
                  </tr>
                ) : displayedRowCount === 0 ? (
                  <tr>
                    <td colSpan={hasSearched ? 7 : 5} className="px-4 py-10 text-center text-slate-400">
                      {hasSearched ? "No purchase items found for the selected filters." : "No purchases found."}
                    </td>
                  </tr>
                ) : hasSearched ? (
                  pageResults.map((item, index) => {
                    return (
                      <tr
                        key={item.purchaseItemId ?? `${item.itemName}-${item.purchaseDate}-${index}`}
                        className="transition-colors hover:bg-slate-50"
                      >
                        <td className="whitespace-nowrap px-4 py-3">{item.purchaseDate || "—"}</td>
                        <td className="px-4 py-3 font-medium">{item.itemName}</td>
                        <td className="px-4 py-3">{item.unitName}</td>
                        <td className="px-4 py-3 text-right">{item.buyQuantity}</td>
                        <td className="px-4 py-3 text-right">{Number(item.costPrice).toLocaleString()} Ks</td>
                        <td className="px-4 py-3 text-right">{Number(item.salePrice).toLocaleString()} Ks</td>
                        <td className="px-4 py-3 text-center">
                          <div className="flex justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPurchaseItem(item);
                                setItemQuantity(String(item.buyQuantity));
                                setItemCostPrice(String(item.costPrice));
                                setItemSalePrice(String(item.salePrice));
                                setError(null);
                              }}
                              // disabled={!item.purchaseItemId}
                              title={!item.purchaseItemId ? "Purchase item ID is unavailable" : "Edit purchase item"}
                              aria-label={`Edit purchase item ${item.purchaseItemId ?? ""}`}
                              className="rounded-md px-2 py-1.5 text-xs font-medium text-blue-600 transition-colors hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <SquarePen className="mr-1 inline h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void deletePurchaseItem(item)}
                              // disabled={!item.purchaseItemId || purchaseListLoading}
                              title={!item.purchaseItemId ? "Purchase item ID is unavailable" : "Delete purchase item"}
                              aria-label={`Delete purchase item ${item.purchaseItemId ?? ""}`}
                              className="rounded-md px-2 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <Trash className="mr-1 inline h-4 w-4" />
                              
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  pagePurchases.map((purchase) => (
                    <tr key={purchase.purchaseId} className="transition-colors hover:bg-slate-50">
                      <td className="px-4 py-3">{purchase.purchaseId}</td>
                      <td className="whitespace-nowrap px-4 py-3">{purchase.purchaseDate}</td>
                      <td className="px-4 py-3">{purchase.supplierName}</td>
                      <td className="px-4 py-3 text-right">{Number(purchase.totalCost).toLocaleString()} Ks</td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleEdit(purchase.purchaseId)}
                            className="rounded-md px-2 py-1.5 text-xs font-medium text-blue-600 transition-colors hover:bg-blue-50"
                          >
                            <SquarePen className="w-4 h-4 mr-1" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(purchase.purchaseId)}
                            disabled={purchaseListLoading}
                            className="rounded-md px-2 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Trash className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {!purchaseListLoading && displayedRowCount > 0 && (
            <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row">
              <p className="text-sm text-slate-500">
                Showing {firstVisibleRow}–{lastVisibleRow} of {displayedRowCount} records
              </p>
              <nav aria-label="Purchase records pagination" className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCurrentPage(page - 1)}
                  disabled={page <= 1}
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>
                <span className="min-w-20 text-center text-sm font-medium text-slate-600">
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setCurrentPage(page + 1)}
                  disabled={page >= totalPages}
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </nav>
            </div>
          )}
        </section>
      </div>
      {editingPurchaseItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="presentation">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-purchase-item-title"
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
          >
            <h2 id="edit-purchase-item-title" className="text-xl font-bold text-slate-900">Edit Purchase Item</h2>
            <p className="mt-1 text-sm text-slate-500">{editingPurchaseItem.itemName} · {editingPurchaseItem.unitName}</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <label className="space-y-1.5 text-sm font-medium">
                Quantity
                <input type="number" min="1" step="1" value={itemQuantity} onChange={(event) => setItemQuantity(event.target.value)} className={fieldClassName} />
              </label>
              <label className="space-y-1.5 text-sm font-medium">
                Cost Price
                <input type="number" min="0" step="0.01" value={itemCostPrice} onChange={(event) => setItemCostPrice(event.target.value)} className={fieldClassName} />
              </label>
              <label className="space-y-1.5 text-sm font-medium">
                Sale Price
                <input type="number" min="0" step="0.01" value={itemSalePrice} onChange={(event) => setItemSalePrice(event.target.value)} className={fieldClassName} />
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setEditingPurchaseItem(null)} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                Cancel
              </button>
              <button type="button" onClick={() => void savePurchaseItem()} disabled={purchaseListLoading} className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
                Save Item
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}