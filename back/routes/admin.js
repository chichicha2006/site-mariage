import { Router } from "express";
import mongoose from "mongoose";
import User from "../models/User.js";
import { requireAuth, requireAdmin } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth, requireAdmin);

const STATUSES = ["pending", "approved", "rejected"];

// Liste des utilisateurs
router.get("/users", async (req, res) => {
  const { status } = req.query;
  const filter = { role: "user" };

  if (STATUSES.includes(status)) {
    filter.status = status;
  }

  const users = await User.find(filter)
    .select("pseudo prenom nom age email status createdAt")
    .sort({ createdAt: -1 });

  res.json({ users });
});

// Détails d'un utilisateur
router.get("/users/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({
      error: "Utilisateur introuvable."
    });
  }

  const user = await User.findOne({
    _id: req.params.id,
    role: "user"
  }).select("+whatsapp");

  if (!user) {
    return res.status(404).json({
      error: "Utilisateur introuvable."
    });
  }

  res.json({ user });
});

// Compteurs
router.get("/stats", async (req, res) => {
  const rows = await User.aggregate([
    { $match: { role: "user" } },
    { $group: { _id: "$status", n: { $sum: 1 } } },
  ]);

  const stats = {
    pending: 0,
    approved: 0,
    rejected: 0
  };

  rows.forEach((r) => {
    stats[r._id] = r.n;
  });

  res.json({ stats });
});

// Valider ou refuser
router.patch("/users/:id/status", async (req, res) => {
  const { status } = req.body;

  if (!STATUSES.includes(status)) {
    return res.status(400).json({
      error: "Statut invalide."
    });
  }

  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({
      error: "Utilisateur introuvable."
    });
  }

  const user = await User.findOneAndUpdate(
    { _id: req.params.id, role: "user" },
    { status },
    { new: true }
  );

  if (!user) {
    return res.status(404).json({
      error: "Utilisateur introuvable."
    });
  }

  res.json({ ok: true });
});

// Supprimer
router.delete("/users/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({
      error: "Utilisateur introuvable."
    });
  }

  const user = await User.findOneAndDelete({
    _id: req.params.id,
    role: "user"
  });

  if (!user) {
    return res.status(404).json({
      error: "Utilisateur introuvable."
    });
  }

  res.json({ ok: true });
});

export default router;