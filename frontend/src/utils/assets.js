export const assetStatuses = {
  AVAILABLE: { label: 'Available', badge: 'bg-available-soft text-available', dot: 'bg-available' },
  ASSIGNED: { label: 'Assigned', badge: 'bg-assigned-soft text-assigned', dot: 'bg-assigned' },
  IN_REPAIR: { label: 'In Repair', badge: 'bg-repair-soft text-repair', dot: 'bg-repair' },
  RETIRED: { label: 'Retired', badge: 'bg-retired-soft text-retired', dot: 'bg-retired' },
};

export const assetFields = [
  { key: 'name', label: 'Asset name', maxLength: 150, placeholder: 'e.g. Dell Latitude 5450' },
  { key: 'serial_number', label: 'Serial number', maxLength: 128, placeholder: 'e.g. DL-00482' },
  { key: 'category', label: 'Category', maxLength: 100, placeholder: 'Select a category' },
];

export function prepareAsset(form) {
  const asset = {};
  const errors = {};

  for (const { key, label, maxLength } of assetFields) {
    asset[key] = form[key].trim();

    if (!asset[key]) {
      errors[key] = `${label} is required.`;
    } else if (asset[key].length > maxLength) {
      errors[key] = `${label} must be ${maxLength} characters or fewer.`;
    }
  }

  return { asset, errors };
}

export function summarizeAssets(assets) {
  const counts = { total: assets.length, AVAILABLE: 0, ASSIGNED: 0, IN_REPAIR: 0, RETIRED: 0 };

  for (const { status } of assets) {
    if (Object.hasOwn(assetStatuses, status)) {
      counts[status] += 1;
    }
  }

  return counts;
}

export function getCategories(assets) {
  // Keep one display label for categories that differ only in letter case.
  const categories = new Map();

  for (const { category } of assets) {
    const key = category.toLowerCase();

    if (!categories.has(key)) {
      categories.set(key, category);
    }
  }

  return [...categories.values()].sort((first, second) => first.localeCompare(second));
}

export function filterAssets(assets, { search, status, category }, employeeNames) {
  const term = search.trim().toLowerCase();
  const categoryKey = category.toLowerCase();

  return assets.filter((asset) => {
    if (status && asset.status !== status) return false;
    if (categoryKey && asset.category.toLowerCase() !== categoryKey) return false;

    const fields = [asset.serial_number, asset.name, asset.category, employeeNames.get(asset.assigned_employee_id)];
    return !term || fields.some((value) => value?.toLowerCase().includes(term));
  });
}
