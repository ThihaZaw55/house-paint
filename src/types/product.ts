export interface Product {
  productId: number;
  itemId: string;
  unitId: string;
  category: string;
  stockQuantity: number | string;
  costPrice: number | string;
  salePrice: number | string;
  description: string;
  createdDate: string;
  imagePath?: string;
}

export interface GetProduct {
  productId: number;
  itemId: string;
  itemName: string;
  unitId: string;
  unitName: string;
  category: string;
  stockQuantity: number | string;
  costPrice: number | string;
  salePrice: number | string;
  description: string;
  createdDate: string;
  imagePath?: string;
}

export interface CreateProduct {
  itemId: string;
  unitId: string;
  category: string;
  stockQuantity: number | string;
  costPrice: number | string;
  salePrice: number | string;
  description: string;
  createdDate: string;
  imagePath?: string;
}

export interface ProductCard {
  ProductId: number;
  itemName: string;
  unitName: string;
  category: string;
  quantity: number | string;
  costPrice: number | string;
  salePrice: number | string;
  description: string;
  createdDate: string;
  imagePath?: string;
}

export interface UpdateProduct {
  productId: number;
  item: string;
  unit: string;
  category: string;
  quantity: number | string;
  costPrice: number | string;
  salePrice: number | string;
  description: string;
  createdDate: string;
  imagePath?: string;
}

export interface PaintItemOption {
  id: number;
  item: string;
}

export interface PaintUnitOption {
  id: number;
  unit: string;
}

export interface StoredImageData {
  name: string;
  dataUrl: string;
}

export const STORAGE_KEYS = {
  PRODUCTS: "products",
  PAINT_ITEMS: "paint_items",
  PAINT_UNITS: "paint_units",
} as const;