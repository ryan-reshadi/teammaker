/**
 * Response hardening for every route.
 *
 * The Worker and the Node host set them on API replies, and `vercel.json`
 * repeats them for the static build, which Vercel serves before any function
 * runs. The policy is deliberately strict: the app has no inline scripts, and
 * the OCR weights and ONNX runtime are served from this origin.
 *
 * `frame-ancestors` is what stops clickjacking; the same-origin CSRF check in
 * `guard.ts` says nothing about a click that happens inside a frame.
 */
export const SECURITY_HEADERS = {
  'Content-Security-Policy': [
    "default-src 'self'",
    // 'unsafe-eval' is for PaddleOCR's SDK, which builds named error
    // constructors with `new Function` when it is imported. The app itself
    // has no eval or Function constructor call, and 'self' still blocks
    // injected scripts.
    "script-src 'self' 'unsafe-eval' 'wasm-unsafe-eval'",
    "worker-src 'self' blob:",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    // ONNX Runtime fetches its bundled wasm through a data: URL.
    "connect-src 'self' data:",
    "frame-ancestors 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "object-src 'none'",
  ].join('; '),
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
} as const

/**
 * The same policy with the two concessions Vite's dev server needs: React
 * refresh injects an inline preamble, and HMR opens a websocket. Only a
 * loopback preview with no sign-in configuration ever receives this; the
 * production build's HTML has no inline script at all.
 */
export const DEV_SECURITY_HEADERS = {
  ...SECURITY_HEADERS,
  'Content-Security-Policy': SECURITY_HEADERS['Content-Security-Policy']
    .replace(
      "script-src 'self' 'unsafe-eval' 'wasm-unsafe-eval'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval'",
    )
    .replace(
      "connect-src 'self' data:",
      "connect-src 'self' data: ws://127.0.0.1:* ws://localhost:*",
    ),
}
