const cloudinary = require('cloudinary').v2;

function configure() {
  const names = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'];
  if (names.some(name => !process.env[name])) {
    throw new Error('Cloudinary credentials are missing in the backend .env');
  }
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

async function uploadProfileImage(buffer) {
  configure();
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({
      folder: process.env.CLOUDINARY_FOLDER || 'parth/profiles',
      resource_type: 'image',
      allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif'],
      transformation: [{ width: 800, height: 800, crop: 'limit' }],
    }, (error, result) => error ? reject(error) : resolve(result));
    stream.on('error', reject);
    stream.end(buffer);
  });
}

async function deleteProfileImage(publicId) {
  if (!publicId) return;
  configure();
  await cloudinary.uploader.destroy(publicId, { resource_type: 'image', invalidate: true });
}

module.exports = { uploadProfileImage, deleteProfileImage };
