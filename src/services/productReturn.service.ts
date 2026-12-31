import type { getReturnProduct, getReturnProductResponse, ReturnRecord, searchReturnProduct } from "@/types/productReturn";
import type { ApiResponse } from "./apiResponse";
import api from "./api";

export const ReturnProductService = {
    search: async (data: searchReturnProduct): Promise<ApiResponse<getReturnProduct[]>> => {
        const response = await api.get<ApiResponse<getReturnProduct[]>>("/returnproduct/search",{params: data});
        return response.data;
    },

    getAll: async (): Promise<ApiResponse<getReturnProduct[]>> => {
        const response = await api.get<ApiResponse<getReturnProduct[]>>("/returnproduct");
        return response.data;
    },

    saveProductReturn: async (data: ReturnRecord): Promise<ApiResponse<getReturnProductResponse[]>> => {
        const response = await api.post<ApiResponse<getReturnProductResponse[]>>("/returnproduct", data);
        return response.data;
    }

}