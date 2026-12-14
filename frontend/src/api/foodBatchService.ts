import api from './axios';

export type FoodCategory = 'makanan_matang' | 'bahan_mentah';
export type FoodStatus =
  | 'tersedia'
  | 'tidak tersedia'
  | 'dalam_perjalanan'
  | 'selesai'
  | 'dibatalkan';

export type ReviewDecision = 'APPROVED' | 'DECLINED' | 'PENDING';

export interface BatchLatestReview {
  id: number;
  food_batch_id: number;
  decision: ReviewDecision;
  review?: string;
}

export interface FoodBatch {
  id: number;
  penyedia_id: number;
  nama: string;
  description: string;
  kategori: FoodCategory;
  source_waste: string;
  berat: number | string;
  foto_makanan: string;
  foto_url?: string;
  status: FoodStatus;
  is_picked: boolean;
  pickup_deadline: string;
  created_at?: string;
  has_active_claim?: boolean;
  latest_review?: BatchLatestReview | null;
  penyedia?: {
    id: number;
    name: string;
    phone_number: string;
    address: string;
    latitude?: number | null;
    longitude?: number | null;
  };
}

export interface ApiResponse<T> {
  message: string;
  data: T;
}

export const foodBatchService = {
  getAvailableFoods: async (): Promise<FoodBatch[]> => {
    const response = await api.get<ApiResponse<FoodBatch[]>>('/available-foods');
    return response.data.data ?? [];
  },

  getAvailableFood: async (id: string, signal?: AbortSignal): Promise<FoodBatch> => {
    const response = await api.get<ApiResponse<FoodBatch>>(
      `/available-foods/${encodeURIComponent(id)}`,
      { signal }
    );
    return response.data.data;
  },

  getMyBatches: async (): Promise<FoodBatch[]> => {
    const response = await api.get<ApiResponse<FoodBatch[]>>('/food-batches');
    return response.data.data ?? [];
  },

  getBatchById: async (id: number): Promise<FoodBatch> => {
    const response = await api.get<ApiResponse<FoodBatch>>(`/food-batches/${id}`);
    return response.data.data;
  },

  createFoodBatch: async (payload: FormData): Promise<FoodBatch> => {
    const response = await api.post<ApiResponse<FoodBatch>>('/food-batches', payload);
    return response.data.data;
  },

  updateFoodBatch: async (
    id: number | string,
    payload: FormData | Record<string, unknown>
  ): Promise<FoodBatch> => {
    const response = await api.post<ApiResponse<FoodBatch>>(`/food-batches/${id}`, payload);
    return response.data.data;
  },

  deleteFoodBatch: async (id: number | string): Promise<{ message: string }> => {
    const response = await api.delete<{ message: string }>(`/food-batches/${id}`);
    return response.data;
  },
};
