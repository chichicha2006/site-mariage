import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import User from "../models/User.js";

import { requireAuth } from "../middleware/auth.js";

const router = Router();


// outils

const makeToken = user =>
  jwt.sign(
    {
      id: user._id.toString()
    },
    process.env.JWT_SECRET,
    {
      expiresIn: "7d"
    }
  );

const isStr = value =>
  typeof value === "string" &&
  value.trim().length > 0;


// Champs textuels obligatoires du profil

const profileTextFields = [
  "whatsapp",
  "pays",
  "ville",
  "statutCivil",
  "statutProfessionnel",
  "minhaj",
  "tenueVestimentaire",
  "apprentissageReligieux",
  "personnalite",
  "projets",
  "profilRecherche",
  "criteresRedhibitoires"
];


// Calcul de l'âge

function calculateAge(value) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return null;
  }

  const birth = new Date(
    value + "T00:00:00Z"
  );

  if (
    Number.isNaN(birth.getTime()) ||
    birth.toISOString().slice(0, 10) !== value
  ) {
    return null;
  }

  const now = new Date();

  let age =
    now.getUTCFullYear() -
    birth.getUTCFullYear();

  if (
    now.getUTCMonth() < birth.getUTCMonth() ||

    (
      now.getUTCMonth() === birth.getUTCMonth() &&
      now.getUTCDate() < birth.getUTCDate()
    )
  ) {
    age--;
  }

  return age;
}


// inscrip
router.post("/register", async (req, res) => {

  const {
    pseudo,
    nom,
    prenom,
    email,
    password,
    dateNaissance,
    sexe,
    taille,
    nombreEnfants,
    langues,
    acceptePolygamie,
    accepteEnfants
  } = req.body;


  // Vérification des champs obligatoires

  if (
    ![
      pseudo,
      nom,
      prenom,
      email,
      password,
      ...profileTextFields.map(
        key => req.body[key]
      )
    ].every(isStr)
  ) {
    return res.status(400).json({
      error: "Tous les champs sont obligatoires."
    });
  }


  // Vérification de l'âge

  const age = calculateAge(dateNaissance);

  if (
    age === null ||
    age < 16 ||
    age > 120
  ) {
    return res.status(400).json({
      error:
        "Date de naissance invalide (16 ans minimum)."
    });
  }


  // Vérification du sexe

  if (!["Homme", "Femme"].includes(sexe)) {
    return res.status(400).json({
      error: "Sexe invalide."
    });
  }


  // Vérification du profil

  if (
    !Number.isInteger(taille) ||
    taille < 1 ||

    !Number.isInteger(nombreEnfants) ||
    nombreEnfants < 0 ||

    !Array.isArray(langues) ||
    !langues.length ||
    !langues.every(isStr) ||

    typeof acceptePolygamie !== "boolean" ||
    typeof accepteEnfants !== "boolean"
  ) {
    return res.status(400).json({
      error:
        "Veuillez vérifier les informations du profil."
    });
  }


  // Vérification du mot de passe

  if (
    password.length < 8 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    return res.status(400).json({
      error:
        "Mot de passe invalide : 8 caractères minimum, 72 octets maximum."
    });
  }


  // Nettoyage du pseudo et de l'adresse e-mail

  const cleanPseudo = pseudo.trim();
  const cleanEmail = email.trim().toLowerCase();

  if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) {
    return res.status(400).json({
      error: "Email invalide."
    });
  }


  try {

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


    // Création du compte

    await User.create({
      pseudo: cleanPseudo,

      email: cleanEmail,

      passwordHash: await bcrypt.hash(
        password,
        10
      ),

      nom: nom.trim(),
      prenom: prenom.trim(),

      age,
      dateNaissance,
      sexe,
      taille,
      nombreEnfants,

      langues: [
        ...new Set(
          langues.map(value => value.trim())
        )
      ],

      acceptePolygamie,
      accepteEnfants,

      ...Object.fromEntries(
        profileTextFields.map(key => [
          key,
          req.body[key].trim()
        ])
      ),

      role: "user",
      status: "pending"
    });


    // AUCUN JETON DE CONNEXION AVANT VALIDATION

    return res.status(201).json({
      message: "Demande d'inscription envoyée."
    });

  } catch (error) {

    if (error.code === 11000) {
      return res.status(409).json({
        error: "Pseudo ou email déjà utilisé."
      });
    }

    console.error(
      "Erreur inscription :",
      error.name
    );

    return res.status(500).json({
      error: "Impossible de créer le compte."
    });
  }
});


// connexion

router.post("/login", async (req, res) => {

  const {
    identifier,
    password
  } = req.body;

  if (
    !isStr(identifier) ||
    !isStr(password)
  ) {
    return res.status(400).json({
      error: "Identifiants manquants."
    });
  }

  try {
    const id = identifier.trim();

    const user = await User.findOne({
      $or: [
        { email: id.toLowerCase() },
        { pseudo: id }
      ]
    }).select("+passwordHash");


    // Vérification des identifiants

    if (
      !user ||
      !(await bcrypt.compare(
        password,
        user.passwordHash
      ))
    ) {
      return res.status(401).json({
        error: "Identifiants incorrects."
      });
    }


    // Vérification du statut du compte

    if (
      user.role !== "admin" &&
      user.status !== "approved"
    ) {
      return res.status(403).json({
        error:
          user.status === "rejected"

            ? "Votre demande d'inscription a été refusée."

            : "Votre compte est en attente de validation."
      });
    }


    // Connexion autorisée

    return res.json({
      token: makeToken(user),
      user
    });

  } catch (error) {

    console.error(
      "Erreur connexion :",
      error.name
    );

    return res.status(500).json({
      error: "Impossible de se connecter."
    });
  }
});


// recup du compte connecté

router.get("/me", requireAuth, (req, res) => {
  res.json({
    user: req.user
  });
});

export default router;