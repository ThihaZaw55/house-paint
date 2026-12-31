import type { PaymentSearchResult } from "./payment";

export interface searchReturnProduct {
    paymentDate: string;
    invoice: string;
    customerName: string;
}

export interface InvoiceItem {
  productId: number;
  name: string;
  maxQty: number;
  price: number;
};

export interface InvoiceData {
  saleId: string;
  customerName: string;
  saleDate: string;
  items: InvoiceItem[];
};

export interface getInvoice{
    paymentDate: string;
    invoice: string;
    customerName: string;
    items: getItems[]
}

export interface getItems{
    productName: string;
    unitName: string;
    quantity: number | string;
    salePrice: number | string;
}

export interface requestReturnProduct{
    invoice: string;
    productId: number;
    returnQuantity: number;
    returnPrice: number;
}

export interface ReturnRecord {
    invoice: string;
    customerName: string;
    refundAmount: number;
  returnProducts: ProductReturnItemRequest[];
}

export interface ProductReturnItemRequest {
  productId: number;
  returnQuantity: number;
  salePrice: number;
}

export interface getReturnProduct {
  invoice: string;
  customerName: string;
  refundAmount: number;
  returnProducts: ReturnProductItem[];
};

export interface ReturnProductItem{
    productName: string;
    returnQuantity: number;
    returnPrice: number;
}

export interface getReturnProductResponse {
  invoice: string;
  customerName: string;
  refundAmount: number;
  returnProducts: ReturnProductItem[];
};

export interface InvoiceGroup  {
  invoice: string;
  customerName: string;
  saleDate: string;
  items: PaymentSearchResult[];
};