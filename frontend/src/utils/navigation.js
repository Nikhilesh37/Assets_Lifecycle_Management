export const pageTitles = {
  dashboard: 'Dashboard',
  'asset-inventory': 'Asset Inventory',
  'create-asset': 'Create Asset',
  'asset-history': 'Asset History',
  employees: 'Employee List',
  'create-employee': 'Create Employee',
};

export function hrefFor(page, assetId) {
  return `#/${page}${assetId == null ? '' : `/${assetId}`}`;
}

export function readRoute(hash) {
  const [page, assetId] = hash.replace(/^#\/?/, '').split('/');

  return {
    page: Object.hasOwn(pageTitles, page) ? page : 'dashboard',
    assetId: page === 'asset-history' && /^[1-9][0-9]*$/.test(assetId ?? '') ? assetId : '',
  };
}
