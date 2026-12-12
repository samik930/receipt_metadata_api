export default async function handler(req, res) {
  const backendUrl = process.env.BACKEND_URL;
  if (!backendUrl) {
    return res.status(500).json({
      success: false,
      message: 'Proxy configuration error: BACKEND_URL is not set on the server',
      error: { code: 'PROXY_MISCONFIGURED' },
    });
  }

  const base = backendUrl.replace(/\/+$/, '');
  const rawTarget = Array.isArray(req.query.target)
    ? req.query.target.join('/')
    : req.query.target || '';
  const targetPath = rawTarget.replace(/^\/+/, '');

  const url = new URL(`${base}/${targetPath}`);
  for (const [key, value] of Object.entries(req.query)) {
    if (key === 'target') continue;
    if (Array.isArray(value)) {
      value.forEach((v) => url.searchParams.append(key, v));
    } else if (value !== undefined) {
      url.searchParams.set(key, String(value));
    }
  }

  const headers = {};
  if (req.headers.authorization) {
    headers.authorization = req.headers.authorization;
  }
  if (req.headers.cookie) {
    headers.cookie = req.headers.cookie;
  }
  if (req.headers['content-type']) {
    headers['content-type'] = req.headers['content-type'];
  }

  const hasBody = !['GET', 'HEAD'].includes(req.method || 'GET');
  let body;
  if (hasBody && req.body !== undefined) {
    body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
  }

  try {
    const upstream = await fetch(url.toString(), {
      method: req.method,
      headers,
      ...(body !== undefined ? { body } : {}),
    });

    const contentType = upstream.headers.get('content-type');
    if (contentType) {
      res.setHeader('Content-Type', contentType);
    }

    const setCookies =
      typeof upstream.headers.getSetCookie === 'function'
        ? upstream.headers.getSetCookie()
        : upstream.headers.get('set-cookie')
          ? [upstream.headers.get('set-cookie')]
          : [];
    if (setCookies.length > 0) {
      res.setHeader('Set-Cookie', setCookies);
    }

    const text = await upstream.text();
    return res.status(upstream.status).send(text);
  } catch {
    return res.status(502).json({
      success: false,
      message: 'Unable to reach backend service',
      error: { code: 'BAD_GATEWAY' },
    });
  }
}

