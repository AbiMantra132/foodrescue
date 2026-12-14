<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Food_claim extends Model
{
    //
    protected $table = 'food_claims';

    protected $fillable = [
        'food_batch_id',
        'penerima_id',
        'status',
        'waktu_pengambilan',
        'bukti_foto_penerimaan',
        'notes',
    ];

    public function foodBatch()
    {
        return $this->belongsTo(Food_batches::class, 'food_batch_id');
    }

    public function penerima()
    {
        return $this->belongsTo(User::class, 'penerima_id');
    }
}
