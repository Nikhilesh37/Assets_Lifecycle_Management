import { AssetStatus } from '../domain/asset-status.js';

const lifecycleActions = {
  assign: {
    allowedFrom: [AssetStatus.AVAILABLE],
    eventType: 'ASSIGNED',
    nextStatus: () => AssetStatus.ASSIGNED,
  },
  return: {
    allowedFrom: [AssetStatus.ASSIGNED],
    eventType: 'RETURNED',
    nextStatus: ({ condition }) => {
      if (condition === 'GOOD') return AssetStatus.AVAILABLE;
      if (condition === 'DAMAGED') return AssetStatus.IN_REPAIR;
      return null;
    },
  },
  repair: {
    allowedFrom: [AssetStatus.AVAILABLE, AssetStatus.ASSIGNED],
    eventType: 'SENT_TO_REPAIR',
    nextStatus: () => AssetStatus.IN_REPAIR,
  },
  'complete-repair': {
    allowedFrom: [AssetStatus.IN_REPAIR],
    eventType: 'REPAIR_COMPLETED',
    nextStatus: () => AssetStatus.AVAILABLE,
  },
  retire: {
    allowedFrom: [AssetStatus.AVAILABLE, AssetStatus.ASSIGNED, AssetStatus.IN_REPAIR],
    eventType: 'RETIRED',
    nextStatus: () => AssetStatus.RETIRED,
  },
};

export function validateAssetTransition(currentStatus, action, input = {}) {
  if (!Object.hasOwn(lifecycleActions, action)) {
    return null;
  }

  const { allowedFrom, eventType, nextStatus } = lifecycleActions[action];

  if (!allowedFrom.includes(currentStatus)) {
    return null;
  }

  const status = nextStatus(input);
  return status === null ? null : { status, eventType };
}
