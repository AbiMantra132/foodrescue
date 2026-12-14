<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Batches_Review extends Model
{
    //
    protected $table = 'batches_reviews';

    protected $fillable = [
        'food_batch_id',
        'reviewer_id',
        'review',
        'decision',
    ];

    public function foodBatch()
    {
        return $this->belongsTo(Food_batches::class, 'food_batch_id');
    }

    public function reviewer()
    {
        return $this->belongsTo(User::class, 'reviewer_id');
    }
}
