// Browser only: the three upload steps (ask for a URL, PUT to R2, confirm on the server).
import { confirmUploadFn, requestUploadFn } from '../media.fn'
import type { RequestUploadInput } from '../media.schema'

export type UploadResult =
  | { ok: true; item: Extract<Awaited<ReturnType<typeof confirmUploadFn>>, { ok: true }>['item'] }
  | { ok: false; message: string }

export type MediaErrorCode = Extract<
  Awaited<ReturnType<typeof requestUploadFn>>,
  { ok: false }
>['code']

export const MEDIA_ERRORS: Record<MediaErrorCode, string> = {
  no_invitation: 'Undangan Anda belum tersedia. Hubungi admin Temukala.',
  not_found: 'File tidak ditemukan. Coba unggah lagi.',
  quota_images: 'Batas 40 foto sudah tercapai. Hapus foto yang tidak dipakai dulu.',
  quota_audio: 'Hanya boleh 1 musik. Hapus musik lama dulu.',
  quota_bytes: 'Batas penyimpanan 100 MB sudah tercapai. Hapus media yang tidak dipakai dulu.',
  upload_missing: 'Unggahan belum sampai. Periksa koneksi, lalu coba lagi.',
  upload_expired: 'Waktu unggah habis. Coba unggah lagi.',
  invalid_file: 'File tidak valid atau rusak. Gunakan file lain.',
  in_use: 'Media ini masih dipakai di undangan.',
}
const NETWORK_ERROR = 'Gagal mengunggah. Periksa koneksi, lalu coba lagi.'

export async function uploadMedia(upload: RequestUploadInput, body: Blob): Promise<UploadResult> {
  try {
    const requested = await requestUploadFn({ data: upload })
    if (!requested.ok) return { ok: false, message: MEDIA_ERRORS[requested.code] }

    const put = await fetch(requested.uploadUrl, {
      method: 'PUT',
      headers: { 'content-type': requested.contentType },
      body,
    })
    if (!put.ok) return { ok: false, message: NETWORK_ERROR }

    const confirmed = await confirmUploadFn({ data: { mediaId: requested.mediaId } })
    if (!confirmed.ok) return { ok: false, message: MEDIA_ERRORS[confirmed.code] }
    return { ok: true, item: confirmed.item }
  } catch {
    return { ok: false, message: NETWORK_ERROR }
  }
}
