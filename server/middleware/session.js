const crypto = require('crypto');

function sessionMiddleware(req, res, next) {
  let sessionId = req.cookies.sessionId;

  if (!sessionId) {
    sessionId = crypto.randomUUID();
    // No 'maxAge' = session cookie, it disappears when the browser is closed
    res.cookie('sessionId', sessionId, { httpOnly: true, sameSite: 'lax' });
  }

  req.sessionId = sessionId;
  next();
}

module.exports = sessionMiddleware;