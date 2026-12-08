import assert from 'node:assert/strict';
import test from 'node:test';
import { getErrorMessage } from '../src/lib/errors.ts';

test('getErrorMessage extracts Supabase PostgrestError PGRST205 plain object details', () => {
  const postgrestErr = {
    code: 'PGRST205',
    details: null,
    hint: null,
    message: "Could not find the table 'public.businesses' in the schema cache",
  };
  const msg = getErrorMessage(postgrestErr, 'Unable to load business profile.');
  assert.ok(msg.includes('PGRST205'));
  assert.ok(msg.includes('public.businesses'));
  assert.ok(msg.includes('SQL Editor'));
});

test('getErrorMessage extracts code + message + hint from other Supabase objects', () => {
  const rlsErr = {
    code: '42501',
    message: 'new row violates row-level security policy for table "businesses"',
    hint: 'Check auth.uid() = user_id',
  };
  const msg = getErrorMessage(rlsErr, 'Fallback');
  assert.equal(
    msg,
    '[42501] new row violates row-level security policy for table "businesses" — Check auth.uid() = user_id'
  );
});

test('getErrorMessage handles standard Error and fallback cleanly', () => {
  assert.equal(getErrorMessage(new Error('Network down'), 'Fallback'), 'Network down');
  assert.equal(getErrorMessage(null, 'Fallback'), 'Fallback');
});
