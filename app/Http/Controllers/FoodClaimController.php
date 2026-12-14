<?php

namespace App\Http\Controllers;

use App\Models\Food_batches;
use App\Models\Food_claim;
use App\Models\Status_history;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class FoodClaimController extends Controller
{
    // Melihat daftar makanan yang pernah diklaim
    public function myClaims(Request $request)
    {
        try {
            $claims = Food_claim::where('penerima_id', $request->user()->id)
                ->with('foodBatch.penyedia:id,name,phone_number,address,latitude,longitude')
                ->latest()
                ->get()
                ->map(function ($claim) {
                    if ($claim->bukti_foto_penerimaan) {
                        $claim->bukti_url = url('storage/'.$claim->bukti_foto_penerimaan);
                    }

                    return $claim;
                });

            return response()->json([
                'message' => 'Berhasil mengambil data',
                'data' => $claims,
            ], 200);
        } catch (\Exception $err) {
            report($err);

            return response()->json([
                'message' => 'Gagal mengambil data!',
            ], 500);
        }
    }

    // Mengajukan klaim makanan
    public function store(Request $request)
    {
        $validatedData = $request->validate([
            'food_batch_id' => 'required|exists:food_batches,id',
            'notes' => 'nullable|string|max:255',
        ]);
        try {
            return (new Food_batches)->getConnection()->transaction(function () use ($request, $validatedData) {
                $foodBatch = Food_batches::query()->lockForUpdate()->findOrFail($validatedData['food_batch_id']);
                // Validasi apakah makanan masih tersedia
                if ($foodBatch->newQuery()->whereKey($foodBatch->id)->claimable()->doesntExist()) {
                    return response()->json([
                        'message' => 'Makanan belum disetujui, sudah diklaim, atau telah melewati batas pengambilan.',
                    ], 400);
                }
                // Buat data klaim baru
                $claim = Food_claim::create([
                    'food_batch_id' => $foodBatch->id,
                    'penerima_id' => $request->user()->id,
                    'status' => 'APPROVED',
                    'notes' => $validatedData['notes'] ?? null,
                ]);

                // Ubah status makanan menjadi tidak tersedia agar tidak diklaim orang lain
                $oldStatus = $foodBatch->status;
                $foodBatch->status = 'tidak tersedia';
                $foodBatch->save();

                // Catat ke riwayat
                Status_history::create([
                    'food_batch_id' => $foodBatch->id,
                    'user_id' => $request->user()->id,
                    'old_status' => $oldStatus,
                    'new_status' => 'diklaim',
                    'keterangan' => 'Makanan diklaim oleh: '.$request->user()->name,
                ]);

                return response()->json([
                    'message' => 'Makanan berhasil diklaim! Silakan lakukan pengambilan.',
                    'data' => $claim,
                ], 201);
            });
        } catch (\Exception $err) {
            report($err);

            return response()->json([
                'message' => 'Gagal mengajukan klaim makanan!',
            ], 500);
        }
    }

    // Melihat detail 1 klaim tertentu
    public function show(Request $request, $id)
    {
        try {
            $claim = Food_claim::where('id', $id)
                ->where('penerima_id', $request->user()->id)
                ->with(['foodBatch.penyedia:id,name,phone_number,address,latitude,longitude'])
                ->first();
            if (! $claim) {
                return response()->json([
                    'message' => 'Data klaim tidak ditemukan!',
                ], 404);
            }
            if ($claim->bukti_foto_penerimaan) {
                $claim->bukti_url = url('storage/'.$claim->bukti_foto_penerimaan);
            }

            return response()->json([
                'message' => 'Success!',
                'data' => $claim,
            ], 200);
        } catch (\Exception $err) {
            report($err);

            return response()->json([
                'message' => 'Gagal mengambil data klaim!',
            ], 500);
        }
    }

    // Konfirmasi makanan sudah diambil & upload bukti foto
    public function complete(Request $request, $id)
    {

        $request->validate([
            'bukti_foto' => 'required|image|mimes:jpeg,png,jpg|max:2048',
        ]);

        $filePath = null;
        try {
            return (new Food_claim)->getConnection()->transaction(function () use ($request, $id, &$filePath) {
                $claim = Food_claim::whereKey($id)
                    ->where('penerima_id', $request->user()->id)
                    ->lockForUpdate()
                    ->first();

                if (! $claim) {
                    return response()->json(['message' => 'Data klaim tidak ditemukan!'], 404);
                }

                if ($claim->status !== 'APPROVED') {
                    return response()->json(['message' => 'Hanya klaim aktif yang dapat diselesaikan.'], 409);
                }

                $filePath = $request->file('bukti_foto')->store('bukti_klaim', 'public');
                if (! $filePath) {
                    throw new \RuntimeException('Gagal menyimpan bukti penerimaan.');
                }
                $claim->update([
                    'status' => 'COMPLETED',
                    'bukti_foto_penerimaan' => $filePath,
                    'waktu_pengambilan' => now(),
                ]);

                // Update status makanan
                $foodBatch = $claim->foodBatch;
                $foodBatch->is_picked = true;
                $foodBatch->save();

                // Catat ke riwayat status
                Status_history::create([
                    'food_batch_id' => $foodBatch->id,
                    'user_id' => $request->user()->id,
                    'old_status' => 'diklaim',
                    'new_status' => 'selesai',
                    'keterangan' => 'Makanan telah berhasil diambil oleh: '.$request->user()->name,
                ]);

                return response()->json([
                    'message' => 'Pengambilan makanan berhasil diselesaikan!',
                    'data' => $claim,
                ], 200);
            });
        } catch (\Exception $err) {
            report($err);
            if ($filePath) {
                Storage::disk('public')->delete($filePath);
            }

            return response()->json([
                'message' => 'Gagal menyelesaikan klaim makanan!',
            ], 500);
        }
    }

    // Membatalkan klaim makanan (sehingga makanan bisa diambil orang lain lagi)
    public function cancel(Request $request, $id)
    {
        try {
            return (new Food_claim)->getConnection()->transaction(function () use ($request, $id) {
                $claim = Food_claim::where('id', $id)
                    ->where('penerima_id', $request->user()->id)
                    ->lockForUpdate()
                    ->first();

                if (! $claim) {
                    return response()->json([
                        'message' => 'Data klaim tidak ditemukan!',
                    ], 404);
                }

                if ($claim->status === 'COMPLETED') {
                    return response()->json([
                        'message' => 'Klaim yang sudah selesai tidak dapat dibatalkan!',
                    ], 400);
                }

                if ($claim->status === 'CANCELLED') {
                    return response()->json([
                        'message' => 'Klaim ini sudah dibatalkan sebelumnya!',
                    ], 400);
                }

                $claim->status = 'CANCELLED';
                $claim->save();

                // Kembalikan status makanan menjadi tersedia lagi
                $foodBatch = $claim->foodBatch;
                $foodBatch->status = 'tersedia';
                $foodBatch->save();

                // Catat ke riwayat status
                Status_history::create([
                    'food_batch_id' => $foodBatch->id,
                    'user_id' => $request->user()->id,
                    'old_status' => 'diklaim',
                    'new_status' => 'tersedia (klaim dibatalkan)',
                    'keterangan' => 'Klaim dibatalkan oleh: '.$request->user()->name,
                ]);

                return response()->json([
                    'message' => 'Klaim berhasil dibatalkan!',
                    'data' => $claim,
                ], 200);
            });

        } catch (\Exception $err) {
            report($err);

            return response()->json([
                'message' => 'Gagal membatalkan klaim!',
            ], 500);
        }
    }
}
