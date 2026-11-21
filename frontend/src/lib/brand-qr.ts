import QRCode from 'qrcode'

/**
 * Sodo Gebeya QR codes, Gifaata style, as plain SVG text (so the same drawing is shown on screen and saved as a
 * picture). Round dots in weave black, the three corner eyes in Wolaita red with black centres, and the Gifaata badge
 * in the middle. Error correction H (30%) keeps it scannable with the badge covering the centre.
 */

const INK = '#161616'
const RED = '#C1121F'
const GOLD = '#F2B300'
const CLOTH = '#FBF8F1'
const PIN = 'M50 97 C50 97 16 64 16 44 A34 34 0 0 1 84 44 C84 64 50 97 50 97 Z'
const S = 'M61 33 C61 26 39 25 39 36 C39 46 61 44 61 55 C61 66 39 66 39 58'

/** The Gifaata badge (woven rings, red pin, white S) in a 100 × 100 box. */
export function badgeSvg(): string {
  const rings: [number, string][] = [[50, INK], [48.5, RED], [44, GOLD], [41.5, RED], [37, INK], [35.5, CLOTH]]
  return rings.map(([r, c]) => `<circle cx="50" cy="50" r="${r}" fill="${c}"/>`).join('')
    + `<g transform="translate(25 24) scale(.5)"><path d="${PIN}" fill="${RED}"/><path d="${S}" transform="translate(0,-2)" fill="none" stroke="${CLOTH}" stroke-width="10" stroke-linecap="round"/></g>`
}

/** The woven band (the dress hem) as horizontal stripes, `w` wide and `h` tall, from `y`. */
export function bandSvg(y: number, w: number, h: number): string {
  const stripes: [string, number][] = [[INK, 3], [RED, 10], [GOLD, 6], [RED, 10], [INK, 3], [CLOTH, 4], [INK, 3], [GOLD, 6], [INK, 3]]
  const total = stripes.reduce((n, [, t]) => n + t, 0)
  let at = y
  return stripes.map(([c, t]) => {
    const height = (t / total) * h
    const r = `<rect x="0" y="${at.toFixed(2)}" width="${w}" height="${(height + 0.3).toFixed(2)}" fill="${c}"/>`
    at += height
    return r
  }).join('')
}

/**
 * The style, chosen by a scan test (jsQR, 21 Nov 2026): soft square dots scanned 18 of 18 times (full size, phone
 * distance, small and blurred, short and long links) for every corner style; round dots failed 3 of 18. Exported only
 * so the scan test can try other values.
 */
export const QR_STYLE: { quiet: number; dot: 'circle' | 'rounded'; dotRound: number; eyeRound: number; eyeColor: 'red' | 'ink' } =
  { quiet: 4, dot: 'rounded', dotRound: 0.3, eyeRound: 1.8, eyeColor: 'red' }

/** The QR code itself: `{ svg, size }` where size is the side in modules including a 3-module quiet zone. */
export function qrSvg(text: string): { inner: string; size: number } {
  const qr = QRCode.create(text, { errorCorrectionLevel: 'H' })
  const n = qr.modules.size
  const dark = (r: number, c: number) => qr.modules.get(r, c) === 1
  const quiet = QR_STYLE.quiet
  const size = n + quiet * 2
  // the centre square left clear for the badge: about a fifth of the code, always an odd number of modules
  let logo = Math.round(n * 0.22)
  if (logo % 2 === 0) logo += 1
  const lo = Math.floor((n - logo) / 2)
  const inEye = (r: number, c: number) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7)
  const inLogo = (r: number, c: number) => r >= lo - 1 && r < lo + logo + 1 && c >= lo - 1 && c < lo + logo + 1
  let dots = ''
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!dark(r, c) || inEye(r, c) || inLogo(r, c)) continue
      dots += QR_STYLE.dot === 'circle'
        ? `<circle cx="${c + quiet + 0.5}" cy="${r + quiet + 0.5}" r="0.46"/>`
        : `<rect x="${c + quiet + 0.04}" y="${r + quiet + 0.04}" width="0.92" height="0.92" rx="${QR_STYLE.dotRound}"/>`
    }
  }
  const eye = (r: number, c: number) => {
    const x = c + quiet
    const y = r + quiet
    return `<rect x="${x + 0.5}" y="${y + 0.5}" width="6" height="6" rx="${QR_STYLE.eyeRound}" fill="none" stroke="${QR_STYLE.eyeColor === 'red' ? RED : INK}" stroke-width="1"/>`
      + `<rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx="${QR_STYLE.eyeRound / 2}" fill="${INK}"/>`
  }
  const badgeAt = lo + quiet - 0.5
  const badgeSize = logo + 1
  const inner = `<rect width="${size}" height="${size}" rx="${size * 0.06}" fill="#FFFFFF"/>`
    + `<g fill="${INK}">${dots}</g>`
    + eye(0, 0) + eye(0, n - 7) + eye(n - 7, 0)
    + `<g transform="translate(${badgeAt} ${badgeAt}) scale(${badgeSize / 100})">${badgeSvg()}</g>`
  return { inner, size }
}

/** Just the QR (with the badge), as a complete SVG document. */
export function qrDocument(text: string): string {
  const { inner, size } = qrSvg(text)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="1024" height="1024">${inner}</svg>`
}

const esc = (s: string) => s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]!)

/**
 * A printable poster (A5 shape, 1240 × 1748): the woven band, the Sodo Gebeya name, a title, the QR, the link and
 * "scan with your phone camera" in English and Amharic.
 */
export function posterDocument({ url, title, subtitle, amharic }: { url: string; title: string; subtitle: string; amharic: string }): string {
  const W = 1240
  const H = 1748
  const { inner, size } = qrSvg(url)
  const qrBox = 860
  const qrX = (W - qrBox) / 2
  const qrY = 470
  const font = `font-family="Poppins, Inter, 'Noto Sans Ethiopic', Arial, sans-serif"`
  const shortUrl = url.replace(/^https?:\/\//, '').replace(/\?.*$/, '').replace(/\/$/, '')
  // the link shrinks to fit the red pill (a shop's link is longer than the site's)
  const urlSize = Math.max(24, Math.min(40, Math.floor(1560 / Math.max(10, shortUrl.length))))
  // titles shrink to fit one line
  const titleSize = Math.max(54, Math.min(92, Math.floor(1700 / Math.max(10, title.length))))
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<rect width="${W}" height="${H}" fill="${CLOTH}"/>
${bandSvg(0, W, 70)}
<g transform="translate(${W / 2 - 300} 120) scale(.9)">${badgeSvg()}</g>
<text x="${W / 2 - 190}" y="186" ${font} font-size="76" font-weight="800" fill="${INK}" letter-spacing="-1">Sodo <tspan fill="${RED}">Gebeya</tspan></text>
<text x="${W / 2}" y="330" ${font} font-size="${titleSize}" font-weight="800" fill="${INK}" text-anchor="middle">${esc(title)}</text>
<text x="${W / 2}" y="400" ${font} font-size="40" font-weight="500" fill="#5E574C" text-anchor="middle">${esc(subtitle)}</text>
<rect x="${qrX - 26}" y="${qrY - 26}" width="${qrBox + 52}" height="${qrBox + 52}" rx="56" fill="#FFFFFF" stroke="${INK}" stroke-width="6"/>
<rect x="${qrX - 14}" y="${qrY - 14}" width="${qrBox + 28}" height="${qrBox + 28}" rx="46" fill="none" stroke="${GOLD}" stroke-width="5"/>
<svg x="${qrX}" y="${qrY}" width="${qrBox}" height="${qrBox}" viewBox="0 0 ${size} ${size}">${inner}</svg>
<rect x="${W / 2 - 480}" y="1420" width="960" height="92" rx="46" fill="${RED}"/>
<text x="${W / 2}" y="${1466 + urlSize * 0.36}" ${font} font-size="${urlSize}" font-weight="700" fill="#FFFFFF" text-anchor="middle">${esc(shortUrl)}</text>
<text x="${W / 2}" y="1574" ${font} font-size="38" font-weight="600" fill="${INK}" text-anchor="middle">Scan with your phone camera</text>
<text x="${W / 2}" y="1628" ${font} font-size="36" font-weight="600" fill="#5E574C" text-anchor="middle">${esc(amharic)}</text>
${bandSvg(H - 70, W, 70)}
</svg>`
}

/** Turns an SVG document into a PNG file (for download or sharing). */
export async function svgToPng(svg: string, width: number, height: number, scale = 1): Promise<Blob> {
  const img = new Image()
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
  try {
    await new Promise<void>((ok, fail) => {
      img.onload = () => ok()
      img.onerror = () => fail(new Error('The picture could not be made.'))
      img.src = url
    })
    const canvas = document.createElement('canvas')
    canvas.width = width * scale
    canvas.height = height * scale
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    return await new Promise<Blob>((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error('The picture could not be made.'))), 'image/png'))
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function downloadBlob(blob: Blob, fileName: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
