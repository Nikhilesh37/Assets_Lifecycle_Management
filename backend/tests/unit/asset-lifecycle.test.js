import { validateAssetTransition } from '../../services/asset-lifecycle.js';

const statuses = ['AVAILABLE', 'ASSIGNED', 'IN_REPAIR', 'RETIRED'];

const scenarios = [
  ['assign', {}, 'ASSIGNED', ['ASSIGNED', null, null, null]],
  ['return', { condition: 'GOOD' }, 'RETURNED', [null, 'AVAILABLE', null, null]],
  ['return', { condition: 'DAMAGED' }, 'RETURNED', [null, 'IN_REPAIR', null, null]],
  ['repair', {}, 'SENT_TO_REPAIR', ['IN_REPAIR', 'IN_REPAIR', null, null]],
  ['complete-repair', {}, 'REPAIR_COMPLETED', [null, null, 'AVAILABLE', null]],
  ['retire', {}, 'RETIRED', ['RETIRED', 'RETIRED', 'RETIRED', null]],
];

const cases = scenarios.flatMap(([action, input, eventType, targets]) =>
  statuses.map((from, index) => {
    const to = targets[index];

    return {
      label: [action, input.condition, 'from', from, 'to', to ?? 'rejected'].filter(Boolean).join(' '),
      action,
      input,
      from,
      expected: to === null ? null : { status: to, eventType },
    };
  }),
);

describe('validateAssetTransition', () => {
  test.each(cases)('$label', ({ from, action, input, expected }) => {
    expect(validateAssetTransition(from, action, input)).toEqual(expected);
  });

  test('rejects a return without a recognized condition', () => {
    expect(validateAssetTransition('ASSIGNED', 'return')).toBeNull();
    expect(validateAssetTransition('ASSIGNED', 'return', { condition: 'UNKNOWN' })).toBeNull();
  });

  test('rejects unknown actions and statuses', () => {
    expect(validateAssetTransition('AVAILABLE', 'unknown')).toBeNull();
    expect(validateAssetTransition('UNKNOWN', 'assign')).toBeNull();
  });
});
