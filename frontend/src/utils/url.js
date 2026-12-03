export function publicOrigin() {
  return import.meta.env.VITE_PUBLIC_URL || window.location.origin
}

export function pollUrl(slug) {
  return `${publicOrigin()}/p/${slug}`
}