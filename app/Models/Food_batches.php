<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;

class Food_batches extends Model
{
    protected $table = 'food_batches';

    protected $appends = ['foto_url'];

    public function getFotoUrlAttribute(): ?string
    {
        $photo = $this->foto_makanan;

        if (! $photo) {
            return null;
        }

        return preg_match('#^https?://#i', $photo) ? $photo : Storage::disk('public')->url($photo);
    }

    protected function casts(): array
    {
        return [
            'is_picked' => 'boolean',
            'pickup_deadline' => 'datetime',
        ];
    }

    protected function pickupDeadline(): Attribute
    {
        return Attribute::make(
            set: fn ($value) => Carbon::parse($value)->utc()->format('Y-m-d H:i:s'),
        );
    }

    protected $fillable = [
        'penyedia_id',
        'nama',
        'description',
        'kategori',
        'source_waste',
        'berat',
        'foto_makanan',
        'status',
        'is_picked',
        'pickup_deadline',
    ];

    public function reviews()
    {
        return $this->hasMany(Batches_Review::class, 'food_batch_id');
    }

    public function latestReview()
    {
        return $this->hasOne(Batches_Review::class, 'food_batch_id')->latestOfMany();
    }

    public function claims()
    {
        return $this->hasMany(Food_claim::class, 'food_batch_id');
    }

    public function scopeClaimable(Builder $query): Builder
    {
        return $query->where('status', 'tersedia')
            ->where('is_picked', false)
            ->where('pickup_deadline', '>', now())
            ->whereHas('latestReview', fn (Builder $review) => $review->where('decision', 'APPROVED'))
            ->whereDoesntHave('claims', fn (Builder $claim) => $claim->whereIn('status', ['APPROVED', 'COMPLETED']));
    }

    public function penyedia()
    {
        return $this->belongsTo(User::class, 'penyedia_id');
    }
}
