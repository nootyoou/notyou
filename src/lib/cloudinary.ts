// Signed upload to Cloudinary. The signature comes from the `cloudinary-sign`
// Supabase Edge Function, which only answers signed-in admins; the API secret
// never reaches the browser.
import { supabase } from '@/lib/supabase'

export class CloudinaryUploadError extends Error {}

interface SignResponse {
  signature: string
  timestamp: number
  apiKey: string
  uploadPreset: string
  cloudName: string
}

async function getSignature(): Promise<SignResponse> {
  const { data, error } = await supabase.functions.invoke<SignResponse>('cloudinary-sign')
  if (error || !data) throw new CloudinaryUploadError('Not allowed to upload (admin session required).')
  return data
}

export interface UploadOptions {
  onProgress?: (percent: number) => void
  maxSizeMB?: number
}


export function validateImageFile(file: File, maxSizeMB = 5): void {
  if (!file.type.startsWith('image/')) {
    throw new CloudinaryUploadError('Only image files are allowed.')
  }
  const maxBytes = maxSizeMB * 1024 * 1024
  if (file.size > maxBytes) {
    throw new CloudinaryUploadError(`Image is larger than ${maxSizeMB}MB. Pick a smaller file.`)
  }
}

export function uploadToCloudinary(file: File, options: UploadOptions = {}): Promise<string> {
  const { onProgress, maxSizeMB = 5 } = options

  return new Promise(async (resolve, reject) => {
    let sign: SignResponse
    try {
      validateImageFile(file, maxSizeMB)
      sign = await getSignature()
    } catch (err) {
      reject(err)
      return
    }

    const formData = new FormData()
    formData.append('file', file)
    formData.append('upload_preset', sign.uploadPreset)
    formData.append('api_key', sign.apiKey)
    formData.append('timestamp', String(sign.timestamp))
    formData.append('signature', sign.signature)
    // Folder is set on the preset itself (Cloudinary "asset folder"),
    // not passed here — unsigned presets in Dynamic Folder Mode can
    // reject/override requests that also send a `folder` field.

    const xhr = new XMLHttpRequest()
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${sign.cloudName}/image/upload`)

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100))
      }
    }

    xhr.onload = () => {
      try {
        const response = JSON.parse(xhr.responseText)
        if (xhr.status >= 200 && xhr.status < 300 && response.secure_url) {
          resolve(response.secure_url as string)
        } else {
          reject(new CloudinaryUploadError(response.error?.message || 'Upload failed. Try again.'))
        }
      } catch {
        reject(new CloudinaryUploadError('Unexpected response from Cloudinary.'))
      }
    }

    xhr.onerror = () => reject(new CloudinaryUploadError('Network error during upload.'))
    xhr.send(formData)
  })
}
