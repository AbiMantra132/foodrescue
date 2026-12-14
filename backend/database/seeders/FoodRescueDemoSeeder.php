<?php

namespace Database\Seeders;

use App\Models\Batches_Review;
use App\Models\Food_batches;
use App\Models\Food_claim;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use LogicException;

class FoodRescueDemoSeeder extends Seeder
{
    public function run(): void
    {
        if (! app()->environment('local', 'testing')) {
            throw new LogicException('Data demo hanya tersedia di environment local dan testing.');
        }

        DB::transaction(function () {
            $provider = $this->account('penyedia', 'Dapur Contoh');
            $receiver = $this->account('pengelola', 'Dapur Komunitas Contoh');
            $admin = $this->account('admin', 'Admin Demo');
            $bread = 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=800&q=80';
            $meal = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&q=80';
            $vegetables = 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=800&q=80';

            $fixtures = [
                ['Roti sarapan', 'makanan_matang', 8, $bread, 'APPROVED', null],
                ['Nasi kotak', 'makanan_matang', 12, $meal, 'APPROVED', null],
                ['Sayuran segar', 'bahan_mentah', 10, $vegetables, 'APPROVED', null],
                ['Paket roti sore', 'makanan_matang', 4, $bread, null, null],
                ['Paket makan siang', 'makanan_matang', 6, $meal, 'PENDING', null],
                ['Bahan dapur', 'bahan_mentah', 3, $vegetables, 'DECLINED', null],
                ['Roti untuk dapur umum', 'makanan_matang', 5, $bread, 'APPROVED', 'APPROVED'],
                ['Paket makan untuk komunitas', 'makanan_matang', 7, $meal, 'APPROVED', 'COMPLETED'],
            ];

            foreach ($fixtures as [$name, $category, $weight, $photo, $decision, $claimStatus]) {
                $batch = Food_batches::firstOrCreate(
                    ['penyedia_id' => $provider->id, 'nama' => $name],
                    [
                        'kategori' => $category,
                        'berat' => $weight,
                        'foto_makanan' => $photo,
                        'description' => 'Contoh donasi untuk pengujian alur FoodRescue.',
                        'source_waste' => 'Dapur demo',
                        'pickup_deadline' => now()->addDay(),
                        'status' => $claimStatus || $decision === 'DECLINED' ? 'tidak tersedia' : 'tersedia',
                        'is_picked' => $claimStatus === 'COMPLETED',
                    ],
                );

                if (! $batch->wasRecentlyCreated) {
                    if ($batch->status === 'tersedia' && ! $batch->is_picked && $batch->pickup_deadline->isPast()
                        && ! $batch->claims()->whereIn('status', ['APPROVED', 'COMPLETED'])->exists()) {
                        $batch->update(['pickup_deadline' => now()->addDay()]);
                    }

                    continue;
                }

                if ($decision) {
                    Batches_Review::create([
                        'food_batch_id' => $batch->id,
                        'reviewer_id' => $admin->id,
                        'decision' => $decision,
                        'review' => $decision === 'APPROVED' ? 'Contoh donasi lolos verifikasi.' : 'Contoh donasi perlu diperiksa kembali.',
                    ]);
                }

                if ($claimStatus) {
                    Food_claim::create([
                        'food_batch_id' => $batch->id,
                        'penerima_id' => $receiver->id,
                        'status' => $claimStatus,
                        'waktu_pengambilan' => $claimStatus === 'COMPLETED' ? now()->subHour() : null,
                        'notes' => 'Contoh klaim untuk pengujian.',
                    ]);
                }
            }
        });
    }

    private function account(string $role, string $name): User
    {
        $coords = match ($role) {
            'penyedia' => [-6.1944, 106.8229],
            'pengelola' => [-6.1818, 106.8424],
            default => [-6.1754, 106.8272],
        };

        $account = User::firstOrCreate(
            ['email' => $role.'@foodrescue.test'],
            [
                'name' => $name,
                'password' => 'password123',
                'role' => $role,
                'address' => 'Jl. Contoh No. 10, Jakarta',
                'latitude' => $coords[0],
                'longitude' => $coords[1],
                'phone_number' => '081200000000',
                'description' => 'Akun demo FoodRescue.',
            ],
        );

        if ($account->role !== $role) {
            throw new LogicException('Email demo sudah digunakan oleh akun dengan peran berbeda.');
        }

        if ($account->latitude === null || $account->longitude === null) {
            $account->update([
                'latitude' => $coords[0],
                'longitude' => $coords[1],
            ]);
        }

        return $account;
    }
}
