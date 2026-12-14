<?php

namespace App\Services\Chatbot;

use App\Models\Food_batches;
use App\Models\Food_claim;
use App\Models\Status_history;
use App\Models\User;
use Illuminate\Support\Collection;

/**
 * Menyediakan aksi & pembacaan data operasional FoodRescue sesuai batasan tiap peran.
 */
class FoodRescueActionService
{
    /**
     * Mengambil 10 batch donasi terbaru milik penyedia beserta status review & klaimnya.
     */
    public function listMyFoodBatches(User $penyedia): Collection
    {
        return Food_batches::with('latestReview:id,food_batch_id,decision,review')
            ->withExists(['claims as has_active_claim' => fn ($query) => $query->where('status', 'APPROVED')])
            ->where('penyedia_id', $penyedia->id)
            ->latest()
            ->limit(10)
            ->get(['id', 'nama', 'kategori', 'berat', 'status', 'is_picked', 'pickup_deadline']);
    }

    /**
     * Mencari batch surplus pangan terverifikasi yang masih tersedia untuk diklaim.
     */
    public function searchAvailableFoods(?string $keyword = null): Collection
    {
        $query = Food_batches::with('penyedia:id,name,address,latitude,longitude')
            ->claimable()
            ->latest();

        if ($keyword && trim($keyword) !== '') {
            $term = '%'.trim($keyword).'%';
            $query->where(function ($sub) use ($term) {
                $sub->where('nama', 'like', $term)
                    ->orWhere('description', 'like', $term)
                    ->orWhere('source_waste', 'like', $term);
            });
        }

        return $query->limit(8)->get();
    }

    /**
     * Mengambil daftar klaim terbaru milik pengelola/posko terkait.
     */
    public function getMyClaims(User $pengelola): Collection
    {
        return Food_claim::with('foodBatch:id,nama,berat,pickup_deadline')
            ->where('penerima_id', $pengelola->id)
            ->latest()
            ->limit(10)
            ->get(['id', 'food_batch_id', 'status', 'created_at', 'waktu_pengambilan']);
    }

    /**
     * Memproses klaim batch makanan langsung melalui percakapan asisten pengelola.
     */
    public function claimFoodFromChat(User $pengelola, int $foodBatchId, ?string $notes = null): array
    {
        return (new Food_batches)->getConnection()->transaction(function () use ($pengelola, $foodBatchId, $notes) {
            $foodBatch = Food_batches::query()->lockForUpdate()->find($foodBatchId);
            if (! $foodBatch) {
                return [
                    'success' => false,
                    'message' => "Batch #{$foodBatchId} tidak ditemukan.",
                ];
            }

            if ($foodBatch->newQuery()->whereKey($foodBatch->id)->claimable()->doesntExist()) {
                return [
                    'success' => false,
                    'message' => "Batch #{$foodBatchId} ({$foodBatch->nama}) belum disetujui, sudah diklaim, atau sudah kedaluwarsa.",
                ];
            }

            $claim = Food_claim::create([
                'food_batch_id' => $foodBatch->id,
                'penerima_id' => $pengelola->id,
                'status' => 'APPROVED',
                'notes' => $notes ?: 'Diklaim melalui Asisten Pengelola',
            ]);

            $oldStatus = $foodBatch->status;
            $foodBatch->status = 'tidak tersedia';
            $foodBatch->save();

            Status_history::create([
                'food_batch_id' => $foodBatch->id,
                'user_id' => $pengelola->id,
                'old_status' => $oldStatus,
                'new_status' => 'diklaim',
                'keterangan' => 'Makanan diklaim via chatbot oleh: '.$pengelola->name,
            ]);

            return [
                'success' => true,
                'claim' => $claim,
                'batch' => $foodBatch,
                'message' => "Klaim #{$claim->id} untuk batch #{$foodBatch->id} ({$foodBatch->nama}) berhasil dibuat.",
            ];
        });
    }

    /**
     * Mengambil antrean batch yang belum direview atau berstatus PENDING, diurutkan dari deadline terdekat.
     */
    public function getPendingReviewQueue(): Collection
    {
        return Food_batches::with(['penyedia:id,name,address,latitude,longitude', 'latestReview:id,food_batch_id,decision,review'])
            ->where('is_picked', false)
            ->where(function ($query) {
                $query->whereDoesntHave('latestReview')
                    ->orWhereHas('latestReview', fn ($review) => $review->where('decision', 'PENDING'));
            })
            ->orderBy('pickup_deadline')
            ->limit(10)
            ->get();
    }

    /**
     * Mengambil rincian lengkap satu batch beserta lokasi penyedia untuk inspeksi admin.
     */
    public function getBatchInspectionDetail(int $batchId): ?Food_batches
    {
        return Food_batches::with(['penyedia:id,name,phone_number,address,latitude,longitude', 'latestReview'])
            ->find($batchId);
    }
}
