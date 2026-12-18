import React, { useState, useEffect, useRef, type ChangeEvent } from "react";
import PageTitle from "../components/ui/PageTitle";
import Input from "../components/forms/Input";
import useItem from "../hooks/useItem";
import { useUnits } from "../hooks/useUnit";
import type {
  Product,
  StoredImageData,
} from "../types/product";
import InputPrice from "../components/ui/InputPrice";
import useProduct from "@/hooks/useProduct";
import ErrorPopup from "../components/ui/ErrorPopup";
import SuccessPopup from "../components/ui/SuccessPopup";
import {useNavigate, useParams } from "react-router-dom";
import { ArrowLeftToLine } from "lucide-react";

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
  const {id} = useParams();

  const {
    error,
    setError,
    message,
    setMessage,
    product,
    fetchProductById,
    saveProduct,
    updateProduct,
  } = useProduct();

  const { items } = useItem();
   const { units } = useUnits();
  
  const paintOptions = items.map((item) => ({ id: item.itemId, item: item.itemName }));
  const unitOptions  = units.map((unit) => ({ id: unit.unitId, unit: unit.unitName }));
  
  //const [product, setproduct] = useState<GetProduct>();
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const [form, setForm] = useState<Product>(INITIAL_FORM_STATE);
  const [isEditing, setIsEditing] = useState(false);

  const [image, setImage] = useState<StoredImageData | null>(null);
  const [tempFile, setTempFile] = useState<File | null>(null);

const BASE_URL = import.meta.env.VITE_API_URL_IMAGE || "http://localhost:8080";


useEffect(() => {
  if (!id) {
    setIsLoading(false);
    return;
  }

  setIsLoading(true);
  let active = true;

  void (async () => {
  
    await fetchProductById(Number(id));
 
    if (active) {
      setIsLoading(false);
    }
  })();
  
  return () => {
    active = false;
  };
}, [id, fetchProductById]);

useEffect(() => {
  if (!id || !product) return;
console.log("Fetched product:", product);
  const productData = product as typeof product & {
    item?: { itemId?: string | number };
    unit?: { unitId?: string | number };
    salesPrice?: string | number;
    imageUrl?: string;
  };
  const responseProductId = Number(productData.productId);
  if (Number.isFinite(responseProductId) && responseProductId !== Number(id)) return;

  const itemId = productData.itemId ?? productData.item?.itemId ?? "";
  const unitId = productData.unitId ?? productData.unit?.unitId ?? "";
  const imagePath = productData.imagePath ?? productData.imageUrl ?? "";
  setForm({
    ...INITIAL_FORM_STATE,
    ...productData,
    productId: Number(productData.productId ?? id),
    itemId: itemId === "" ? "" : String(itemId),
    unitId: unitId === "" ? "" : String(unitId),
    stockQuantity: productData.stockQuantity ?? "",
    costPrice: productData.costPrice ?? "",
    salePrice: productData.salePrice ?? productData.salesPrice ?? "",
    description: productData.description ?? "",
    imagePath,
  });
  setIsEditing(true);
  setImage(
    imagePath
      ? { name: imagePath.split("/").pop() || "Product image", dataUrl: "" }
      : null
  );
}, [product, id]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, id: inputId, value, type } = e.target;
    const field = name || inputId;
    if (!field) return;

    if (type === "number") {
      setForm((prev) => ({
        ...prev,
        [field]: value === "" ? "" : Number(value),
      }));
      return;
    }
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleNew = () => {
    setForm(INITIAL_FORM_STATE);
    setImage(null);
    setTempFile(null);
    setIsEditing(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSave = async () => {
    setIsLoading(true);
    if(form.itemId === "0" || form.itemId === "" ) {
      setIsLoading(false);
      setError("Select Item");
      return;
    }

    if(form.unitId === "0" || form.unitId === "" ) {
      setIsLoading(false);
      setError("Select Unit");
      return;
    }
  try{
    const payload = {
    itemId: String(form.itemId),
    unitId: String(form.unitId),
    category: form.category,
    stockQuantity: Number(form.stockQuantity),
    costPrice: Number(form.costPrice),
    salePrice: Number(form.salePrice),
    description: form.description || "",
    createdDate: form.createdDate || new Date().toISOString(),
    imagePath: form.imagePath || "",
  };

  const success = id
    ? await updateProduct(Number(id), payload, tempFile)
    : await saveProduct(payload, tempFile);
    if (success) {
      handleNew();
      navigate("/product");
    }
  
    }catch (error) {
      console.error("Error saving product:", error);
      setError("Failed to save product. Please try again.");
      //navigate("/productAddNew");
    } finally {
      setIsLoading(false);
    }
  };

  const handleChooseImageClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select a valid image file.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (!dataUrl) return;

      setTempFile(file);
      setImage({
        name: file.name,
        dataUrl: dataUrl,
      });
      setForm((prev) => ({ ...prev, imagePath: file.name }));
    };
    reader.readAsDataURL(file);
  };

  const handleClearImage = () => {
    setImage(null);
    setTempFile(null);
    setForm((prev) => ({ ...prev, imagePath: "" }));
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="min-h-screen px-4 py-4 md:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-4">
         <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            
                <PageTitle title={isEditing ? `Edit Product` : `Add New Product`}/>
            
                <button
            type="button"
            onClick={() => navigate('/product')}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
          >
            <ArrowLeftToLine className="h-4 w-4 shrink-0" />
            <span>Back to Product</span>
          </button>
          
       </div>
        <ErrorPopup error={error} setError={setError} />
        <SuccessPopup message={message} setMessage={setMessage} />

        <div className="rounded-[30px] border border-slate-200 bg-white p-5 shadow-[0_12px_30px_rgba(15,23,42,0.06)] md:p-6">

          <form onSubmit={(e) => e.preventDefault()} className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <label className="space-y-2 text-sm text-slate-700">
              <span className="font-medium">Paint Item</span>
              <select
                name="itemId"
                value={form.itemId ?? ""}
                onChange={handleChange}
                disabled={isEditing}
                className="h-12 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-800 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
              >
                <option value="">Select an item</option>
                {paintOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.item}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-2 text-sm text-slate-700">
              <span className="font-medium">Unit</span>
              <select
                name="unitId"
                value={form.unitId ?? ""}
                onChange={handleChange}
                disabled={isEditing}
                className="h-12 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-800 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
              >
                <option value="">Select a unit</option>
                {unitOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.unit}
                  </option>
                ))}
              </select>
            </label>

            <div className="md:col-span-2 xl:col-span-2">
              <Input
                label="Description"
                name="description"
                type="text"
                value={form.description ?? ""}
                onChange={handleChange}
                placeholder="Short description or finish detail"
              />
            </div>

            <InputPrice
              label="Sale Price"
              name="salePrice"
              type="number"
              value={form.salePrice ?? ""}
              onChange={handleChange}
              placeholder="Sale Price"
            />

            <div className="md:col-span-2 xl:col-span-4">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/*"
                className="hidden"
              />

              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-100 text-lg">🖼️</div>
                    <div>
                      <p className="text-sm font-semibold text-slate-700">Product image</p>
                      <p className="text-xs text-slate-500">Upload a product shot for catalog display</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleChooseImageClick}
                      className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-500"
                    >
                      Choose image
                    </button>
                    {image && (
                      <button
                        type="button"
                        onClick={handleClearImage}
                        className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-100"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                {image ? (
                  <div className="mt-4 grid gap-4 md:grid-cols-[180px_1fr]">
                    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
                      <img
                        className="h-28 w-full rounded-xl object-cover"
                        src={image.dataUrl || `${BASE_URL}${form.imagePath}`}
                        alt={image.name}
                        onError={(event) => {
                          event.currentTarget.src = "https://placehold.co/500x500/f1f5f9/64748b?text=No+Image";
                        }}
                      />
                    </div>

                    <div className="flex h-full flex-col justify-center rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-400">Selected file</p>
                      <p className="mt-2 text-base font-semibold text-slate-700">{image.name}</p>
                      <p className="mt-1 text-sm text-slate-500">
                        {tempFile ? `${(tempFile.size / 1024).toFixed(0)} KB` : "Stored product asset"}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 flex min-h-30 items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white text-sm text-slate-400">
                    No image selected yet
                  </div>
                )}
              </div>
            </div>

            
          <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleNew}
                className="rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-200"
              >
                New
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
              >
                {isLoading ? "Loading..." : (isEditing ? "Edit product" : "Save product")}
              </button>
            </div>
          </div>

          </form>

        </div>

      </div>
    </div>
  );
};

export default ProductComponent;