<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreOrganicReadingRequest;
use App\Services\OrganicReadingStore;

class OrganicController extends Controller
{
    public function __construct(private OrganicReadingStore $store) {}

    public function storeFromIot(StoreOrganicReadingRequest $request)
    {
        $data = $request->validated();

        $reading = $this->store->save([
            ...$data,
            'recorded_at' => $data['recorded_at'] ?? now()->toIso8601String(),
            'input_source' => 'iot',
            'created_by' => null,
        ]);

        return response()->json(['message' => 'Data sensor diterima', 'data' => $reading], 201);
    }

    public function latest()
    {
        return response()->json(['devices' => $this->store->latest()]);
    }
}
