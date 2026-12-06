import { z } from 'zod';
import { canonicalAssetCategory } from '../domain/asset-category.js';
import { MAX_ASSET_SERIAL_LENGTH } from '../domain/asset-serial.js';
import { AssetStatus } from '../domain/asset-status.js';

const maxId = 4294967295;
const categoryName = z.string().trim().min(1).max(100);
const category = categoryName.transform((value, context) => {
  const canonical = canonicalAssetCategory(value);

  if (!canonical) {
    context.addIssue({ code: 'custom', message: 'Choose a category from the supported asset categories.' });
    return z.NEVER;
  }

  return canonical;
});
const notes = z.string().trim().min(1).max(2000).optional();

export const assetParams = z.object({
  id: z.string().regex(/^[1-9][0-9]*$/).transform(Number).pipe(z.number().int().max(maxId)),
});

export const assetFilters = z.strictObject({
  status: z.enum(AssetStatus).optional(),
  category: categoryName.optional(),
});

export const assetBody = z.strictObject({
  name: z.string().trim().min(1).max(150),
  serial_number: z.string().trim().min(1).max(MAX_ASSET_SERIAL_LENGTH),
  category,
});

export const assignBody = z.strictObject({
  employee_id: z.number().int().positive().max(maxId),
  confirm_same_category: z.boolean().optional(),
  notes,
});

export const returnBody = z.strictObject({
  condition: z.enum(['GOOD', 'DAMAGED']),
  notes,
});

export const lifecycleBody = z.strictObject({ notes }).default({});
