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
  const {
    pseudo, nom, prenom, email, password,
    dateNaissance, sexe, whatsapp, pays, ville, taille,
    statutCivil, nombreEnfants, statutProfessionnel,
    langues, minhaj, tenueVestimentaire,
    apprentissageReligieux, personnalite, projets,
    acceptePolygamie, accepteEnfants,
    profilRecherche, criteresRedhibitoires
  } = req.body;

  // Vérification des champs obligatoires
  const champsTexte = [
    pseudo, nom, prenom, email, password,
    dateNaissance, sexe, whatsapp, pays, ville,
    statutCivil, statutProfessionnel, minhaj,
    tenueVestimentaire, apprentissageReligieux,
    personnalite, projets, profilRecherche,
    criteresRedhibitoires
  ];

  if (!champsTexte.every(isStr)) {
    return res.status(400).json({
      error: "Tous les champs sont obligatoires."
    });
  }

  // Vérification de la date de naissance
  const naissance = new Date(dateNaissance);

  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(dateNaissance) ||
    isNaN(naissance.getTime()) ||
    naissance.toISOString().slice(0, 10) !== dateNaissance
  ) {
    return res.status(400).json({
      error: "Date de naissance invalide."
    });
  }

  // Calcul automatique de l'âge
  const aujourdHui = new Date();

  let ageNum =
    aujourdHui.getUTCFullYear() - naissance.getUTCFullYear();

  const mois =
    aujourdHui.getUTCMonth() - naissance.getUTCMonth();

  if (
    mois < 0 ||
    (mois === 0 &&
      aujourdHui.getUTCDate() < naissance.getUTCDate())
  ) {
    ageNum--;
  }

  if (ageNum < 16 || ageNum > 120) {
    return res.status(400).json({
      error: "Vous devez avoir entre 16 et 120 ans."
    });
  }

  // Vérification du sexe
  if (!["Homme", "Femme"].includes(sexe)) {
    return res.status(400).json({
      error: "Sexe invalide."
    });
  }

  // Vérification du statut civil
  if (
    !["Célibataire", "Divorcé(e)", "Marié(e)", "Veuf/Veuve"]
      .includes(statutCivil)
  ) {
    return res.status(400).json({
      error: "Statut civil invalide."
    });
  }

  // Vérification de la taille
  if (
    !(typeof taille === "number" || isStr(taille)) ||
    !Number.isInteger(Number(taille)) ||
    Number(taille) <= 0
  ) {
    return res.status(400).json({
      error: "Taille invalide."
    });
  }

  // Vérification du nombre d'enfants
  if (
    !(typeof nombreEnfants === "number" || isStr(nombreEnfants)) ||
    !Number.isSafeInteger(Number(nombreEnfants)) ||
    Number(nombreEnfants) < 0
  ) {
    return res.status(400).json({
      error: "Nombre d'enfants invalide."
    });
  }

  // Vérification des langues
  if (
    !Array.isArray(langues) ||
    langues.length === 0 ||
    !langues.every(isStr)
  ) {
    return res.status(400).json({
      error: "Sélectionnez au moins une langue."
    });
  }

  // Vérification des réponses Oui/Non
  if (
    typeof acceptePolygamie !== "boolean" ||
    typeof accepteEnfants !== "boolean"
  ) {
    return res.status(400).json({
      error: "Veuillez répondre aux questions matrimoniales."
    });
  }

  // Vérification du numéro WhatsApp
  const cleanWhatsapp = whatsapp.replace(/[\s().-]/g, "");

  if (!/^\+[1-9]\d{6,14}$/.test(cleanWhatsapp)) {
    return res.status(400).json({
      error: "Numéro WhatsApp invalide. Ajoutez l'indicatif du pays."
    });
  }

  // Vérification du mot de passe
  if (password.length < 8) {
    return res.status(400).json({
      error: "Le mot de passe doit faire au moins 8 caractères."
    });
  }

  // Vérification de l'email
  if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
    return res.status(400).json({
      error: "Email invalide."
    });
  }

  const cleanPseudo = pseudo.trim();
  const cleanEmail = email.trim().toLowerCase();

  // Vérification des doublons
  const exists = await User.findOne({
    $or: [
      { pseudo: cleanPseudo },
      { email: cleanEmail }
    ]
  });

  if (exists) {
    return res.status(409).json({
      error: "Pseudo ou email déjà utilisé."
    });
  }

  // Création de l'utilisateur
  const user = await User.create({
    pseudo: cleanPseudo,
    email: cleanEmail,
    passwordHash: bcrypt.hashSync(password, 10),

    nom: nom.trim(),
    prenom: prenom.trim(),
    age: ageNum,
    dateNaissance: naissance,
    sexe,
    whatsapp: cleanWhatsapp,
    pays: pays.trim(),
    ville: ville.trim(),
    taille: Number(taille),

    statutCivil,
    nombreEnfants: Number(nombreEnfants),
    statutProfessionnel,
    langues: [...new Set(langues.map(l => l.trim()))],

    minhaj: minhaj.trim(),
    tenueVestimentaire: tenueVestimentaire.trim(),
    apprentissageReligieux: apprentissageReligieux.trim(),

    personnalite: personnalite.trim(),
    projets: projets.trim(),

    acceptePolygamie,
    accepteEnfants,
    profilRecherche: profilRecherche.trim(),
    criteresRedhibitoires: criteresRedhibitoires.trim()
  });

  // Ne pas renvoyer le numéro WhatsApp au frontend
  const safeUser = user.toJSON();
  delete safeUser.whatsapp;

  res.status(201).json({
    token: makeToken(user),
    user: safeUser
  });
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