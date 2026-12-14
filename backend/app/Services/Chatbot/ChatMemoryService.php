<?php

namespace App\Services\Chatbot;

use App\Models\Mongo\ChatMessage;
use App\Models\Mongo\ChatSession;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use MongoDB\Laravel\Eloquent\Model as MongoEloquentModel;
use Throwable;

/**
 * Mengelola memori percakapan chatbot di MongoDB (native ext-mongodb atau bridge resmi)
 * dengan fallback otomatis ke MySQL.
 */
class ChatMemoryService
{
    public function __construct(
        private readonly RoleAssistantService $roleService,
        private readonly MongoBridgeClient $bridgeClient,
    ) {}

    /**
     * Memeriksa kesiapan koneksi MongoDB melalui ekstensi PHP native atau bridge resmi Node.js.
     */
    public function isMongoReady(): bool
    {
        if (config('chatbot.memory_driver') === 'mysql') {
            return false;
        }

        return $this->isNativeMongoReady() || $this->bridgeClient->isAvailable();
    }

    /**
     * Mengembalikan status environment chatbot & driver penyimpanan aktif untuk user terkait.
     */
    public function getEnvironmentStatus(User $user): array
    {
        $profile = $this->roleService->getRoleProfile($user);
        $mongoReady = $this->isMongoReady();

        return [
            'role' => $profile['role'],
            'assistant_type' => $profile['assistant_type'],
            'assistant_label' => $profile['label'],
            'configured_model' => $profile['model'],
            'quick_prompts' => $profile['quick_prompts'],
            'allowed_tools' => $profile['allowed_tools'],
            'ai_provider' => config('chatbot.provider'),
            'ai_ready' => ! empty(config('chatbot.api_key')),
            'mongodb_extension_loaded' => extension_loaded('mongodb'),
            'mongodb_package_installed' => class_exists(MongoEloquentModel::class),
            'mongodb_bridge_ready' => $this->bridgeClient->isAvailable(),
            'active_memory_driver' => $mongoReady ? 'mongodb' : 'mysql_fallback',
        ];
    }

    /**
     * Mengambil riwayat percakapan terbaru (kronologis lama -> baru).
     */
    public function getHistory(User $user, int $limit = 40): array
    {
        $profile = $this->roleService->getRoleProfile($user);

        if ($this->isMongoReady()) {
            $mongoHistory = $this->isNativeMongoReady()
                ? $this->fetchNativeMongoHistory($user, $profile, $limit)
                : $this->bridgeClient->getHistory((int) $user->id, $profile, $limit);

            if ($mongoHistory !== null) {
                return $mongoHistory;
            }
        }

        return DB::table('support_messages')
            ->where('user_id', $user->id)
            ->latest('id')
            ->limit($limit)
            ->get(['id', 'sender', 'message', 'created_at'])
            ->reverse()
            ->values()
            ->map(fn (object $row) => $this->formatMessageItem(
                id: $row->id,
                sender: $row->sender,
                message: $row->message,
                profile: $profile,
                createdAt: $row->created_at
            ))
            ->all();
    }

    /**
     * Mengambil jendela konteks terakhir untuk dikirim ke model AI.
     */
    public function getContextWindow(User $user): array
    {
        $window = max(2, (int) config('chatbot.context_window', 10));

        return $this->getHistory($user, $window);
    }

    /**
     * Menyimpan sepasang pesan pengguna dan balasan asisten ke MongoDB atau MySQL fallback.
     */
    public function appendExchange(
        User $user,
        string $userMessage,
        string $assistantReply,
        ?string $toolCalled = null,
        ?string $modelUsed = null,
        array $meta = []
    ): array {
        $profile = $this->roleService->getRoleProfile($user);
        $resolvedModel = $modelUsed ?: $profile['model'];

        if ($this->isMongoReady()) {
            $saved = $this->isNativeMongoReady()
                ? $this->appendToNativeMongo(
                    $user,
                    $profile,
                    $userMessage,
                    $assistantReply,
                    $toolCalled,
                    $resolvedModel,
                    $meta
                )
                : $this->bridgeClient->appendExchange(
                    (int) $user->id,
                    $profile,
                    $userMessage,
                    $assistantReply,
                    $toolCalled,
                    $resolvedModel,
                    $meta
                );

            if ($saved !== null) {
                return $saved;
            }
        }

        return $this->appendToMysql(
            $user,
            $profile,
            $userMessage,
            $assistantReply,
            $toolCalled,
            $resolvedModel
        );
    }

    /**
     * Menghapus riwayat sesi percakapan aktif milik pengguna.
     */
    public function resetSession(User $user): void
    {
        $profile = $this->roleService->getRoleProfile($user);

        if ($this->isMongoReady()) {
            if ($this->isNativeMongoReady()) {
                try {
                    $session = ChatSession::where('user_id', (int) $user->id)
                        ->where('role', $profile['role'])
                        ->first();

                    if ($session) {
                        ChatMessage::where('session_id', (string) $session->_id)->delete();
                        $session->delete();
                    }

                    return;
                } catch (Throwable $e) {
                    Log::warning('MongoDB reset fallback to MySQL: '.$e->getMessage());
                }
            } elseif ($this->bridgeClient->resetSession((int) $user->id, $profile)) {
                return;
            }
        }

        DB::table('support_messages')->where('user_id', $user->id)->delete();
    }

    private function isNativeMongoReady(): bool
    {
        $hasConnectionUri = ! empty(
            config('database.connections.mongodb.dsn') ?: config('database.connections.mongodb.host')
        );

        return extension_loaded('mongodb')
            && class_exists(MongoEloquentModel::class)
            && $hasConnectionUri;
    }

    private function fetchNativeMongoHistory(User $user, array $profile, int $limit): ?array
    {
        try {
            $session = $this->getOrCreateMongoSession($user, $profile);
            if (! $session) {
                return null;
            }

            return ChatMessage::where('session_id', (string) $session->_id)
                ->where('role', $profile['role'])
                ->orderBy('created_at', 'desc')
                ->limit($limit)
                ->get()
                ->reverse()
                ->values()
                ->map(fn (ChatMessage $msg) => $this->formatMessageItem(
                    id: (string) $msg->_id,
                    sender: $msg->sender,
                    message: $msg->message,
                    profile: $profile,
                    createdAt: optional($msg->created_at)->toIso8601String(),
                    toolCalled: $msg->tool_called,
                    modelUsed: $msg->model_used
                ))
                ->all();
        } catch (Throwable $e) {
            Log::warning('MongoDB history fallback to MySQL: '.$e->getMessage());

            return null;
        }
    }

    private function appendToNativeMongo(
        User $user,
        array $profile,
        string $userMessage,
        string $assistantReply,
        ?string $toolCalled,
        string $modelUsed,
        array $meta
    ): ?array {
        try {
            $session = $this->getOrCreateMongoSession($user, $profile);
            if (! $session) {
                return null;
            }

            $session->update([
                'model_used' => $modelUsed,
                'last_active_at' => now(),
            ]);

            $userDoc = ChatMessage::create([
                'session_id' => (string) $session->_id,
                'user_id' => (int) $user->id,
                'role' => $profile['role'],
                'assistant_type' => $profile['assistant_type'],
                'sender' => 'user',
                'message' => $userMessage,
                'model_used' => $modelUsed,
            ]);

            $botDoc = ChatMessage::create([
                'session_id' => (string) $session->_id,
                'user_id' => (int) $user->id,
                'role' => $profile['role'],
                'assistant_type' => $profile['assistant_type'],
                'sender' => 'assistant',
                'message' => $assistantReply,
                'tool_called' => $toolCalled,
                'model_used' => $modelUsed,
                'meta' => $meta,
            ]);

            return [
                $this->formatMessageItem(
                    id: (string) $userDoc->_id,
                    sender: 'user',
                    message: $userDoc->message,
                    profile: $profile,
                    createdAt: optional($userDoc->created_at)->toIso8601String()
                ),
                $this->formatMessageItem(
                    id: (string) $botDoc->_id,
                    sender: 'assistant',
                    message: $botDoc->message,
                    profile: $profile,
                    createdAt: optional($botDoc->created_at)->toIso8601String(),
                    toolCalled: $botDoc->tool_called,
                    modelUsed: $botDoc->model_used
                ),
            ];
        } catch (Throwable $e) {
            Log::warning('MongoDB write fallback to MySQL: '.$e->getMessage());

            return null;
        }
    }

    private function appendToMysql(
        User $user,
        array $profile,
        string $userMessage,
        string $assistantReply,
        ?string $toolCalled,
        string $modelUsed
    ): array {
        return DB::transaction(function () use (
            $user,
            $profile,
            $userMessage,
            $assistantReply,
            $toolCalled,
            $modelUsed
        ) {
            $now = now();
            $userId = DB::table('support_messages')->insertGetId([
                'user_id' => $user->id,
                'sender' => 'user',
                'message' => $userMessage,
                'created_at' => $now,
            ]);

            $botId = DB::table('support_messages')->insertGetId([
                'user_id' => $user->id,
                'sender' => 'assistant',
                'message' => $assistantReply,
                'created_at' => $now,
            ]);

            return [
                $this->formatMessageItem(
                    id: $userId,
                    sender: 'user',
                    message: $userMessage,
                    profile: $profile,
                    createdAt: $now->toIso8601String()
                ),
                $this->formatMessageItem(
                    id: $botId,
                    sender: 'assistant',
                    message: $assistantReply,
                    profile: $profile,
                    createdAt: $now->toIso8601String(),
                    toolCalled: $toolCalled,
                    modelUsed: $modelUsed
                ),
            ];
        });
    }

    private function formatMessageItem(
        string|int $id,
        string $sender,
        string $message,
        array $profile,
        ?string $createdAt,
        ?string $toolCalled = null,
        ?string $modelUsed = null
    ): array {
        $item = [
            'id' => $id,
            'sender' => $sender,
            'message' => $message,
            'role' => $profile['role'],
            'assistant_type' => $profile['assistant_type'],
            'created_at' => $createdAt,
        ];

        if ($sender === 'assistant') {
            $item['tool_called'] = $toolCalled;
            $item['model_used'] = $modelUsed;
        }

        return $item;
    }

    private function getOrCreateMongoSession(User $user, array $profile): ?ChatSession
    {
        $session = ChatSession::where('user_id', (int) $user->id)
            ->where('role', $profile['role'])
            ->latest('last_active_at')
            ->first();

        if ($session) {
            return $session;
        }

        return ChatSession::create([
            'user_id' => (int) $user->id,
            'role' => $profile['role'],
            'assistant_type' => $profile['assistant_type'],
            'model_used' => $profile['model'],
            'current_intent' => 'idle',
            'draft_data' => [],
            'last_active_at' => now(),
        ]);
    }
}
