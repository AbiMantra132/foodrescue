<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('food_batches', function (Blueprint $table) {
            $table->id();
            $table->foreignId('penyedia_id')->constrained('users')->onDelete('cascade');
            $table->string('nama');
            $table->text('description');
            $table->enum('kategori', ['makanan_matang', 'bahan_mentah']);
            $table->string("source_waste");
            $table->decimal('berat', 8, 2);
            $table->string("foto_makanan");
            $table->enum('status', ['tersedia', 'tidak tersedia'])->default('tersedia');
            $table->boolean('is_picked')->default(false);
            $table->dateTime('pickup_deadline');
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('food_batches');
    }
};
