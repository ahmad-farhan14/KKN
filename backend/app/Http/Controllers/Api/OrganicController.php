<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreOrganicReadingRequest;
use App\Services\OrganicReadingProcessor;
use App\Services\OrganicReadingStore;

class OrganicController extends Controller
{
    public function __construct(
        private OrganicReadingStore $store,
        private OrganicReadingProcessor $processor,
    ) {}

    public function storeFromIot(StoreOrganicReadingRequest $request)
    {
        $reading = $this->store->save([
            ...$this->processor->process($request->validated()),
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
