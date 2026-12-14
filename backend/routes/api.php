<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\BatchReviewController;
use App\Http\Controllers\FoodBatchController;
use App\Http\Controllers\FoodClaimController;
use App\Http\Controllers\SupportChatController;
use App\Http\Middleware\RequireActiveAccount;
use App\Http\Middleware\RequireRole;
use Illuminate\Support\Facades\Route;

// protected routes
Route::middleware(['auth:api', RequireActiveAccount::class])->group(function () {
    // rute auth
    Route::get('/user', [AuthController::class, 'me']);
    Route::patch('/user', [AuthController::class, 'updateProfile']);
    Route::patch('/user/password', [AuthController::class, 'updatePassword']);
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::middleware(RequireRole::class.':penyedia')->group(function () {
        Route::get('/food-batches', [FoodBatchController::class, 'index']);
        Route::post('/food-batches', [FoodBatchController::class, 'store']);
        Route::get('/food-batches/{id}', [FoodBatchController::class, 'show']);
        Route::post('/food-batches/{id}', [FoodBatchController::class, 'update']);
        Route::delete('/food-batches/{id}', [FoodBatchController::class, 'destroy']);
    });

    Route::middleware(RequireRole::class.':admin')->group(function () {
        Route::get('batch_reviews', [BatchReviewController::class, 'index']);
        Route::post('batch_reviews/{id}', [BatchReviewController::class, 'store']);
    });

    Route::middleware(RequireRole::class.':pengelola')->group(function () {
        Route::get('/my-claims', [FoodClaimController::class, 'myClaims']);
        Route::post('/food-claims', [FoodClaimController::class, 'store']);
        Route::get('/food-claims/{id}', [FoodClaimController::class, 'show']);
        Route::post('/food-claims/{id}/complete', [FoodClaimController::class, 'complete']);
        Route::post('/food-claims/{id}/cancel', [FoodClaimController::class, 'cancel']);
    });

    Route::get('/chat/status', [SupportChatController::class, 'status']);
    Route::post('/chat/send', [SupportChatController::class, 'send'])->middleware('throttle:30,1');
    Route::get('/chat/history', [SupportChatController::class, 'history']);
    Route::post('/chat/reset', [SupportChatController::class, 'reset']);
});

// public routes
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:5,1');
Route::get('/available-foods', [FoodBatchController::class, 'available']);
Route::get('/available-foods/{id}', [FoodBatchController::class, 'publicShow'])->whereNumber('id');
