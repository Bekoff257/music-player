// src/firebase/storage.js
// Uploads files to Cloudinary (free tier) instead of Firebase Storage.
// Cloudinary free tier: 25 GB storage + 25 GB bandwidth/month — no credit card needed.
//
// SETUP (one time):
//   1. Sign up free at https://cloudinary.com
//   2. Dashboard → Settings → Upload → Add upload preset
//      • Preset name: music_app  (or anything you like)
//      • Signing mode: Unsigned   ← important
//      • Folder: music_app        (optional, keeps files organised)
//      • Save preset
//   3. Copy your Cloud Name from the dashboard top-left
//   4. Add to your .env:
//        VITE_CLOUDINARY_CLOUD_NAME=your_cloud_name
//        VITE_CLOUDINARY_UPLOAD_PRESET=music_app

const CLOUD_NAME   = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

/**
 * Upload a file to Cloudinary with real-time progress.
 *
 * @param {File}     file       - The File object from <input type="file">
 * @param {string}   folder     - Cloudinary folder, e.g. "audio" or "covers"
 * @param {Function} onProgress - Called with 0–100 number during upload
 * @returns {Promise<string>}     Resolves to the public CDN URL
 */
export const uploadFile = (file, folder, onProgress) => {
  return new Promise((resolve, reject) => {
    if (!CLOUD_NAME || !UPLOAD_PRESET) {
      reject(
        new Error(
          "Cloudinary is not configured. " +
          "Add VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET to your .env file."
        )
      );
      return;
    }

    // Detect resource type: Cloudinary needs "video" for audio files
    const isAudio = file.type.startsWith("audio/") ||
      /\.(mp3|wav|ogg|flac|m4a|aac)$/i.test(file.name);
    const resourceType = isAudio ? "video" : "image"; // Cloudinary uses "video" for audio

    const url = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/${resourceType}/upload`;

    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", UPLOAD_PRESET);
    formData.append("folder", `music_app/${folder}`);

    // Use XMLHttpRequest so we get upload progress events
    const xhr = new XMLHttpRequest();

    xhr.upload.addEventListener("progress", (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    });

    xhr.addEventListener("load", () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText);
          resolve(data.secure_url); // always HTTPS CDN URL
        } catch {
          reject(new Error("Cloudinary returned invalid JSON"));
        }
      } else {
        let msg = `Cloudinary upload failed (${xhr.status})`;
        try {
          const err = JSON.parse(xhr.responseText);
          if (err.error && err.error.message) msg = err.error.message;
        } catch {}
        reject(new Error(msg));
      }
    });

    xhr.addEventListener("error", () => reject(new Error("Network error during upload")));
    xhr.addEventListener("abort", () => reject(new Error("Upload aborted")));

    xhr.open("POST", url);
    xhr.send(formData);
  });
};

/**
 * Cloudinary free-tier deletion requires a server-side signed request,
 * so we just no-op here. Files can be deleted manually from the dashboard.
 */
export const deleteFileByUrl = async (_url) => {
  // No-op on free tier — delete via Cloudinary dashboard if needed
};
