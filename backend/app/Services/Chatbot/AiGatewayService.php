<?php

namespace App\Services\Chatbot;

use App\Models\User;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Menghubungkan intent per peran ke data live database dan API LLM eksternal (atau standby mode).
 */
class AiGatewayService
{
    public function __construct(
        private readonly RoleAssistantService $roleService,
        private readonly FoodRescueActionService $actionService,
    ) {}

    /**
     * Menghasilkan balasan chatbot berdasarkan peran, riwayat percakapan, dan ketersediaan token AI.
     */
    public function generateReply(User $user, string $message, array $history): array
    {
        $profile = $this->roleService->getRoleProfile($user);

        $actionResult = match ($profile['role']) {
            'penyedia' => $this->handlePenyediaIntent($user, $message),
            'admin' => $this->handleAdminIntent($message),
            default => $this->handlePengelolaIntent($user, $message),
        };

        $apiKey = (string) config('chatbot.api_key', '');
        if ($apiKey !== '') {
            $llmReply = $this->callExternalAi(
                $user,
                $profile,
                $history,
                $message,
                $actionResult['context'] ?? $actionResult['fallback_reply']
            );

            if ($llmReply !== null) {
                return [
                    'reply' => $llmReply,
                    'tool_called' => $actionResult['tool_called'],
                    'model_used' => $profile['model'],
                    'mode' => 'ai_live',
                ];
            }
        }

        return [
            'reply' => $actionResult['fallback_reply'],
            'tool_called' => $actionResult['tool_called'],
            'model_used' => $profile['model'].' (standby)',
            'mode' => 'standby_no_token',
        ];
    }

    private function handlePenyediaIntent(User $user, string $message): array
    {
        $topic = mb_strtolower($message);

        if ($this->containsAny($topic, ['status', 'batch', 'daftar', 'donasi saya'])) {
            $batches = $this->actionService->listMyFoodBatches($user);
            if ($batches->isEmpty()) {
                return $this->intentResult(
                    'list_my_food_batches',
                    'Penyedia belum memiliki batch donasi.',
                    "Anda belum memiliki batch donasi tercatat.\n\nUntuk menambahkan donasi baru, buka menu Tambah Surplus Baru lalu lengkapi nama makanan, kategori, berat (kg), batas waktu, deskripsi penyimpanan, dan foto."
                );
            }

            $lines = $batches->map(function ($batch) {
                $decision = $batch->latestReview?->decision ?? 'BELUM_DIREVIEW';
                $claim = $batch->has_active_claim
                    ? 'Sudah diklaim'
                    : ($batch->is_picked ? 'Selesai' : $batch->status);
                $code = $this->formatBatchCode($batch->id);

                return "- {$code} {$batch->nama} ({$batch->berat} kg) | Review: {$decision} | Status: {$claim}";
            })->implode("\n");

            return $this->intentResult(
                'list_my_food_batches',
                "Daftar batch penyedia:\n{$lines}",
                "Berikut status batch donasi Anda saat ini:\n{$lines}"
            );
        }

        if ($this->containsAny($topic, ['syarat', 'verifikasi', 'lolos'])) {
            return $this->intentResult(
                null,
                null,
                "Agar batch cepat disetujui Admin Verifikator:\n1. Gunakan wadah primer tertutup rapat & higienis.\n2. Unggah foto produk yang jelas (JPG/PNG/WebP maks. 2 MB).\n3. Atur batas pengambilan realistis (> 2 jam ke depan) dan pastikan pin lokasi di Pengaturan Akun sudah tepat."
            );
        }

        if ($this->containsAny($topic, ['tambah', 'buat', 'panduan'])) {
            return $this->intentResult(
                null,
                null,
                "Panduan Tambah Surplus (Penyedia):\n1. Masuk ke menu 'Tambah Surplus Baru'.\n2. Isi nama makanan, kategori (Makanan Matang / Bahan Mentah), asal surplus, berat (kg), batas pengambilan, dan kondisi penyimpanan.\n3. Unggah foto lalu klik Publikasikan agar masuk antrean kurasi Admin."
            );
        }

        return $this->intentResult(
            null,
            null,
            "Halo {$user->name}, saya Asisten Khusus Mitra Penyedia.\nAnda dapat menanyakan: 'cek status donasi saya', 'panduan tambah surplus baru', atau 'syarat lolos verifikasi admin'."
        );
    }

    private function handlePengelolaIntent(User $user, string $message): array
    {
        $topic = mb_strtolower($message);

        if (preg_match('/klaim\s*#?(\d+)/i', $message, $matches)) {
            $result = $this->actionService->claimFoodFromChat($user, (int) $matches[1]);

            return $this->intentResult('claim_food_batch', $result['message'], $result['message']);
        }

        if ($this->containsAny($topic, ['klaim saya', 'daftar klaim', 'riwayat'])) {
            $claims = $this->actionService->getMyClaims($user);
            if ($claims->isEmpty()) {
                return $this->intentResult(
                    'get_my_claims',
                    'Pengelola belum memiliki klaim.',
                    'Anda belum memiliki klaim aktif maupun riwayat klaim. Ketik "cari makanan tersedia" untuk melihat stok siap klaim.'
                );
            }

            $lines = $claims->map(function ($claim) {
                $name = $claim->foodBatch?->nama ?? "Batch #{$claim->food_batch_id}";
                $berat = $claim->foodBatch?->berat ?? 0;

                return "- Klaim #{$claim->id}: {$name} ({$berat} kg) | Status: {$claim->status}";
            })->implode("\n");

            return $this->intentResult(
                'get_my_claims',
                "Daftar klaim pengelola:\n{$lines}",
                "Berikut daftar klaim posko Anda:\n{$lines}"
            );
        }

        if ($this->containsAny($topic, ['tersedia', 'cari', 'stok', 'makanan'])) {
            $foods = $this->actionService->searchAvailableFoods();
            if ($foods->isEmpty()) {
                return $this->intentResult(
                    'search_available_foods',
                    'Tidak ada makanan tersedia saat ini.',
                    'Saat ini belum ada batch donasi terverifikasi yang tersedia di katalog.'
                );
            }

            $lines = $foods->map(function ($food) {
                $provider = $food->penyedia?->name ?? 'Mitra Penyedia';
                $deadline = optional($food->pickup_deadline)->format('d M H:i');

                return "- #{$food->id} {$food->nama} ({$food->berat} kg) dari {$provider} · Batas: {$deadline}";
            })->implode("\n");

            $firstId = $foods->first()->id;

            return $this->intentResult(
                'search_available_foods',
                "Makanan tersedia saat ini:\n{$lines}",
                "Berikut surplus pangan tersedia yang siap diklaim:\n{$lines}\n\nKetik 'klaim #ID' (misal: klaim #{$firstId}) atau klik langsung dari halaman Ringkasan."
            );
        }

        if ($this->containsAny($topic, ['panduan', 'bukti', 'ambil'])) {
            return $this->intentResult(
                null,
                null,
                "Panduan Pengambilan & Bukti Penerimaan:\n1. Ajukan klaim di katalog atau ketik 'klaim #ID'.\n2. Buka halaman Rincian untuk melihat peta & rute Google Maps ke lokasi penyedia.\n3. Setelah serah terima, buka menu Klaim Surplus → klik Selesaikan → unggah foto bukti penerimaan (JPG/PNG maks. 2 MB)."
            );
        }

        return $this->intentResult(
            null,
            null,
            "Halo {$user->name}, saya Asisten Khusus Penerima & Pengelola.\nAnda bisa mengetik: 'cari makanan tersedia', 'cek daftar klaim saya', 'klaim #ID', atau 'panduan ambil & bukti penerimaan'."
        );
    }

    private function handleAdminIntent(string $message): array
    {
        $topic = mb_strtolower($message);

        if (preg_match('/detail\s*#?(\d+)/i', $message, $matches)) {
            $batchId = (int) $matches[1];
            $batch = $this->actionService->getBatchInspectionDetail($batchId);

            if (! $batch) {
                return $this->intentResult(
                    'get_batch_inspection_detail',
                    "Batch #{$batchId} tidak ditemukan.",
                    "Batch #{$batchId} tidak ditemukan."
                );
            }

            $coords = ($batch->penyedia?->latitude !== null && $batch->penyedia?->longitude !== null)
                ? "{$batch->penyedia->latitude}, {$batch->penyedia->longitude}"
                : 'Belum dipin';

            $info = implode("\n", [
                "Detail Batch #{$batch->id}: {$batch->nama} ({$batch->berat} kg)",
                "Penyedia: {$batch->penyedia?->name}",
                "Alamat: {$batch->penyedia?->address}",
                "Koordinat: {$coords}",
                "Deskripsi: {$batch->description}",
            ]);

            return $this->intentResult('get_batch_inspection_detail', $info, $info);
        }

        if ($this->containsAny($topic, ['antrean', 'verifikasi', 'prioritas', 'mendesak', 'cek'])) {
            $queue = $this->actionService->getPendingReviewQueue();
            if ($queue->isEmpty()) {
                return $this->intentResult(
                    'get_pending_review_queue',
                    'Antrean verifikasi kosong.',
                    'Tidak ada batch yang menunggu inspeksi saat ini. Seluruh batch sudah ditinjau.'
                );
            }

            $onlyUrgent = $this->containsAny($topic, ['prioritas', 'mendesak']);
            $filtered = $onlyUrgent
                ? $queue->filter(fn ($batch) => optional($batch->pickup_deadline)->diffInHours(now(), false) >= -5)
                : $queue;

            $target = $filtered->isNotEmpty() ? $filtered : $queue;
            $lines = $target->map(function ($batch) {
                $provider = $batch->penyedia?->name ?? 'Mitra';
                $deadline = optional($batch->pickup_deadline)->format('d M H:i');
                $decision = $batch->latestReview?->decision ?? 'BELUM_DIPERIKSA';
                $code = $this->formatBatchCode($batch->id);

                return "- {$code} {$batch->nama} ({$batch->berat} kg) | {$provider} | Batas: {$deadline} | {$decision}";
            })->implode("\n");

            return $this->intentResult(
                'get_pending_review_queue',
                "Antrean inspeksi:\n{$lines}",
                "Daftar antrean inspeksi kurasi saat ini:\n{$lines}\n\nPilih batch di panel Verifikasi Surplus untuk mengecek lokasi penyedia dan mengisi 3 poin checklist kelayakan."
            );
        }

        if ($this->containsAny($topic, ['sop', 'kriteria', 'kurasi'])) {
            return $this->intentResult(
                null,
                null,
                "Ringkasan SOP Kurasi Admin Verifikator:\n1. Kemasan primer harus rapat, bersih, dan tersegel utuh.\n2. Kondisi visual foto dan deskripsi pangan layak konsumsi.\n3. Sisa waktu sebelum pickup_deadline cukup (> 2 jam) agar pengelola sempat menjemput."
            );
        }

        return $this->intentResult(
            null,
            null,
            "Halo, saya Asisten Khusus Admin Verifikator.\nAnda bisa mengetik: 'lihat antrean perlu verifikasi', 'cek batch prioritas mendesak', 'detail #ID', atau 'ringkasan kriteria kurasi SOP'."
        );
    }

    private function callExternalAi(
        User $user,
        array $profile,
        array $history,
        string $message,
        ?string $toolContext
    ): ?string {
        $baseUrl = rtrim((string) config('chatbot.base_url', 'https://api.xkiro.com/v1'), '/');
        $apiKey = (string) config('chatbot.api_key', '');
        $timeout = (int) config('chatbot.timeout', 45);
        $messages = $this->roleService->buildMessagesPayload($user, $history, $message, $toolContext);

        try {
            $response = Http::withToken($apiKey)
                ->withOptions($this->buildHttpOptions())
                ->timeout($timeout)
                ->post("{$baseUrl}/chat/completions", [
                    'model' => $profile['model'],
                    'messages' => $messages,
                    'temperature' => $profile['temperature'],
                    'max_tokens' => $profile['max_tokens'],
                ]);

            if ($response->successful()) {
                $content = data_get($response->json(), 'choices.0.message.content');
                if (is_string($content) && trim($content) !== '') {
                    return $this->sanitizePlainText($content);
                }
            }

            Log::warning('AI provider returned non-success status', [
                'status' => $response->status(),
                'role' => $profile['role'],
            ]);
        } catch (Throwable $e) {
            Log::warning('AI provider request error: '.$e->getMessage());
        }

        return null;
    }

    /**
     * Menyiapkan opsi HTTP client agar verifikasi TLS berjalan stabil di Windows Schannel.
     */
    private function buildHttpOptions(): array
    {
        $caBundle = getenv('CURL_CA_BUNDLE') ?: getenv('SSL_CERT_FILE');
        $options = [
            'verify' => is_string($caBundle) && $caBundle !== '' && is_file($caBundle)
                ? $caBundle
                : true,
        ];

        if (PHP_OS_FAMILY === 'Windows' && defined('CURLOPT_SSL_OPTIONS') && defined('CURLSSLOPT_NO_REVOKE')) {
            $options['curl'] = [CURLOPT_SSL_OPTIONS => CURLSSLOPT_NO_REVOKE];
        }

        return $options;
    }

    /**
     * Menghapus sisa sintaks Markdown agar balasan tampil rapi sebagai teks polos di kolom chat.
     */
    private function sanitizePlainText(string $text): string
    {
        $clean = str_replace(["\r\n", "\r"], "\n", trim($text));
        $clean = preg_replace('/```[a-zA-Z0-9_-]*\n?/', '', $clean) ?? $clean;
        $clean = str_replace('```', '', $clean);
        $clean = preg_replace('/^\s{0,3}#{1,6}\s+/m', '', $clean) ?? $clean;
        $clean = preg_replace('/\*\*(.+?)\*\*/s', '$1', $clean) ?? $clean;
        $clean = preg_replace('/__(.+?)__/s', '$1', $clean) ?? $clean;
        $clean = preg_replace('/(?<!\*)\*(?!\s)(.+?)(?<!\s)\*(?!\*)/s', '$1', $clean) ?? $clean;
        $clean = preg_replace('/`([^`]+)`/', '$1', $clean) ?? $clean;
        $clean = preg_replace('/^\s*\*\s+/m', '- ', $clean) ?? $clean;
        $clean = preg_replace("/\n{3,}/", "\n\n", $clean) ?? $clean;

        return trim($clean);
    }

    private function containsAny(string $haystack, array $needles): bool
    {
        foreach ($needles as $needle) {
            if (str_contains($haystack, $needle)) {
                return true;
            }
        }

        return false;
    }

    private function formatBatchCode(int $id): string
    {
        return '#FB-'.str_pad((string) $id, 4, '0', STR_PAD_LEFT);
    }

    private function intentResult(?string $toolCalled, ?string $context, string $fallbackReply): array
    {
        return [
            'tool_called' => $toolCalled,
            'context' => $context,
            'fallback_reply' => $fallbackReply,
        ];
    }
}
