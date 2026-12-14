<?php

namespace App\Http\Controllers;

use App\Services\Chatbot\AiGatewayService;
use App\Services\Chatbot\ChatMemoryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Endpoint REST untuk mengelola status, riwayat, pengiriman pesan, dan reset sesi chatbot per peran.
 */
class SupportChatController extends Controller
{
    public function __construct(
        private readonly ChatMemoryService $memoryService,
        private readonly AiGatewayService $aiGateway,
    ) {}

    /**
     * Mengembalikan profil asisten aktif, kesiapan token AI, serta driver memori (MongoDB/MySQL).
     */
    public function status(Request $request): JsonResponse
    {
        return response()->json([
            'data' => $this->memoryService->getEnvironmentStatus($request->user()),
        ]);
    }

    /**
     * Memuat metadata asisten dan riwayat pesan terakhir milik pengguna.
     */
    public function history(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json([
            'data' => [
                'assistant' => $this->memoryService->getEnvironmentStatus($user),
                'messages' => $this->memoryService->getHistory($user, 40),
            ],
        ]);
    }

    /**
     * Memproses pesan baru pengguna dan menyimpannya bersama balasan asisten.
     */
    public function send(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'message' => 'required|string|max:2000',
        ]);

        $user = $request->user();
        $message = trim($validated['message']);
        $history = $this->memoryService->getContextWindow($user);

        $result = $this->aiGateway->generateReply($user, $message, $history);

        [$userEntry, $assistantEntry] = $this->memoryService->appendExchange(
            $user,
            $message,
            $result['reply'],
            $result['tool_called'],
            $result['model_used'],
            ['mode' => $result['mode']]
        );

        return response()->json([
            'data' => [
                'assistant' => $this->memoryService->getEnvironmentStatus($user),
                'reply' => $result['reply'],
                'tool_called' => $result['tool_called'],
                'model_used' => $result['model_used'],
                'mode' => $result['mode'],
                'user_message' => $userEntry,
                'assistant_message' => $assistantEntry,
            ],
        ], 201);
    }

    /**
     * Menghapus riwayat sesi percakapan aktif pengguna.
     */
    public function reset(Request $request): JsonResponse
    {
        $this->memoryService->resetSession($request->user());

        return response()->json([
            'message' => 'Riwayat sesi chatbot berhasil direset.',
        ]);
    }
}
