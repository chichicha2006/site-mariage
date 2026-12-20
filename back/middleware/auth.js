import jwt from "jsonwebtoken";
import User from "../models/User.js";

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";

  const token = header.startsWith("Bearer ")
    ? header.slice(7)
    : null;

  if (!token) {
    return res.status(401).json({
      error: "Non connecté."
    });
  }

  try {
    const payload = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    // Vérification du statut directement en base
    const user = await User.findById(payload.id);

    if (!user) {
      return res.status(401).json({
        error: "Utilisateur introuvable."
      });
    }

    // Accès interdit aux membres non validés
    if (
      user.role !== "admin" &&
      user.status !== "approved"
    ) {
      return res.status(403).json({
        error: "Votre compte n'est pas validé."
      });
    }

    req.user = user;

    next();

  } catch {
    res.status(401).json({
      error: "Session invalide ou expirée."
    });
  }
}


export function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin") {
    return res.status(403).json({
      error: "Accès réservé à l'administrateur."
    });
  }

  next();
}