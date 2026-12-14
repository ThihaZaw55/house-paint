import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import PageTitle from "../components/ui/PageTitle";
import usePayment from "../hooks/usePayment";
import PaymentService from "../services/payment.service";
import type { CompleteSaleRequest, PaymentSearchResult } from "@/types/payment";

const fieldClassName =
  "h-11 w-full rounded-xl border border-slate-300 px-3 text-sm placeholder:text-slate-500 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-500/30 disabled:cursor-not-allowed disabled:opacity-60";

const PAYMENT_METHODS = [
  { value: "CASH", label: "Cash" },
  { value: "KPAY", label: "KPay" },
  { value: "WAVE", label: "Wave" },
  { value: "AYAPAY", label: "AyaPay" },
  { value: "CBPAY", label: "CBPay" },
  { value: "OTHER", label: "Other" },
];

const formatInvoiceDate = (dateString: string) => {
  const date = new Date(`${dateString}T00:00:00`);
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();

  return `${day}${month}${year}`;
};

const createinvoice = (dateString: string, sequence: number) => {
  return `${String(sequence).padStart(5, "0")}${formatInvoiceDate(dateString)}`;
};

const INVOICE_SEQUENCE_STORAGE_KEY = "house-paint-invoice-sequences";

const getLocalDateString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const loadInvoiceSequences = (): Record<string, number> => {
  try {
    const stored = localStorage.getItem(INVOICE_SEQUENCE_STORAGE_KEY);
    return stored ? JSON.parse(stored) : {};
  } catch {
    return {};
  }
};

export default function Payment() {
  const navigate = useNavigate();
  const { cart, removeFromCart, clearCart } = useCart();
  const { completePayment, isLoading, error, message, setError, setMessage } = usePayment();

  const [saleDate, setSaleDate] = useState(getLocalDateString);
  const [invoiceSequence, setInvoiceSequence] = useState(() => {
    const sequences = loadInvoiceSequences();
    return sequences[getLocalDateString()] ?? 1;
  });
  const [invoice, setInvoice] = useState(() => {
    const today = getLocalDateString();
    const sequences = loadInvoiceSequences();
    return createinvoice(today, sequences[today] ?? 1);
  });
  const [customer, setCustomer] = useState("");
  const [phone, setPhone] = useState("");
  const [discount, setDiscount] = useState(0);
  const [cash, setCash] = useState(0);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState("CASH");
  const [paymentDateFilter, setPaymentDateFilter] = useState("");
  const [invoiceFilter, setInvoiceFilter] = useState("");
  const [customerNameFilter, setCustomerNameFilter] = useState("");
  const [paymentListLoading, setPaymentListLoading] = useState(false);
  const [paymentSearchResults, setPaymentSearchResults] = useState<PaymentSearchResult[]>([]);
  const [isPaymentSearchModalOpen, setIsPaymentSearchModalOpen] = useState(false);

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  // const tax = subtotal * 0.05;
  const total  = subtotal - discount;
  const change = Math.max(cash - total, 0);

  const handleCompletePayment = async () => {
    if (!cart.length) {
      setError("Please add at least one product before completing payment.");
      return;
    }

    if (cash < total) {
      setError("Cash received must be greater than or equal to the total amount.");
      return;
    }

    const payload: CompleteSaleRequest = {
      invoice: invoice|| createinvoice(saleDate || new Date().toISOString().slice(0, 10), invoiceSequence),
      saleDate: saleDate || new Date().toISOString().slice(0, 10),
      paymentDate: saleDate || new Date().toISOString().slice(0, 10),
      customerName: customer.trim() || "Walk-in Customer",
      phone: phone.trim(),
      paymentMethod: selectedPaymentMethod,
       status: "COMPLETED",
       note: phone.trim() ? `Customer phone: ${phone.trim()}` : "Walk-in sale",
      totalAmount: Number(total.toFixed(2)),
      amount: Number(cash.toFixed(2)),
      changeAmount: Number(change.toFixed(2)),
      items: cart.map((item) => ({
        productId: item.id,
        quantity: Number(item.qty),
        costPrice: Number((item.costPrice ?? item.price ?? 0).toFixed(2)),
        salesPrice: Number(item.price.toFixed(2)),
        discountPrice: 0,
      })),
    };
    console.log("Complete Sale Payload:", payload);
    const response = await completePayment(payload);
    const voucherData = response?.data;
    console.log("Complete Sale Response:", voucherData);
    if (response && response.success) {
      const nextSequence = invoiceSequence + 1;
      const updatedSequences = {
        ...loadInvoiceSequences(),
        [saleDate]: nextSequence,
      };

      localStorage.setItem(INVOICE_SEQUENCE_STORAGE_KEY, JSON.stringify(updatedSequences));
      setInvoiceSequence(nextSequence);
      setInvoice(createinvoice(saleDate, nextSequence));
      setCustomer("");
      setPhone("");
      setDiscount(0);
      setCash(0);
      setSelectedPaymentMethod("CASH");
      clearCart();
      setMessage(response.message || "Payment completed successfully.");

      
      // const voucherReference =
      //   response.data?.paymentId?.toString() ||
      //   response.data?.saleId?.toString() ||
      //   response.data?.invoiceUuid ||
      //   payload.invoice ||
      //   "";

      navigate("/voucher", {
        replace: true,
        state: { reference: voucherData },
      });
    }
  };

  const handleSearchPayments = async () => {
    setError(null);
    setPaymentListLoading(true);

    try {
      const response = await PaymentService.search({
        paymentDate: paymentDateFilter || "",
        invoice: invoiceFilter.trim(),
        customerName: customerNameFilter.trim(),
      });
      const data = Array.isArray(response)
        ? response
        : (response?.data ?? []);

        console.log(data, "Payment Search Results");

      setPaymentSearchResults(data);
      setIsPaymentSearchModalOpen(true);
    } catch (searchError: unknown) {
      setPaymentSearchResults([]);
      const axiosError = searchError as { response?: { data?: { message?: string } } };
      setError(axiosError.response?.data?.message || "Failed to search payments.");
      setIsPaymentSearchModalOpen(true);
    } finally {
      setPaymentListLoading(false);
    }
  };

  const clearPaymentFilters = () => {
    setPaymentDateFilter("");
    setInvoiceFilter("");
    setCustomerNameFilter("");
    setPaymentSearchResults([]);
    setIsPaymentSearchModalOpen(false);
    setError(null);
  };

  return (
    <div className="px-4 py-4 md:px-6 lg:px-8">
      <PageTitle title="Payments" />

{/* Filters Section */}
        <section className="rounded-2xl border border-slate-300 shadow-2xl shadow-slate-950/30">
          <div className="px-5 py-5">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <h2 className="text-xl font-bold">Filters</h2>
              <button
                type="button"
                onClick={clearPaymentFilters}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-medium hover:border-slate-700"
              >
                Clear All
              </button>
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-4">
              <label className="space-y-2 text-sm">
                <span className="font-medium">Payment Date</span>
                <input
                  type="date"
                  value={paymentDateFilter}
                  onChange={(event) => setPaymentDateFilter(event.target.value)}
                  className={fieldClassName}
                />
              </label>

              <label className="space-y-2 text-sm">
                <span className="font-medium">Invoice</span>
                <input
                  type="text"
                  value={invoiceFilter}
                  onChange={(event) => setInvoiceFilter(event.target.value)}
                  placeholder="Search invoice"
                  className={fieldClassName}
                />
              </label>

              <label className="space-y-2 text-sm">
                <span className="font-medium">Customer Name</span>
                <input
                  type="text"
                  value={customerNameFilter}
                  onChange={(event) => setCustomerNameFilter(event.target.value)}
                  placeholder="Search customer name"
                  className={fieldClassName}
                />
              </label>

              <div className="flex items-end">
                <button
                  type="button"
                  onClick={handleSearchPayments}
                  disabled={paymentListLoading}
                  className="h-11 w-full rounded-xl bg-blue-500 px-4 text-sm font-semibold text-white shadow-lg shadow-blue-500/20 transition hover:bg-blue-700 disabled:opacity-60"
                >
                  {paymentListLoading ? "Searching..." : "Search Payments"}
                </button>
              </div>
            </div>
          </div>
        </section>

        {isPaymentSearchModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
            onClick={() => setIsPaymentSearchModalOpen(false)}
          >
            <div
              className="max-h-[85vh] w-full max-w-6xl overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
                <div>
                  <h3 className="text-lg font-bold">Payment Search Results</h3>
                  <p className="text-xs text-slate-400">{paymentSearchResults.length} record(s) found</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsPaymentSearchModalOpen(false)}
                  className="rounded-xl border border-slate-700 px-3 py-1.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
                >
                  Close
                </button>
              </div>

              <div className="max-h-[65vh] overflow-auto p-6">
                {error && (
                  <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                    {error}
                  </div>
                )}

                <table className="w-full min-w-[900px] border-collapse text-left text-sm">
                  <thead className="sticky top-0 bg-slate-950 text-xs uppercase tracking-[0.12em] text-slate-400">
                    <tr>
                      <th className="px-4 py-3">Payment Date</th>
                      <th className="px-4 py-3">Invoice</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Item</th>
                      <th className="px-4 py-3">Quantity</th>
                      <th className="px-4 py-3 text-right">Price</th>
                      <th className="px-4 py-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {paymentSearchResults.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                          No payments found for the selected filters.
                        </td>
                      </tr>
                    ) : (
                      paymentSearchResults.map((payment, index) => (
                        <tr key={payment.saleItemId ?? index} className="hover:bg-slate-800/50">
                          <td className="px-4 py-3 whitespace-nowrap">{payment.paymentDate || payment.saleDate || "-"}</td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => {
                                setIsPaymentSearchModalOpen(false);
                                navigate("/voucher", { state: { reference: payment.invoice } });
                              }}
                              className="font-medium text-blue-400 hover:underline"
                            >
                              {payment.invoice || "-"}
                            </button>
                          </td>
                          <td className="px-4 py-3">{payment.customerName || "Walk-in Customer"}</td>
                          <td className="px-4 py-3">{payment.itemName || "-"}</td>
                          <td className="px-4 py-3">{payment.quantity || "-"}</td>
                          <td className="px-4 py-3 text-right font-semibold">{payment.salesPrice || "-"}</td>
                          <td className="px-4 py-3 text-right font-semibold">
                            {(Number(payment.quantity ?? 0) * Number(payment.salesPrice ?? 0)).toFixed(2)} K
                          </td>
                          <td className="px-4 py-3">{payment.status || "-"}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end border-t border-slate-800 px-6 py-4">
                <button
                  type="button"
                  onClick={() => setIsPaymentSearchModalOpen(false)}
                  className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        )}

      <div className="mt-8 grid md:grid-cols-2 gap-8">
        <div className="bg-white p-6 rounded-xl shadow">
          <h2 className="text-xl font-semibold mb-4">Order Items</h2>

          {cart.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-500">
              No items in cart yet.
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.id}
                className="flex justify-between items-center border-b py-2"
              >
                <div>
                  <p className="font-medium">{item.name}</p>
                  <p className="text-sm text-gray-500">Qty: {item.qty}</p>
                </div>

                <div className="flex items-center gap-4">
                  <p>{(item.price * item.qty).toFixed(2)} K</p>

                  <button
                    onClick={() => removeFromCart(item.id)}
                    className="text-red-500 hover:text-red-700 text-sm cursor-pointer "
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )))
          }
        </div>

        <div className="bg-white p-6 rounded-xl shadow space-y-4">
          <h2 className="text-xl font-semibold">Customer Info</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-600">Invoice No</label>
              <input
                type="text"
                placeholder=""
                value={invoice}
                className="w-full border p-2 rounded bg-slate-100"
                readOnly
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-600">Sale Date</label>
              <input
                type="date"
                value={saleDate}
                onChange={(e) => {
                  const nextDate = e.target.value || getLocalDateString();
                  const sequences = loadInvoiceSequences();
                  const nextSequence = sequences[nextDate] ?? 1;

                  setSaleDate(nextDate);
                  setInvoiceSequence(nextSequence);
                  setInvoice(createinvoice(nextDate, nextSequence));
                }}
                className="w-full border p-2 rounded"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
          <input
            type="text"
            placeholder="Customer Name"
            value={customer}
            onChange={(e) => setCustomer(e.target.value)}
            className=" border p-2 rounded"
          />

          <input
            type="text"
            placeholder="Phone Number"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className=" border p-2 rounded"
          />
      </div>
          <hr />

          <div className="space-y-2">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{subtotal.toFixed(2)} K</span>
            </div>

            <div className="flex justify-between items-center">
              <span>Discount</span>
              <input
                type="number"
                value={discount}
                min={0}
                onChange={(e) => setDiscount(Number(e.target.value) || 0)}
                className="border w-50 p-1 rounded text-right"
              />
            </div>

            <div className="flex justify-between font-bold text-lg">
              <span>Total</span>
              <span>{total.toFixed(2)} K</span>
            </div>
          </div>
          <hr />

          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span>Payment Method</span>
              <select
                name="paymentMethod"
                value={selectedPaymentMethod}
                onChange={(e) => setSelectedPaymentMethod(e.target.value)}
                className="h-10 w-50 rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-800 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
              >
                {PAYMENT_METHODS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-between items-center">
              <span>Cash Received</span>
              <input
                type="number"
                value={cash}
                min={0}
                onChange={(e) => setCash(Number(e.target.value) || 0)}
                className="border w-50 p-1 rounded text-right"
              />
            </div>

            <div className="flex justify-between font-semibold text-green-600">
              <span>Change</span>
              <span>{change > 0 ? change.toFixed(2) : "0.00"} K</span>
            </div>
          </div>

          {error && (
            <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}

          {message && (
            <div className="rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
              {message}
            </div>
          )}

          <button
            type="button"
            onClick={handleCompletePayment}
            disabled={isLoading || cart.length === 0}
            className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 cursor-pointer active:bg-blue-500 transition disabled:cursor-not-allowed disabled:bg-blue-300"
          >
            {isLoading ? "Processing..." : "Complete Payment"}
          </button>
        </div>
      </div>
    </div>
  );
}
