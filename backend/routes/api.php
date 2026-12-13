<?php

use App\Http\Controllers\Api\OrganicController;
use App\Http\Middleware\VerifyIotApiKey;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

// Penerimaan data dari ESP32 (wajib X-API-Key, maks. 60 request/menit)
Route::post('/iot/organic', [OrganicController::class, 'storeFromIot'])
    ->middleware(['throttle:60,1', VerifyIotApiKey::class]);

// Layanan data publik untuk web
Route::get('/organic/latest', [OrganicController::class, 'latest']);
