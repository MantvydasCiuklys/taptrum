const page = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#101012">
  <meta name="color-scheme" content="dark">
  <meta name="robots" content="noindex">
  <title>Page not found · Taptrum</title>
  <style>
    body { margin: 0; min-height: 100vh; box-sizing: border-box; padding: 24px; display: grid; place-content: center; justify-items: center;
      background: #101012; color: #a9a9b3; font: 500 17px/1.5 system-ui, sans-serif; text-align: center }
    h1 { margin: 26px 0 6px; color: #fafafd; font-size: 30px; line-height: 1.15 }
    p { margin: 0 0 26px; max-width: 250px }
    a { padding: 13px 26px; border-radius: 12px; background: #d2ff54; color: #101012; font-weight: 650; text-decoration: none }
  </style>
</head>
<body>
  <img src="/wordmark.svg" alt="Taptrum" height="32">
  <h1>Nothing to play here</h1>
  <p>Check the address, or start from the home page.</p>
  <a href="/">Go to Taptrum</a>
</body>
</html>
`

// People type addresses by hand. A room code after the address opens the join
// form. Missing files still get a plain 404, which the app relies on.
export function answerLost(req, res) {
  // URL would throw on an address such as //
  const [pathname] = req.url.split('?')
  const code = /^\/([a-z]{4})\/?$/i.exec(pathname)?.[1]
  const typed = /^(GET|HEAD)$/.test(req.method) && !/\.\w+$/.test(pathname) && req.headers.accept?.includes('text/html')
  if (typed && code) return res.writeHead(302, { Location: '/?join=' + code.toUpperCase(), 'Cache-Control': 'no-store' }).end()
  res.writeHead(404, { 'Content-Type': (typed ? 'text/html' : 'text/plain') + '; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(req.method === 'HEAD' ? undefined : typed ? page : 'Not found')
}
