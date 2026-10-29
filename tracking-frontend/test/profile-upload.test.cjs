const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ts = require('typescript');
const root = path.dirname(require.resolve('../package.json'));
function load(source, imports) {
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const exports = {};
  vm.runInNewContext(output, { exports, require: name => imports[name], FormData, Blob, TextEncoder, console, Uint8Array, fetch: (...args) => imports.fetch(...args) });
  return exports;
}
function service(fetch) {
  class LocalFile extends File {
    constructor(uri) { super(['test image bytes'], uri.split('/').pop(), { type: 'image/jpeg' }); }
  }
  return load(fs.readFileSync(path.join(root, 'src/services/userService.js'), 'utf8'), {
    'expo-file-system': { File: LocalFile }, '@/src/config/api': { SERVER_URL: 'http://localhost:8082' },
    './authService': { getAuthToken: async () => 'test-token' }, fetch,
  });
}
test('profile photo becomes a Blob/File part accepted by the actual Expo 58 converter', async () => {
  const converter = load(fs.readFileSync(path.join(root, 'node_modules/expo/build/winter/fetch/convertFormData.js'), 'utf8'), {
    '../../utils/blobUtils': { blobToArrayBufferAsync: blob => blob.arrayBuffer() },
  });
  const api = service(async (url, request) => {
    assert.equal(request.method, 'PUT');
    assert.equal(request.headers.Authorization, 'Bearer test-token');
    assert.equal(request.headers['Content-Type'], undefined);
    const part = request.body.get('profile_image');
    assert.ok(part instanceof Blob);
    assert.equal(part.name, 'photo.jpg');
    assert.equal(part.type, 'image/jpeg');
    assert.equal(request.body.get('name'), 'Test User');
    const { body } = await converter.convertFormDataAsync(request.body, 'test-boundary');
    const multipart = new TextDecoder().decode(body);
    assert.match(multipart, /filename="photo.jpg"/);
    assert.match(multipart, /test image bytes/);
    return { ok: true, json: async () => ({ success: true }) };
  });
  assert.equal((await api.updateProfile('Test User', '0771234567', 'file:///cache/photo.jpg')).success, true);
});
test('existing Cloudinary photo is not re-uploaded and server errors are surfaced', async () => {
  const api = service(async (url, request) => {
    assert.equal(request.body.has('profile_image'), false);
    return { ok: false, json: async () => ({ message: 'Upload unavailable' }) };
  });
  await assert.rejects(api.updateProfile('Test User', '0771234567', 'https://res.cloudinary.com/test/photo.jpg'), /Upload unavailable/);
});
