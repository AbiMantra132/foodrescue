<?php

namespace App\Http\Controllers;

use App\Models\Batches_Review;
use App\Models\Food_batches;
use App\Models\Status_history;
use Illuminate\Http\Request;

class BatchReviewController extends Controller
{
    public function index()
    {
        try {
            $batches = Food_batches::with(['penyedia:id,name,phone_number,address,latitude,longitude', 'reviews'])
                ->latest()
                ->get();

            return response()->json([
                'message' => 'Berhasil mengambil daftar makanan untuk direview!',
                'data' => $batches,
            ], 200);
        } catch (\Exception $err) {
            report($err);

            return response()->json([
                'message' => 'Gagal mengambil data!',
            ], 500);
        }
    }

    public function store(Request $request, $food_batch_id)
    {
        $validatedData = $request->validate([
            'review' => 'required|string|max:500',
            'decision' => 'required|in:APPROVED,DECLINED,PENDING',
        ]);

        try {
            return (new Food_batches)->getConnection()->transaction(function () use ($request, $food_batch_id, $validatedData) {
                $foodBatch = Food_batches::query()->lockForUpdate()->find($food_batch_id);
                if (! $foodBatch) {
                    return response()->json(['message' => 'Data donasi makanan tidak ditemukan!'], 404);
                }
                if ($foodBatch->is_picked || $foodBatch->claims()->whereIn('status', ['APPROVED', 'COMPLETED'])->exists()) {
                    return response()->json(['message' => 'Batch yang sudah diklaim tidak dapat ditinjau ulang.'], 409);
                }
                $review = Batches_Review::create([
                    'food_batch_id' => $foodBatch->id,
                    'reviewer_id' => $request->user()->id,
                    'review' => $validatedData['review'],
                    'decision' => $validatedData['decision'],
                ]);

                $oldStatus = $foodBatch->status;
                if ($validatedData['decision'] === 'DECLINED') {
                    $foodBatch->status = 'tidak tersedia';
                    $foodBatch->save();
                } elseif ($validatedData['decision'] === 'APPROVED' && ! $foodBatch->is_picked) {
                    $foodBatch->status = 'tersedia';
                    $foodBatch->save();
                }

                Status_history::create([
                    'food_batch_id' => $foodBatch->id,
                    'user_id' => $request->user()->id,
                    'old_status' => $oldStatus,
                    'new_status' => $foodBatch->status.' ('.$validatedData['decision'].')',
                    'keterangan' => 'Direview oleh admin: '.$validatedData['review'],
                ]);

                return response()->json([
                    'message' => 'Review berhasil dikirim!',
                    'data' => $review,
                ], 201);
            });

        } catch (\Exception $err) {
            report($err);

            return response()->json([
                'message' => 'Gagal menyimpan review!',
            ], 500);
        }
    }
}
