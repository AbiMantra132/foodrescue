<?php

namespace App\Models\Mongo;

use MongoDB\Laravel\Eloquent\Model;

/**
 * Sesi percakapan chatbot per pengguna & peran di MongoDB.
 */
class ChatSession extends Model
{
    protected $connection = 'mongodb';

    protected $table = 'chat_sessions';

    protected $fillable = [
        'user_id',
        'role',
        'assistant_type',
        'model_used',
        'current_intent',
        'draft_data',
        'last_active_at',
    ];

    protected function casts(): array
    {
        return [
            'user_id' => 'integer',
            'draft_data' => 'array',
            'last_active_at' => 'datetime',
        ];
    }

    public function messages()
    {
        return $this->hasMany(ChatMessage::class, 'session_id', '_id');
    }
}
