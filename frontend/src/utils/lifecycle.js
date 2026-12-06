// Mirror the backend transition rules for menu availability. The API still validates every action.
export const lifecycleActions = {
  assign: { label: 'Assign', title: 'Assign Asset', allowedFrom: ['AVAILABLE'], success: 'Asset assigned' },
  return: { label: 'Return', title: 'Return Asset', allowedFrom: ['ASSIGNED'], success: 'Asset returned' },
  repair: {
    label: 'Send to repair',
    title: 'Send Asset to Repair',
    allowedFrom: ['AVAILABLE', 'ASSIGNED'],
    success: 'Asset sent to repair',
  },
  'complete-repair': {
    label: 'Complete repair',
    title: 'Complete Asset Repair',
    allowedFrom: ['IN_REPAIR'],
    success: 'Repair completed',
    failure: 'Could not complete repair',
  },
  retire: {
    label: 'Retire',
    title: 'Retire Asset',
    allowedFrom: ['AVAILABLE', 'ASSIGNED', 'IN_REPAIR'],
    success: 'Asset retired',
  },
};

export function canApplyAction(status, action) {
  return Object.hasOwn(lifecycleActions, action) && lifecycleActions[action].allowedFrom.includes(status);
}
