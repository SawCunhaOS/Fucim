/** Gives the person a file made on the device. Nothing is uploaded. */
export function download(name: string, content: string, type: string) {
  save(name, new Blob([content], { type: `${type};charset=utf-8` }));
}
function save(name: string, file: Blob) {
  const url = URL.createObjectURL(file), a = document.createElement('a');
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
/** How a saved PDF starts. */
export const PDF = 'data:application/pdf;base64,';
export const isPdf = (data: string) => data.startsWith(PDF);
const pdfBlob = (data: string) => new Blob([Uint8Array.from(atob(data.slice(PDF.length)), (c) => c.charCodeAt(0))], { type: 'application/pdf' });
/** Opens in a new tab; false when the browser does not allow it. */
export function openPdf(data: string): boolean {
  const url = URL.createObjectURL(pdfBlob(data));
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return !!open(url, '_blank');
}
export const savePdf = (data: string, name: string) => { save(name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\\/:*?"<>|]/g, '-'), pdfBlob(data)); };
const MAX_PDF = 4 * 1024 * 1024;
/** What the person picked, ready to save: a lighter photo, or the PDF as it is. */
export async function readDoc(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.slice(0, 5).arrayBuffer());
  if (String.fromCharCode(...bytes) !== '%PDF-') return shrink(file);
  if (file.size > MAX_PDF) throw new Error('Este PDF tem mais de 4 MB. Guarde uma foto ou um arquivo menor.');
  return new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => { resolve(PDF + (r.result as string).split(',')[1]); }; r.onerror = () => { reject(new Error('')); }; r.readAsDataURL(file); });
}
/** Photo made smaller (1000 px at most), so the data stays light. */
export async function shrink(file: Blob): Promise<string> {
  const b = await createImageBitmap(file), k = Math.min(1, 1000 / Math.max(b.width, b.height)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(b.width * k)); c.height = Math.max(1, Math.round(b.height * k));
  const x = c.getContext('2d')!;
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.72);
}
