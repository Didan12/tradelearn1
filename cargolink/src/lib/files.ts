import { useQuery } from '@tanstack/react-query'
import { ok, supabase } from './supabase'

/** Shrinks a photo in the browser so uploads work on slow mobile connections. */
export async function shrink(file: File, max: number, quality: number): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => { throw new Error('This photo could not be read. Use a JPG or PNG file.') })
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k)
  const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height)
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('This photo could not be read. Use a JPG or PNG file.'))), 'image/jpeg', quality))
}
export async function uploadProductImage(companyId: string, productId: string, file: File) {
  const base = `${companyId}/${productId}/${crypto.randomUUID()}`, path = `${base}.jpg`, thumb_path = `${base}-t.jpg`
  const [big, small] = await Promise.all([shrink(file, 1280, 0.78), shrink(file, 240, 0.7)])
  const opts = { contentType: 'image/jpeg', cacheControl: '31536000' }
  await Promise.all([ok(supabase.storage.from('product-images').upload(path, big, opts) as never), ok(supabase.storage.from('product-images').upload(thumb_path, small, opts) as never)])
  await ok(supabase.from('product_images').insert({ product_id: productId, path, thumb_path }).select())
}
const MIME: Record<string, string> = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', csv: 'text/csv', xls: 'application/vnd.ms-excel', doc: 'application/msword',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }
export const ACCEPT = Object.keys(MIME).map((e) => `.${e}`).join(',')
export async function uploadDocument(companyId: string, file: File, row: object) {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '', type = MIME[ext]
  if (!type) throw new Error('This file type is not supported.')
  if (file.size > 15 * 1048576) throw new Error('Files must be smaller than 15 MB.')
  const body = type.startsWith('image/') && file.size > 1e6 ? await shrink(file, 2200, 0.82) : file
  const path = `${companyId}/${crypto.randomUUID()}.${ext}`
  await ok(supabase.storage.from('documents').upload(path, body, { contentType: body === file ? type : 'image/jpeg' }) as never)
  return (await ok(supabase.from('documents').insert({ title: file.name, ...row, storage_path: path, mime_type: body === file ? type : 'image/jpeg', size_bytes: body.size, uploaded_by_company: companyId }).select('id').single())) as { id: string }
}
export async function openDocument(path: string, title: string) {
  const ext = path.split('.').pop()
  const { signedUrl } = (await ok(supabase.storage.from('documents').createSignedUrl(path, 120, { download: title.endsWith(`.${ext}`) ? title : `${title}.${ext}` }) as never)) as { signedUrl: string }
  const a = document.createElement('a'); a.href = signedUrl; a.rel = 'noopener'; a.click()
}

// One request signs every thumbnail asked for in the same moment.
let queue: { path: string; done: (u: string | null) => void }[] = []
function sign(path: string): Promise<string | null> {
  return new Promise((done) => {
    if (!queue.length) setTimeout(async () => {
      const batch = queue; queue = []
      const { data } = await supabase.storage.from('product-images').createSignedUrls([...new Set(batch.map((b) => b.path))], 3600)
      for (const b of batch) b.done(data?.find((d) => d.path === b.path)?.signedUrl ?? null)
    }, 15)
    queue.push({ path, done })
  })
}
export const useImage = (path: string | null | undefined) => useQuery({ queryKey: ['img', path], queryFn: () => sign(path!), enabled: Boolean(path), staleTime: 50 * 60000, meta: { still: true } }).data
