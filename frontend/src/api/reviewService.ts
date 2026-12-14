import api from './axios';
import type { ReviewDecision } from './foodBatchService';

export interface BackendBatchReview {
  id: number;
  food_batch_id: number;
  reviewer_id: number;
  review: string;
  decision: ReviewDecision;
  created_at: string;
}

export interface BackendReviewableBatch {
  id: number;
  penyedia_id: number;
  nama: string;
  description: string;
  kategori: 'makanan_matang' | 'bahan_mentah';
  source_waste: string;
  berat: number | string;
  foto_makanan: string;
  foto_url?: string;
  status: string;
  pickup_deadline: string;
  created_at: string;
  penyedia?: {
    id: number;
    name: string;
    phone_number?: string;
    address?: string;
    latitude?: number | null;
    longitude?: number | null;
  };
  reviews?: BackendBatchReview[];
}

export interface SubmitReviewPayload {
  decision: ReviewDecision;
  review: string;
}

export const reviewService = {
  getReviewQueue: async (): Promise<BackendReviewableBatch[]> => {
    const response = await api.get<{ data: BackendReviewableBatch[] }>('/batch_reviews');
    return response.data?.data ?? [];
  },

  submitReview: async (
    batchId: number | string,
    payload: SubmitReviewPayload
  ): Promise<BackendBatchReview> => {
    const response = await api.post<{ data: BackendBatchReview }>(
      `/batch_reviews/${batchId}`,
      payload
    );
    return response.data.data;
  },
};
