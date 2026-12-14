<?php

namespace App\Services\Chatbot;

use App\Models\User;

/**
 * Mengelola profil asisten AI dan penyusunan payload prompt berdasarkan peran pengguna.
 */
class RoleAssistantService
{
    /**
     * Memetakan peran pengguna ke kunci konfigurasi chatbot (penyedia, pengelola, admin).
     */
    public function resolveRoleKey(User|string $userOrRole): string
    {
        $role = $userOrRole instanceof User ? $userOrRole->role : $userOrRole;
        $normalized = strtolower(trim((string) $role));

        if ($normalized === 'penerima') {
            $normalized = 'pengelola';
        }

        return array_key_exists($normalized, config('chatbot.roles', []))
            ? $normalized
            : 'pengelola';
    }

    /**
     * Mengambil konfigurasi model, prompt cepat, serta batasan tool untuk peran terkait.
     */
    public function getRoleProfile(User|string $userOrRole): array
    {
        $roleKey = $this->resolveRoleKey($userOrRole);
        $config = config("chatbot.roles.{$roleKey}", []);

        return [
            'role' => $roleKey,
            'assistant_type' => $config['assistant_type'] ?? "{$roleKey}_assistant",
            'label' => $config['label'] ?? 'Asisten FoodRescue',
            'model' => $config['model'] ?: config('chatbot.roles.pengelola.model', 'gpt-4o-mini'),
            'temperature' => (float) ($config['temperature'] ?? 0.3),
            'max_tokens' => (int) ($config['max_tokens'] ?? 700),
            'allowed_tools' => $config['allowed_tools'] ?? [],
            'quick_prompts' => $config['quick_prompts'] ?? [],
            'system_prompt' => (string) ($config['system_prompt'] ?? ''),
        ];
    }

    /**
     * Menyusun array pesan format chat-completions (system + history + user).
     */
    public function buildMessagesPayload(User $user, array $history, string $userMessage, ?string $toolContext = null): array
    {
        $profile = $this->getRoleProfile($user);
        $systemLines = [
            $profile['system_prompt'],
            'Aturan tampilan: balas hanya dalam teks polos yang rapi. Jangan pernah memakai format Markdown seperti **tebal**, *miring*, __garis bawah__, # judul, atau backtick. Gunakan angka (1., 2., 3.) atau tanda strip (-) untuk daftar.',
            "Pengguna saat ini: {$user->name} (role: {$profile['role']}, id: {$user->id}).",
        ];

        if ($toolContext) {
            $systemLines[] = "Data sistem terkini:\n{$toolContext}";
        }

        $messages = [
            ['role' => 'system', 'content' => implode("\n\n", $systemLines)],
        ];

        foreach ($history as $item) {
            $sender = $item['sender'] ?? 'user';
            if (! in_array($sender, ['user', 'assistant'], true)) {
                continue;
            }

            $messages[] = [
                'role' => $sender,
                'content' => (string) ($item['message'] ?? ''),
            ];
        }

        $messages[] = [
            'role' => 'user',
            'content' => $userMessage,
        ];

        return $messages;
    }
}
