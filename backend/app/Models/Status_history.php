<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Status_history extends Model
{
    protected $table = 'status_histories';

    protected $fillable = [
        'food_batch_id',
        'user_id',
        'old_status',
        'new_status',
        'keterangan',
    ];

    public function foodBatch()
    {
        return $this->belongsTo(Food_batches::class, 'food_batch_id');
    }

    public function pelaku()
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
