const jwt = require("jsonwebtoken");
const { users } = require("../db/store");

function getToken(req) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");
  return scheme === "Bearer" ? token : null;
}

function authenticate(req, res, next) {
  const token = getToken(req);
  if (!token) {
    return res.status(403).json({ message: "No token provided" });
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = users.findById(decoded.sub);
    if (!user) {
      return res.status(401).json({ error: "Invalid session user." });
    }
    req.user = { id: user.id, email: user.email, role: user.role };
    next();
  } catch (_err) {
    return res.status(401).json({ error: "Invalid or expired token." });
  }
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: "Forbidden: insufficient permissions." });
    }
    next();
  };
}

function authenticateSocket(socket, next) {
  const token = socket.handshake.auth && socket.handshake.auth.token;
  if (!token) return next(new Error("Authentication token required"));
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = users.findById(decoded.sub);
    if (!user) return next(new Error("Invalid session user"));
    socket.user = { id: user.id, email: user.email, role: user.role };
    next();
  } catch (_err) {
    next(new Error("Invalid or expired token"));
  }
}

module.exports = { authenticate, authorize, authenticateSocket };