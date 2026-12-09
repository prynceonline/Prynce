export async function sha256File(file, cryptoProvider = globalThis.crypto) {
  if (!file || typeof file.arrayBuffer !== 'function') {
    throw new TypeError('A readable file is required to calculate its SHA-256 checksum.');
  }
  if (!cryptoProvider?.subtle?.digest) {
    throw new Error('This browser does not support secure file checksum calculation.');
  }
  const digest = await cryptoProvider.subtle.digest('SHA-256', await file.arrayBuffer());
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}
