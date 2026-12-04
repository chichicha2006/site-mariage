import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

const makeToken = (user) =>
  jwt.sign({ id: user._id.toString() }, process.env.JWT_SECRET, { expiresIn: "7d" });

const isStr = (v) => typeof v === "string" && v.trim().length > 0;

// INSCRIPTION
router.post("/register", async (req, res) => {
  const { pseudo, nom, prenom, age, email, password } = req.body;

  if (![pseudo, nom, prenom, email, password].every(isStr) || !age) {
    return res.status(400).json({ error: "Tous les champs sont obligatoires." });
  }
  const ageNum = Number(age);
  if (!Number.isInteger(ageNum) || ageNum < 1 || ageNum > 120) {
    return res.status(400).json({ error: "Âge invalide." });
  }
  if (password.length < 8) {
    return res
      .status(400)
      .json({ error: "Le mot de passe doit faire au moins 8 caractères." });
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ error: "Email invalide." });
  }

  const cleanPseudo = pseudo.trim();
  const cleanEmail = email.trim().toLowerCase();

  const exists = await User.findOne({ $or: [{ pseudo: cleanPseudo }, { email: cleanEmail }] });
  if (exists) {
    return res.status(409).json({ error: "Pseudo ou email déjà utilisé." });
  }

  const user = await User.create({
    pseudo: cleanPseudo,
    email: cleanEmail,
    passwordHash: bcrypt.hashSync(password, 10),
    nom: nom.trim(),
    prenom: prenom.trim(),
    age: ageNum,
  });

  res.status(201).json({ token: makeToken(user), user });
});

// CONNEXION (par email ou pseudo)
router.post("/login", async (req, res) => {
  const { identifier, password } = req.body;
  if (!isStr(identifier) || !isStr(password)) {
    return res.status(400).json({ error: "Identifiants manquants." });
  }

  const id = identifier.trim();
  const user = await User.findOne({
    $or: [{ email: id.toLowerCase() }, { pseudo: id }],
  }).select("+passwordHash");

  if (!user || !bcrypt.compareSync(password, user.passwordHash)) {
    return res.status(401).json({ error: "Identifiants incorrects." });
  }

  res.json({ token: makeToken(user), user });
});

// PROFIL COURANT
router.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

export default router;