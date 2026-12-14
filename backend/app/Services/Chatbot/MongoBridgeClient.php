<?php

namespace App\Services\Chatbot;

use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Process;
use Throwable;

/**
 * Menjalankan operasi MongoDB Atlas melalui driver resmi MongoDB (Node.js)
 * ketika runtime PHP lokal tidak mendukung ekstensi DLL dinamis (mis. Herd Lite).
 */
class MongoBridgeClient
{
    public function isAvailable(): bool
    {
        $uri = (string) config('database.connections.mongodb.dsn', '');

        return $uri !== ''
            && is_file($this->scriptPath())
            && is_file(base_path('scripts/mongo-bridge/node_modules/mongodb/package.json'));
    }

    public function ping(): bool
    {
        $response = $this->execute('ping');

        return (bool) ($response['ok'] ?? false);
    }

    public function getHistory(int $userId, array $profile, int $limit): ?array
    {
        $response = $this->execute('history', [
            'user_id' => $userId,
            'role' => $profile['role'],
            'assistant_type' => $profile['assistant_type'],
            'model_used' => $profile['model'],
            'limit' => $limit,
        ]);

        return is_array($response['messages'] ?? null) ? $response['messages'] : null;
    }

    public function appendExchange(
        int $userId,
        array $profile,
        string $userMessage,
        string $assistantReply,
        ?string $toolCalled,
        string $modelUsed,
        array $meta = []
    ): ?array {
        $response = $this->execute('append', [
            'user_id' => $userId,
            'role' => $profile['role'],
            'assistant_type' => $profile['assistant_type'],
            'user_message' => $userMessage,
            'assistant_reply' => $assistantReply,
            'tool_called' => $toolCalled,
            'model_used' => $modelUsed,
            'meta' => $meta,
        ]);

        return is_array($response['entries'] ?? null) ? $response['entries'] : null;
    }

    public function resetSession(int $userId, array $profile): bool
    {
        $response = $this->execute('reset', [
            'user_id' => $userId,
            'role' => $profile['role'],
        ]);

        return (bool) ($response['ok'] ?? false);
    }

    private function execute(string $action, array $params = []): ?array
    {
        if (! $this->isAvailable()) {
            return null;
        }

        $payload = array_merge($params, [
            'action' => $action,
            'uri' => (string) config('database.connections.mongodb.dsn'),
            'database' => (string) config('database.connections.mongodb.database', 'foodrescue_chatbot'),
        ]);

        try {
            $result = Process::timeout(12)
                ->input((string) json_encode($payload, JSON_UNESCAPED_UNICODE))
                ->run(['node', $this->scriptPath()]);

            if (! $result->successful()) {
                Log::warning('MongoDB bridge error: '.trim($result->errorOutput()));

                return null;
            }

            $decoded = json_decode($result->output(), true);

            return is_array($decoded) ? $decoded : null;
        } catch (Throwable $e) {
            Log::warning('MongoDB bridge exception: '.$e->getMessage());

            return null;
        }
    }

    private function scriptPath(): string
    {
        return base_path('scripts/mongo-bridge/bridge.mjs');
    }
}
