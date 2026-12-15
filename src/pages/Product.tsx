import React, { useState, useEffect, useRef} from "react";
import PageTitle from "../components/ui/PageTitle";
import useItem from "../hooks/useItem";
import { useUnits } from "../hooks/useUnit";
import type {
  Product,
  StoredImageData,
} from "../types/product";
import useProduct from "@/hooks/useProduct";
import ErrorPopup from "../components/ui/ErrorPopup";
import SuccessPopup from "../components/ui/SuccessPopup";
import { useNavigate } from "react-router-dom";

// 1. Value များအားလုံးကို null / undefined မဟုတ်ဘဲ Empty String သို့မဟုတ် 0 ဖြင့် စတင်ပေးပါ
const INITIAL_FORM_STATE: Product = {
  productId: 0,
  itemId: "",
  unitId: "",
  category: "",
  stockQuantity: "",
  costPrice: "",
  salePrice: "",
  description: "",
  createdDate: "",
  imagePath: "",
};

const ProductComponent: React.FC = () => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const navigate = useNavigate();
  const {
    products,
    isLoading,
    error,
    setError,
    message,
    setMessage,
    fetchProducts,
    deleteProduct,
  } = useProduct();

  const { items, loading: itemLoading } = useItem();
  const { units, loading: unitLoading } = useUnits();
  
 // const paintOptions = items.map((item) => ({ id: item.itemId, item: item.itemName }));
 // const unitOptions = units.map((unit) => ({ id: unit.unitId, unit: unit.unitName }));
  
  //const [products, setproducts] = useState<Product[]>([]);
  //const [isLoading, setIsLoading] = useState<boolean>(true);

  const [form, setForm] = useState<Product>(INITIAL_FORM_STATE);
  const [isEditing, setIsEditing] = useState(false);

  const [image, setImage] = useState<StoredImageData | null>(null);
  const [tempFile, setTempFile] = useState<File | null>(null);

const BASE_URL = import.meta.env.VITE_API_URL_IMAGE || "http://localhost:8080";

  useEffect(() => {
    fetchProducts();
  }, []);

  // const handleChange = (
  //   e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  // ) => {
  //   const { name, value, type } = e.target;
  //   if (type === "number") {
  //     setForm((prev) => ({
  //       ...prev,
  //       [name]: value === "" ? "" : Number(value),
  //     }));
  //     return;
  //   }
  //   setForm((prev) => ({ ...prev, [name]: value }));
  // };

  const handleNew = () => {
    setForm(INITIAL_FORM_STATE);
    setImage(null);
    setTempFile(null);
    setIsEditing(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // 2. handleEdit တွင် DB မှ null / undefined ပါလာပါက empty string ("") သို့ မဖြစ်မနေ ပြောင်းပေးပါ
  const handleEdit = (item: Product) => {
    setForm({
      productId: item.productId ?? 0,
      itemId: item.itemId ?? "",
      unitId: item.unitId ?? "",
      category: item.category ?? "",
      stockQuantity: item.stockQuantity ?? "",
      costPrice: item.costPrice ?? "",
      salePrice: item.salePrice ?? "",
      description: item.description ?? "",
      createdDate: item.createdDate ?? "",
      imagePath: item.imagePath ?? "",
    });
    setIsEditing(true);
    if (item.imagePath) {
      setImage({ name: item.imagePath, dataUrl: "" });
    } else {
      setImage(null);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this product?")) return;

    const success = await deleteProduct(id);
    if (success && isEditing) {
      handleNew();
    }
  };

  const isTableLoading = isLoading || itemLoading || unitLoading;
  const totalProducts = products.length;
  const lowStockProducts = products.filter(
    (item) => Number(item.stockQuantity ?? 0) <= 10
  ).length;
  const inventoryValue = products.reduce((sum, item) => {
    const stock = Number(item.stockQuantity ?? 0);
    const cost = Number(item.costPrice ?? 0);
    return sum + stock * cost;
  }, 0);

  return (
    <div className="min-h-screen px-4 py-4 md:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="">
            <PageTitle title="Products"/>
          </div>

          <div> 
              <button
                type="button"
                onClick={() => navigate('/productAddNew')}
                className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
              >
                 Add Product
              </button>
          </div>

         
        </div>

        <ErrorPopup error={error} setError={setError} />
        <SuccessPopup message={message} setMessage={setMessage} />

      
        <div className="overflow-hidden rounded-[30px] border border-slate-200 bg-white shadow-[0_12px_30px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-4">
            
             <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-2xl border border-slate-200 bg-white px-3.5 py-2 shadow-sm">
              <p className="text-[11px] uppercase tracking-[0.2em] text-slate-400">Total</p>
              <p className="mt-1 text-lg font-bold text-slate-800">{totalProducts}</p>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2 shadow-sm">
              <p className="text-[11px] uppercase tracking-[0.2em] text-amber-600">Low stock</p>
              <p className="mt-1 text-lg font-bold text-amber-700">{lowStockProducts}</p>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 shadow-sm">
              <p className="text-[11px] uppercase tracking-[0.2em] text-emerald-600">Inventory</p>
              <p className="mt-1 text-lg font-bold text-emerald-700">{inventoryValue.toLocaleString()} Ks</p>
            </div>
          </div>
           
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 uppercase tracking-[0.12em]">
                  <th className="p-3 text-center text-[11px] font-semibold">ID</th>
                  <th className="p-3 text-[11px] font-semibold">Image</th>
                  <th className="p-3 text-[11px] font-semibold">Item</th>
                  <th className="p-3 text-[11px] font-semibold">Unit</th>
                  <th className="p-3 text-[11px] font-semibold">Qty</th>
                  <th className="p-3 text-[11px] font-semibold">Cost</th>
                  <th className="p-3 text-[11px] font-semibold">Sale</th>
                  <th className="p-3 text-[11px] font-semibold">Description</th>
                  <th className="p-3 text-center text-[11px] font-semibold">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200 text-slate-700">
                {isTableLoading && products.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-slate-400">
                      Loading products...
                    </td>
                  </tr>
                ) : products.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-slate-400">
                      No products added yet.
                    </td>
                  </tr>
                ) : (
                  products.map((item) => {
                    const row = item as Product & { itemName?: string; unitName?: string };
                    const stock = Number(item.stockQuantity ?? 0);
                    const hasLowStock = stock <= 10;

                    return (
                      <tr key={item.productId} className="transition-colors hover:bg-slate-50">
                        <td className="p-3 text-center text-slate-500">{item.productId}</td>
                        <td className="p-3">
                          {item.imagePath ? (
                            <img
                              className="h-14 w-14 rounded-xl object-cover ring-1 ring-slate-200"
                              src={item.imagePath.startsWith("http") ? item.imagePath : `${BASE_URL}${item.imagePath}`}
                              alt={item.imagePath.split("/").pop() || "Product image"}
                              onError={(event) => {
                                event.currentTarget.style.display = "none";
                                (event.currentTarget.nextElementSibling as HTMLElement | null)?.classList.remove("hidden");
                              }}
                            />
                          ) : null}
                          <div className={`flex h-14 w-14 items-center justify-center rounded-xl bg-slate-100 text-xs font-medium text-slate-500 ${item.imagePath ? "hidden" : ""}`}>
                            No image
                          </div>
                        </td>
                        <td className="p-3 font-medium text-slate-800">{row.itemName ?? item.itemId}</td>
                        <td className="p-3 text-slate-600">{row.unitName ?? item.unitId}</td>
                        <td className="p-3">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                              hasLowStock
                                ? "bg-amber-100 text-amber-700"
                                : "bg-emerald-100 text-emerald-700"
                            }`}
                          >
                            {stock}
                          </span>
                        </td>
                        <td className="p-3 text-slate-600">{item.costPrice} Ks</td>
                        <td className="p-3 text-slate-600">{item.salePrice} Ks</td>
                        <td className="p-3 text-slate-600">{item.description || "—"}</td>
                        <td className="p-3 text-center">
                          <div className="flex justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleEdit(item)}
                              className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-amber-600"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(item.productId)}
                              className="rounded-lg bg-red-500 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-red-600"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductComponent;