const readOnlyMethods = new Set(['GET', 'HEAD', 'OPTIONS'])

export function requireSameOrigin(req, res, next) {
  if (readOnlyMethods.has(req.method)) return next()

  const origin = req.get('origin')
  const fetchSite = req.get('sec-fetch-site')
  const configuredOrigin = process.env.PUBLIC_ORIGIN || process.env.RENDER_EXTERNAL_URL
  const targetOrigin = configuredOrigin
    ? new URL(configuredOrigin).origin
    : `${req.protocol}://${req.get('host')}`

  if (
    fetchSite === 'cross-site' ||
    (fetchSite === 'same-site' && !origin) ||
    (origin && origin !== targetOrigin)
  ) {
    return res.status(403).json({
      error: {
        code: 'FORBIDDEN',
        message: '다른 출처에서 보낸 요청은 처리할 수 없습니다.',
        retryable: false,
      },
    })
  }

  return next()
}
