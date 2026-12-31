export const padDate = (day: string) => day.split('-').reverse().join('.')

export function saveFile(blob:Blob, filename:string) {
  const link = document.createElement('a')
  link.download = filename
  const url = URL.createObjectURL(blob)
  link.href = url
  try {
    link.click()
  } finally {
    // Let the browser start reading the download before releasing the Blob.
    setTimeout(() => URL.revokeObjectURL(url), 5000)
  }
}
