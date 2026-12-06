import { Router } from 'express';
import {
  assignAsset,
  completeAssetRepair,
  getAssetById,
  getAssetCategories,
  getAssetHistory,
  getAssets,
  postAsset,
  postDuplicateAsset,
  putAsset,
  repairAsset,
  retireAsset,
  returnAsset,
} from '../controllers/asset.controller.js';

export const assetRouter = Router();

assetRouter.get('/', getAssets);
assetRouter.post('/', postAsset);
assetRouter.get('/categories', getAssetCategories);
assetRouter.get('/:id', getAssetById);
assetRouter.put('/:id', putAsset);
assetRouter.get('/:id/history', getAssetHistory);
assetRouter.post('/:id/duplicate', postDuplicateAsset);
assetRouter.post('/:id/assign', assignAsset);
assetRouter.post('/:id/return', returnAsset);
assetRouter.post('/:id/repair', repairAsset);
assetRouter.post('/:id/complete-repair', completeAssetRepair);
assetRouter.post('/:id/retire', retireAsset);
