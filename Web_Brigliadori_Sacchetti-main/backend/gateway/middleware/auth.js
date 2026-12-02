const config = require("../config/env");

// Chiede all'auth-service chi è l'utente della sessione (inoltrando il cookie del browser)
async function getUser(req) {
  try {
    const res = await fetch(`${config.AUTH_SERVICE_URL}/me`, {
      headers: { cookie: req.headers.cookie || "" },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.authenticated ? data : null;
  } catch (err) {
    return null; // auth-service spento o non raggiungibile: nessun accesso
  }
}

// Per le API: senza login risponde 401, con login passa al service chi è l'utente.
// Gli header vengono SEMPRE riscritti qui, così il browser non può falsificarli.
async function requireAuthApi(req, res, next) {
  const user = await getUser(req);
  if (!user) return res.status(401).json({ error: "Non autenticato" });

  req.headers["x-user-id"] = String(user.userId);
  req.headers["x-internal-key"] = config.INTERNAL_KEY;
  next();
}

// Per le pagine: senza login manda alla pagina di accesso
async function requirePage(req, res, next) {
  const user = await getUser(req);
  if (!user) return res.redirect("/api/v1/login");
  next();
}

module.exports = { requireAuthApi, requirePage };
