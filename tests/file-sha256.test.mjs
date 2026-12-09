import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { sha256File } from '../src/lib/file-sha256.js';

test('calculates a stable SHA-256 checksum for a file', async () => {
  const file = new Blob(['ACTIVE private APK checksum test']);
  const checksum = await sha256File(file, webcrypto);
  assert.equal(checksum, '5f97af3e28ee4a828c7cebd7c0a05b9abec982320c1f1d840037dc9c412d3478');
  assert.match(checksum, /^[a-f0-9]{64}$/);
});

test('rejects missing or unreadable file input', async () => {
  await assert.rejects(() => sha256File(null, webcrypto), /readable file is required/i);
});

test('reports unsupported secure digest implementations', async () => {
  await assert.rejects(() => sha256File(new Blob(['test']), {}), /does not support secure file checksum/i);
});
