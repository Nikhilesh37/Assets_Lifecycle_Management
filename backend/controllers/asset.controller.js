import { ASSET_CATEGORIES } from '../domain/asset-category.js';
import {
  changeAssetLifecycle,
  createAsset,
  duplicateAsset,
  getAsset,
  listAssetHistory,
  listAssets,
  updateAsset,
} from '../services/asset.service.js';
import {
  assetBody,
  assetFilters,
  assetParams,
  assignBody,
  lifecycleBody,
  returnBody,
} from '../validators/asset.validators.js';

export function getAssetCategories(_request, response) {
  response.json(ASSET_CATEGORIES);
}

export async function getAssets(request, response) {
  response.json(await listAssets(assetFilters.parse(request.query)));
}

export async function getAssetById(request, response) {
  const { id } = assetParams.parse(request.params);
  response.json(await getAsset(id));
}

export async function postAsset(request, response) {
  const asset = await createAsset(assetBody.parse(request.body));

  response.status(201).location(`/api/assets/${asset.id}`).json(asset);
}

export async function postDuplicateAsset(request, response) {
  const { id } = assetParams.parse(request.params);
  const asset = await duplicateAsset(id);

  response.status(201).location(`/api/assets/${asset.id}`).json(asset);
}

export async function putAsset(request, response) {
  const { id } = assetParams.parse(request.params);
  response.json(await updateAsset(id, assetBody.parse(request.body)));
}

export async function getAssetHistory(request, response) {
  const { id } = assetParams.parse(request.params);
  response.json(await listAssetHistory(id));
}

function lifecycleController(action, bodySchema) {
  return async (request, response) => {
    const { id } = assetParams.parse(request.params);
    const input = bodySchema.parse(request.body);

    response.json(await changeAssetLifecycle(id, action, input));
  };
}

export const assignAsset = lifecycleController('assign', assignBody);
export const returnAsset = lifecycleController('return', returnBody);
export const repairAsset = lifecycleController('repair', lifecycleBody);
export const completeAssetRepair = lifecycleController('complete-repair', lifecycleBody);
export const retireAsset = lifecycleController('retire', lifecycleBody);
