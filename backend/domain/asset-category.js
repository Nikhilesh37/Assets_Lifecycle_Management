const categoryAliases = {
  Desktop: ['desktops', 'desktop computer', 'desktop computers', 'workstation', 'workstations'],
  Laptop: [
    'laptops', 'laptop computer', 'laptop computers', 'notebook', 'notebooks', 'notebook computer',
    'notebook computers', 'chromebook', 'chromebooks',
  ],
  'Mobile Phone': ['mobile phones', 'phone', 'phones', 'smartphone', 'smartphones', 'cell phone', 'cell phones'],
  Monitor: ['monitors', 'display', 'displays', 'computer monitor', 'computer monitors'],
  'Network Equipment': ['network device', 'network devices', 'router', 'routers', 'network switch', 'network switches'],
  Other: ['uncategorized', 'miscellaneous'],
  Peripheral: ['peripherals', 'accessory', 'accessories', 'keyboard', 'keyboards', 'mouse', 'mice'],
  Printer: ['printers'],
  Scanner: ['scanners'],
  Server: ['servers'],
  Storage: ['storage device', 'storage devices', 'external drive', 'external drives'],
  Tablet: ['tablets'],
};

export const ASSET_CATEGORIES = Object.freeze(Object.keys(categoryAliases));

function categoryToken(value) {
  return value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[\s_-]+/gu, ' ').trim();
}

const categoriesByToken = new Map(Object.entries(categoryAliases).flatMap(([category, aliases]) =>
  [category, ...aliases].map((name) => [categoryToken(name), category]),
));

export function canonicalAssetCategory(value) {
  return categoriesByToken.get(categoryToken(value));
}

export function assetCategoryKey(value) {
  // Keep unrecognized legacy categories comparable without silently merging them into Other.
  const token = categoryToken(value);
  return categoriesByToken.get(token) ?? token;
}
