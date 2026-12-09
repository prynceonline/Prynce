// Lightweight client-side APK screening. This is not malware or signature verification.
export async function validateApkFile(file) {
  if (!file || typeof file.name !== 'string' || typeof file.size !== 'number') {
    return 'Choose an APK file before uploading.';
  }
  if (!file.name.toLowerCase().endsWith('.apk')) {
    return 'Please choose an Android APK file.';
  }
  if (file.size <= 0 || file.size > 100 * 1024 * 1024) {
    return 'APK files must be larger than 0 bytes and no bigger than 100 MB.';
  }
  if (typeof file.slice !== 'function') {
    return 'This browser cannot inspect the selected file. Please try another browser.';
  }
  const header = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  const isZipContainer = header.length === 4 && header[0] === 0x50 && header[1] === 0x4b &&
    ((header[2] === 0x03 && header[3] === 0x04) ||
     (header[2] === 0x05 && header[3] === 0x06) ||
     (header[2] === 0x07 && header[3] === 0x08));
  return isZipContainer ? null : 'This file does not look like an APK package. Choose a valid Android APK.';
}
