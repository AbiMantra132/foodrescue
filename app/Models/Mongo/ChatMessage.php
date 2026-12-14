<?php

namespace App\Models\Mongo;

use MongoDB\Laravel\Eloquent\Model;

/**
 * Riwayat pesan percakapan chatbot per sesi di MongoDB.
 */
class ChatMessage extends Model
{
    protected $connection = 'mongodb';

    protected $table = 'chat_messages';

    protected $fillable = [
        'session_id',
        'user_id',
        'role',
        'assistant_type',
        'sender',
        'message',
        'tool_called',
        'model_used',
        'meta',
    ];

    protected function casts(): array
    {
        return [
            'user_id' => 'integer',
            'meta' => 'array',
        ];
    }

    public function session()
    {
        return $this->belongsTo(ChatSession::class, 'session_id', '_id');
    }
}
