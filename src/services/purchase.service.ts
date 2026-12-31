import api from "./api";
import type { ApiResponse } from "./apiResponse";
import type { CreatePurchase, Purchase, PurchaseItemTable, PurchaseSearch, UpdatePurchase } from "../types/purchase";

export const PurchaseService = {

  search: async (data: PurchaseSearch): Promise<ApiResponse<PurchaseItemTable[]>> =>{
    const response = await api.get<ApiResponse<PurchaseItemTable[]>>("/admin/purchase/search", {params: data});
    return response.data;
  },

  getAll: async (): Promise<ApiResponse<Purchase[]>> => {
    const response = await api.get<ApiResponse<Purchase[]>>("/admin/purchase");
    return response.data;
  },

  getById: async (id: number): Promise<ApiResponse<Purchase>> => {
    const response = await api.get<ApiResponse<Purchase>>(`/admin/purchase/${id}`);
    return response.data;
  },

  create: async (data: CreatePurchase): Promise<ApiResponse<CreatePurchase>> => {
    const response = await api.post<ApiResponse<CreatePurchase>>("/admin/purchase", data);
    return response.data;
  },

  update: async (id: number, data: CreatePurchase): Promise<ApiResponse<UpdatePurchase>> => {
    const response = await api.put<ApiResponse<Purchase>>(`/admin/purchase/${id}`, data);
    return response.data;
  },

  delete: async (id: number): Promise<ApiResponse<null>> => {
    const response = await api.delete<ApiResponse<null>>(`/admin/purchase/${id}`);
    return response.data;
  },
};