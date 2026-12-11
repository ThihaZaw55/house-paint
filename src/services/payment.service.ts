import type { CompleteSaleRequest, CompleteSaleResponse, VoucherResponse, PaymentSearchRequest, PaymentSearchResult } from "@/types/payment";
import api from "./api";
import type { ApiResponse } from "./apiResponse";

export const PaymentService = {
  completeSale: async (
    payload: CompleteSaleRequest
  ): Promise<ApiResponse<CompleteSaleResponse>> => {
    const response = await api.post<ApiResponse<CompleteSaleResponse>>(
      "/payments",
      payload
    );

    return response.data;
  },

  getVoucher: async (reference: string): Promise<ApiResponse<VoucherResponse> | VoucherResponse> => {
    const response = await api.get<ApiResponse<VoucherResponse> | VoucherResponse>(
      `/payments/voucher/${encodeURIComponent(reference)}`
    );

    return response.data;
  },

  search: async (
    payload: PaymentSearchRequest
  ): Promise<ApiResponse<PaymentSearchResult[]> | PaymentSearchResult[]> => {
    const response = await api.get<ApiResponse<PaymentSearchResult[]> | PaymentSearchResult[]>(
      "/payments/search",
      { params: payload }
    );

    return response.data;
  },
};

export default PaymentService;
