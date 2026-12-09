import test from 'node:test';
import assert from 'node:assert/strict';
import { validateApkFile } from '../src/lib/apk-file-validation.js';

function fakeFile(name, size, bytes = [0x50, 0x4b, 0x03, 0x04]) {
  return { name, size, slice: () => ({ arrayBuffer: async () => new Uint8Array(bytes).buffer }) };
}

test('accepts a ZIP-container APK candidate', async () => {
  assert.equal(await validateApkFile(fakeFile('sample.apk', 2048)), null);
});
test('rejects non-APK extensions', async () => {
  assert.match(await validateApkFile(fakeFile('sample.zip', 2048)), /Android APK/);
});
test('rejects empty and oversized files', async () => {
  assert.match(await validateApkFile(fakeFile('empty.apk', 0)), /larger than 0/);
  assert.match(await validateApkFile(fakeFile('large.apk', 104857601)), /100 MB/);
});
test('rejects files without ZIP signatures', async () => {
  assert.match(await validateApkFile(fakeFile('fake.apk', 2048, [0, 1, 2, 3])), /does not look like an APK/);
});
test('rejects missing file input', async () => {
  assert.match(await validateApkFile(null), /Choose an APK/);
});
