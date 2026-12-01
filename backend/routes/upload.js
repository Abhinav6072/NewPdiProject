const express = require('express');
const crypto = require('crypto');
const CompanySettings = require('../models/CompanySettings');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

/**
 * Signed image upload to Cloudinary when CLOUDINARY_CLOUD_NAME + API_KEY + API_SECRET
 * are configured; gracefully returns the validated data URL fallback otherwise.
 */
router.post('/image', authenticate, authorize('Admin', 'Inspector'), async (req, res) => {
  try {
    const { imageData, folder = 'pdi360' } = req.body;
    if (!imageData || typeof imageData !== 'string') {
      return res.status(400).json({ message: 'imageData is required' });
    }

    const settings = await CompanySettings.findOne({ tenantId: 'default' }).select('cloudinaryCloudName');
    const cloudName = (process.env.CLOUDINARY_CLOUD_NAME || settings?.cloudinaryCloudName || '').trim();
    const apiKey = (process.env.CLOUDINARY_API_KEY || '').trim();
    const apiSecret = (process.env.CLOUDINARY_API_SECRET || '').trim();

    if (!cloudName || !apiKey || !apiSecret) {
      return res.json({
        url: imageData,
        storage: 'inline-compressed',
        note: 'Set Cloudinary Cloud Name in Admin > Business & Team Settings to store images on Cloudinary CDN.',
      });
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const paramsToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash('sha1').update(paramsToSign).digest('hex');

    const form = new FormData();
    form.append('file', imageData);
    form.append('folder', folder);
    form.append('timestamp', String(timestamp));
    form.append('api_key', apiKey);
    form.append('signature', signature);

    const resp = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`, {
      method: 'POST',
      body: form,
    });
    const data = await resp.json();

    if (!resp.ok || !data.secure_url) {
      return res.status(400).json({
        message: data?.error?.message || 'Cloudinary upload failed. Check your Cloud Name.',
      });
    }

    res.json({
      url: data.secure_url,
      publicId: data.public_id,
      storage: 'cloudinary',
    });
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ message: 'Image upload failed' });
  }
});

module.exports = router;
