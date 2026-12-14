import api from './axios';
import type { FoodBatch, ApiResponse } from './foodBatchService';

export type ClaimStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'COMPLETED' | 'CANCELLED';

export interface FoodClaim {
  id: number;
  food_batch_id: number;
  penerima_id: number;
  status: ClaimStatus;
  notes?: string | null;
  bukti_foto_penerimaan?: string | null;
  bukti_url?: string | null;
  waktu_pengambilan?: string | null;
  created_at: string;
  food_batch?: FoodBatch;
}

export interface CreateClaimPayload {
  food_batch_id: number;
  notes?: string;
}

export const claimService = {
  getMyClaims: async (): Promise<FoodClaim[]> => {
    const response = await api.get<ApiResponse<FoodClaim[]>>('/my-claims');
    return response.data.data ?? [];
  },

  claimFood: async (payload: CreateClaimPayload): Promise<ApiResponse<FoodClaim>> => {
    const response = await api.post<ApiResponse<FoodClaim>>('/food-claims', payload);
    return response.data;
  },

  getClaimById: async (id: number | string): Promise<FoodClaim> => {
    const response = await api.get<ApiResponse<FoodClaim>>(`/food-claims/${id}`);
    return response.data.data;
  },

  completeClaim: async (
    id: number | string,
    formData: FormData
  ): Promise<ApiResponse<FoodClaim>> => {
    const response = await api.post<ApiResponse<FoodClaim>>(
      `/food-claims/${id}/complete`,
      formData
    );
    return response.data;
  },

  cancelClaim: async (id: number | string): Promise<ApiResponse<FoodClaim>> => {
    const response = await api.post<ApiResponse<FoodClaim>>(`/food-claims/${id}/cancel`);
    return response.data;
  },
};
