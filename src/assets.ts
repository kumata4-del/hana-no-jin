// The single-file exporter embeds assets. Vite and the hosted build use ordinary URLs.
declare global {
  interface Window {
    hanaFiles?: Record<string, string>
  }
}
export const assetUrl = (file: string) =>
  window.hanaFiles?.[file] ?? (file.startsWith('/') ? import.meta.env.BASE_URL + file.slice(1) : file)
