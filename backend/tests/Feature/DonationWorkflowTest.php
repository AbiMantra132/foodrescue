<?php

namespace Tests\Feature;

use App\Models\Food_batches;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class DonationWorkflowTest extends TestCase
{
    use RefreshDatabase;

    public function test_unverified_batches_are_hidden_and_claim_transitions_are_enforced(): void
    {
        Storage::fake('public');
        $provider = $this->user('penyedia');
        $admin = $this->user('admin');
        $receiver = $this->user('pengelola');
        $batch = Food_batches::create([
            'penyedia_id' => $provider->id,
            'nama' => 'Nasi kotak',
            'description' => 'Dalam kemasan tertutup',
            'kategori' => 'makanan_matang',
            'source_waste' => 'Dapur',
            'berat' => 2,
            'foto_makanan' => 'foto_makanan/nasi.png',
            'status' => 'tersedia',
            'is_picked' => false,
            'pickup_deadline' => now()->addDay(),
        ]);

        $this->getJson('/api/available-foods')->assertJsonCount(0, 'data');
        $this->actingAs($receiver, 'api');
        $this->postJson('/api/food-claims', ['food_batch_id' => $batch->id])->assertBadRequest();
        $this->getJson('/api/batch_reviews')->assertForbidden();

        $this->actingAs($admin, 'api')->postJson("/api/batch_reviews/{$batch->id}", [
            'decision' => 'APPROVED',
            'review' => 'Kemasan dan waktu pengambilan sesuai.',
        ])->assertCreated();
        $this->getJson('/api/available-foods')->assertJsonPath('data.0.id', $batch->id);

        $this->actingAs($receiver, 'api');
        $claim = $this->postJson('/api/food-claims', ['food_batch_id' => $batch->id])
            ->assertCreated()->json('data.id');
        $this->postJson('/api/food-claims', ['food_batch_id' => $batch->id])->assertBadRequest();
        $this->postJson("/api/food-claims/{$claim}/cancel")->assertOk();
        $this->getJson('/api/available-foods')->assertJsonPath('data.0.id', $batch->id);

        $proof = fn () => UploadedFile::fake()->createWithContent(
            'bukti.png',
            base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jZ1sAAAAASUVORK5CYII='),
        );

        $this->postJson("/api/food-claims/{$claim}/complete", ['bukti_foto' => $proof()])->assertConflict();
        $claim = $this->postJson('/api/food-claims', ['food_batch_id' => $batch->id])
            ->assertCreated()->json('data.id');
        $this->postJson("/api/food-claims/{$claim}/complete", ['bukti_foto' => $proof()])
            ->assertOk()->assertJsonPath('data.status', 'COMPLETED');
        $this->postJson("/api/food-claims/{$claim}/complete", ['bukti_foto' => $proof()])->assertConflict();
        $this->getJson('/api/available-foods')->assertJsonCount(0, 'data');
    }

    private function user(string $role): User
    {
        return User::create([
            'name' => ucfirst($role),
            'email' => $role.'@example.com',
            'password' => bcrypt('password123'),
            'role' => $role,
            'phone_number' => '08123456789',
            'address' => 'Alamat uji',
        ]);
    }
}
