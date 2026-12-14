<?php

namespace App\Http\Controllers;

use App\Models\Food_batches;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class FoodBatchController extends Controller
{
    // read all food
    public function index(Request $request)
    {
        try {
            $foodBatches = Food_batches::with('latestReview:id,food_batch_id,decision,review')
                ->withExists(['claims as has_active_claim' => fn ($query) => $query->where('status', 'APPROVED')])
                ->where('penyedia_id', $request->user()->id)->latest()->get();

            return response()->json([
                'message' => 'Success!',
                'data' => $foodBatches,
            ], 200);
        } catch (\Exception $err) {
            report($err);

            return response()->json([
                'message' => 'Gagal mengambil data!',
            ], 500);
        }
    }

    // menyimpan donasi makanan baru
    public function store(Request $request)
    {
        if ($request->user()->role !== 'penyedia') {
            return response()->json([
                'message' => 'akses ditolak! Hanya penyedia yang dapat menambah donasi makanan.',
            ], 403);
        }

        $validatedData = $request->validate([
            'nama' => 'required|string|max:255',
            'description' => 'required|string|max:255',
            'kategori' => 'required|in:makanan_matang,bahan_mentah',
            'source_waste' => 'required|string|max:255',
            'berat' => 'required|numeric|gt:0|max:999999.99',
            'foto_makanan' => 'required|image|mimes:jpeg,png,jpg,webp|max:2048',
            'pickup_deadline' => 'required|date|after:now',
        ]);
        $filePath = null;
        try {
            $filePath = $request->file('foto_makanan')->store('foto_makanan', 'public');
            if (! $filePath) {
                throw new \RuntimeException('Gagal menyimpan foto makanan.');
            }

            // save data ke db
            $foodBatch = Food_batches::create([
                'penyedia_id' => $request->user()->id,
                'nama' => $validatedData['nama'],
                'description' => $validatedData['description'],
                'kategori' => $validatedData['kategori'],
                'source_waste' => $validatedData['source_waste'],
                'berat' => $validatedData['berat'],
                'foto_makanan' => $filePath,
                'status' => 'tersedia',
                'is_picked' => false,
                'pickup_deadline' => $validatedData['pickup_deadline'],
            ]);

            return response()->json([
                'message' => 'Donasi makanan berhasil ditambahkan!',
                'data' => $foodBatch,
            ], 201);

        } catch (\Exception $err) {
            report($err);
            if ($filePath) {
                Storage::disk('public')->delete($filePath);
            }

            return response()->json([
                'message' => 'Gagal menambahkan donasi makanan!',
            ], 500);
        }
    }

    // menampilkan detail 1 makanan
    public function show(Request $request, $id)
    {
        try {
            $foodBatch = Food_batches::where('id', $id)
                ->where('penyedia_id', $request->user()->id)
                ->first();

            if (! $foodBatch) {
                return response()->json([
                    'message' => 'Data tidak ditemukan!',
                ], 404);
            }

            return response()->json([
                'message' => 'Success!',
                'data' => $foodBatch,
            ], 200);
        } catch (\Exception $err) {
            report($err);

            return response()->json([
                'message' => 'Gagal mengambil data!',
            ], 500);
        }
    }

    // memperbarui data makanan
    public function update(Request $request, $id)
    {
        // validasi
        $validatedData = $request->validate([
            'nama' => 'sometimes|required|string|max:255',
            'description' => 'sometimes|required|string|max:255',
            'kategori' => 'sometimes|required|in:makanan_matang,bahan_mentah',
            'source_waste' => 'sometimes|required|string|max:255',
            'berat' => 'sometimes|required|numeric|gt:0|max:999999.99',
            'foto_makanan' => 'sometimes|required|image|mimes:jpeg,png,jpg,webp|max:2048',
            'pickup_deadline' => 'sometimes|required|date|after:now',
        ]);

        $newPhoto = null;
        $oldPhoto = null;
        try {
            $response = (new Food_batches)->getConnection()->transaction(function () use ($request, $id, $validatedData, &$newPhoto, &$oldPhoto) {
                $foodBatch = Food_batches::whereKey($id)->where('penyedia_id', $request->user()->id)
                    ->lockForUpdate()->first();
                if (! $foodBatch) {
                    return response()->json(['message' => 'Data tidak ditemukan!'], 404);
                }
                if ($foodBatch->is_picked || $foodBatch->claims()->whereIn('status', ['APPROVED', 'COMPLETED'])->exists()) {
                    return response()->json(['message' => 'Batch yang sudah diklaim tidak dapat diubah.'], 409);
                }
                if ($request->hasFile('foto_makanan')) {
                    $newPhoto = $request->file('foto_makanan')->store('foto_makanan', 'public');
                    if (! $newPhoto) {
                        throw new \RuntimeException('Gagal menyimpan foto makanan.');
                    }
                    $oldPhoto = $foodBatch->foto_makanan;
                    $validatedData['foto_makanan'] = $newPhoto;
                }
                $foodBatch->update($validatedData);
                $foodBatch->load('latestReview:id,food_batch_id,decision');

                return response()->json([
                    'message' => 'Data makanan berhasil diperbarui!',
                    'data' => $foodBatch,
                ], 200);
            });
        } catch (\Exception $err) {
            report($err);
            if ($newPhoto) {
                Storage::disk('public')->delete($newPhoto);
            }

            return response()->json([
                'message' => 'Gagal memperbarui data!',
            ], 500);
        }
        $this->deleteUnusedPhoto($oldPhoto);

        return $response;
    }

    // menghapus donasi makanan
    public function destroy(Request $request, $id)
    {
        $photo = null;
        try {
            $response = (new Food_batches)->getConnection()->transaction(function () use ($request, $id, &$photo) {
                $foodBatch = Food_batches::where('id', $id)
                    ->where('penyedia_id', $request->user()->id)
                    ->lockForUpdate()
                    ->first();

                if (! $foodBatch) {
                    return response()->json([
                        'message' => 'Data tidak ditemukan!',
                    ], 404);
                }

                if ($foodBatch->is_picked || $foodBatch->claims()->exists()) {
                    return response()->json(['message' => 'Batch dengan riwayat klaim tidak dapat dihapus.'], 409);
                }

                $foodBatch->delete();
                $photo = $foodBatch->foto_makanan;

                return response()->json([
                    'message' => 'Data berhasil dihapus!',
                ], 200);
            });
        } catch (\Exception $err) {
            report($err);

            return response()->json([
                'message' => 'Gagal menghapus data!',
            ], 500);
        }
        $this->deleteUnusedPhoto($photo);

        return $response;
    }

    private function deleteUnusedPhoto(?string $photo): void
    {
        if ($photo && str_starts_with($photo, 'foto_makanan/') && Food_batches::where('foto_makanan', $photo)->doesntExist()) {
            Storage::disk('public')->delete($photo);
        }
    }

    // Menampilkan semua makanan yang berstatus 'tersedia' untuk publik / penerima
    public function available()
    {
        try {
            $foods = Food_batches::with('penyedia:id,name,phone_number,address,latitude,longitude')
                ->claimable()
                ->latest()
                ->get();

            return response()->json([
                'message' => 'Success!',
                'data' => $foods,
            ], 200);
        } catch (\Exception $err) {
            report($err);

            return response()->json([
                'message' => 'Gagal mengambil data makanan tersedia!',
            ], 500);
        }
    }

    public function publicShow(int $id)
    {
        return response()->json(['data' => Food_batches::with('penyedia:id,name,phone_number,address,latitude,longitude')
            ->claimable()
            ->findOrFail($id)]);
    }
}
