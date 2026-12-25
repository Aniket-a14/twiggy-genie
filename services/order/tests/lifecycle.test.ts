import { ORDER_STATUSES } from '@twiggy/contracts';
import { describe, expect, it } from 'vitest';
import { hashConfirmationId, newConfirmationId } from '../src/domain/confirmation.ts';
import { canCancel, nextStatus } from '../src/domain/lifecycle.ts';

describe('order lifecycle', () => {
  it('runs forward one step at a time', () => {
    const path = ['PLACED'];
    for (let status = nextStatus('PLACED'); status; status = nextStatus(status)) path.push(status);
    expect(path).toEqual(['PLACED', 'ACCEPTED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED']);
  });
  it('has nothing after delivered or cancelled', () => {
    expect(nextStatus('DELIVERED')).toBeUndefined();
    expect(nextStatus('CANCELLED')).toBeUndefined();
  });
  it('allows cancellation only before preparation', () => {
    expect(ORDER_STATUSES.filter(canCancel)).toEqual(['PLACED', 'ACCEPTED']);
  });
});

it('makes unguessable confirmation ids and stores only their hash', () => {
  const ids = new Set(Array.from({ length: 1000 }, newConfirmationId));
  expect(ids.size).toBe(1000);
  const [id] = ids;
  expect(hashConfirmationId(id as string)).toMatch(/^[0-9a-f]{64}$/);
});
