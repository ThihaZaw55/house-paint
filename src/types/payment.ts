export interface CheckoutSaleItemRequest {
  productId: number;
  quantity: number;
  costPrice: number;
  salesPrice: number;
}

export interface CompleteSaleRequest {
  invoice?: string;
  saleDate?: string;
  paymentDate?: string;
  customerName: string;
  phone?: string;
  paymentMethod: string;
  status: string;
  note?: string;
  discountPrice: number,
  amount: number;
  changeAmount: number;
  items: CheckoutSaleItemRequest[];
}

export interface CompleteSaleResponse {
  saleId?: string | number;
  paymentId?: string | number;
  invoiceUuid?: string;
  changeAmount?: number;
}

export interface PaymentMethod {
  paymentMethodID: string | number;
  pyamentMethod: string
}

export interface VoucherItemResponse {
  productId: number;
  itemName: string;
  unitName: string;
  quantity: number;
  salesPrice: number;
  discountPrice: number;
}

export interface VoucherResponse {
  paymentId: number;
  saleId: string;
  invoice: string;
  customerName: string;
  phone: string;
  saleDate: string;
  paymentDate: string;
  paymentMethod: string;
  status: string;
  amountPaid: number;
  changeAmount: number;
  note: string;
  items: VoucherItemResponse[];
}

export interface PaymentSearchRequest {
  paymentDate?: string;
  invoice?: string;
  customerName?: string;
}

export interface PaymentSearchResult {
  saleId?: string | number;
  saleItemId?: string | number;
  productId?: number;
  invoice?: string;
  paymentId?: string | number;
  paymentDate?: string;
  customerName?: string;
  phone?: string;
  saleDate?: string;
  paymentMethod?: string;
  status?: string;
  amountPaid?: number;
  itemName?: string,
	quantity?: number,
	salesPrice?: number
}