import { Router } from "express";
import mongoose from "mongoose";
import ExchangeRequest from "../models/ExchangeRequest.js";
import User from "../models/User.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

const PAGE_SIZE = 24;


// CALCUL DE L'AGE

function calculateAge(value) {
  if (!value) return null;

  const birth = new Date(value);

  if (Number.isNaN(birth.getTime())) {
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


// DATE LIMITE POUR UN AGE DONNE

function birthCutoff(age) {

  const now = new Date();

  const year = now.getUTCFullYear() - age;

  const month = now.getUTCMonth();

  const lastDay = new Date(
    Date.UTC(year, month + 1, 0)
  ).getUTCDate();

  return new Date(
    Date.UTC(
      year,
      month,
      Math.min(now.getUTCDate(), lastDay)
    )
  );
}


// PROTECTION DES ROUTES MEMBRES

router.use(requireAuth);

router.use((req, res, next) => {

  const user = req.user;

  if (
    user.role !== "user" ||
    user.status !== "approved"
  ) {
    return res.status(403).json({
      error: "Accès réservé aux membres validés."
    });
  }

  if (!["Homme", "Femme"].includes(user.sexe)) {
    return res.status(403).json({
      error: "Votre profil est incomplet."
    });
  }

  const age = calculateAge(user.dateNaissance);

  if (age === null || age < 18) {
    return res.status(403).json({
      error: "Cet espace est réservé aux membres majeurs."
    });
  }

  res.set("Cache-Control", "no-store");

  next();
});


// INFORMATIONS VISIBLES SUR LES CARTES

const CARD_FIELDS = [
  "pseudo",
  "dateNaissance",
  "pays",
  "ville",
  "statutCivil"
];


// INFORMATIONS VISIBLES SUR LE PROFIL DETAILLE

const DETAIL_FIELDS = [
  "sexe",
  "taille",
  "nombreEnfants",
  "statutProfessionnel",
  "langues",
  "minhaj",
  "tenueVestimentaire",
  "apprentissageReligieux",
  "personnalite",
  "projets",
  "profilRecherche",
  "criteresRedhibitoires",
  "acceptePolygamie",
  "accepteEnfants"
];


// FORMAT D'UNE CARTE

function formatCard(user) {
  return {
    id: user._id.toString(),
    pseudo: user.pseudo,
    age: calculateAge(user.dateNaissance),
    pays: user.pays,
    ville: user.ville,
    statutCivil: user.statutCivil
  };
}


// FILTRE DE BASE

function baseFilter(user) {
  return {
    _id: { $ne: user._id },
    role: "user",
    status: "approved",

    sexe:
      user.sexe === "Femme"
        ? "Homme"
        : "Femme",

    dateNaissance: {
      $lte: birthCutoff(18)
    }
  };
}


// VERIFICATION DES PARAMETRES

function readText(value, field) {

  if (value === undefined || value === "") {
    return "";
  }

  if (
    typeof value !== "string" ||
    value.length > 500
  ) {
    throw new Error(`${field} invalide.`);
  }

  return value.trim();
}


function readNumber(value, field, min, max) {

  if (value === undefined || value === "") {
    return undefined;
  }

  if (
    typeof value !== "string" ||
    !/^\d+$/.test(value)
  ) {
    throw new Error(`${field} invalide.`);
  }

  const number = Number(value);

  if (
    !Number.isSafeInteger(number) ||
    number < min ||
    number > max
  ) {
    throw new Error(`${field} invalide.`);
  }

  return number;
}


function readBoolean(value, field) {

  if (value === undefined || value === "") {
    return undefined;
  }

  if (value === "true") return true;

  if (value === "false") return false;

  throw new Error(`${field} invalide.`);
}


// PROTECTION DES RECHERCHES TEXTUELLES

function escapeRegex(value) {
  return value.replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&"
  );
}

function exactMatch(value) {
  return new RegExp(
    `^${escapeRegex(value)}$`,
    "i"
  );
}

function partialMatch(value) {
  return new RegExp(
    escapeRegex(value),
    "i"
  );
}


// RECUPERATION DES PROFILS

router.get("/", async (req, res) => {

  const filter = baseFilter(req.user);

  let page;

  try {

    const q = req.query;


    // FILTRE : AGE

    const ageMin = readNumber(
      q.ageMin, "Âge minimum", 18, 120
    ) ?? 18;

    const ageMax = readNumber(
      q.ageMax, "Âge maximum", 18, 120
    ) ?? 120;

    if (ageMin > ageMax) {
      throw new Error(
        "L'âge minimum dépasse l'âge maximum."
      );
    }

    filter.dateNaissance = {
      $lte: birthCutoff(ageMin),
      $gt: birthCutoff(ageMax + 1)
    };


    // FILTRES TEXTUELS

    const textFields = [
      "pays",
      "ville",
      "statutCivil",
      "statutProfessionnel",
      "minhaj"
    ];

    for (const field of textFields) {

      const value = readText(q[field], field);

      if (value) {
        filter[field] =
          ["ville", "minhaj"].includes(field)
            ? partialMatch(value)
            : exactMatch(value);
      }

    }


    // FILTRE : TAILLE

    const tailleMin = readNumber(
      q.tailleMin, "Taille minimum", 1, 300
    );

    const tailleMax = readNumber(
      q.tailleMax, "Taille maximum", 1, 300
    );

    if (
      tailleMin !== undefined &&
      tailleMax !== undefined &&
      tailleMin > tailleMax
    ) {
      throw new Error(
        "La taille minimum dépasse la taille maximum."
      );
    }

    if (
      tailleMin !== undefined ||
      tailleMax !== undefined
    ) {

      filter.taille = {};

      if (tailleMin !== undefined) {
        filter.taille.$gte = tailleMin;
      }

      if (tailleMax !== undefined) {
        filter.taille.$lte = tailleMax;
      }

    }


    // FILTRE : NOMBRE D'ENFANTS

    const nombreEnfants = readNumber(
      q.nombreEnfants,
      "Nombre d'enfants",
      0,
      100
    );

    if (nombreEnfants !== undefined) {
      filter.nombreEnfants = nombreEnfants;
    }


    // FILTRE : LANGUES

    const langues = readText(
      q.langues, "Langues"
    );

    if (langues) {

      const values = langues
        .split(",")
        .map(langue => langue.trim())
        .filter(Boolean);

      if (values.length > 30) {
        throw new Error(
          "Trop de langues sélectionnées."
        );
      }

      if (values.length > 0) {
        filter.langues = {
          $all: values.map(exactMatch)
        };
      }

    }


    // FILTRES : ENFANTS ET POLYGAMIE

    const accepteEnfants = readBoolean(
      q.accepteEnfants,
      "Acceptation des enfants"
    );

    const acceptePolygamie = readBoolean(
      q.acceptePolygamie,
      "Acceptation de la polygamie"
    );

    if (accepteEnfants !== undefined) {
      filter.accepteEnfants = accepteEnfants;
    }

    if (acceptePolygamie !== undefined) {
      filter.acceptePolygamie = acceptePolygamie;
    }


    // PAGINATION

    page = readNumber(
      q.page, "Page", 1, 100000
    ) ?? 1;

  } catch (error) {

    return res.status(400).json({
      error: error.message
    });

  }


  // RECHERCHE DANS LA BASE DE DONNEES

  const [members, total] = await Promise.all([

    User.find(filter)
      .select(CARD_FIELDS.join(" "))
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .lean(),

    User.countDocuments(filter)

  ]);


  // DETECTION DES DEMANDES REFUSEES

  const memberIds = members.map(member => member._id);

  const rejectedRequests = await ExchangeRequest.find({

    status: "rejected",

    $or: [

      {
        recipient: req.user._id,
        sender: {
          $in: memberIds
        }
      },

      {
        sender: req.user._id,
        recipient: {
          $in: memberIds
        }
      }

    ]

  })
    .select("sender recipient")
    .lean();


  // LES PROFILS QUE J'AI REFUSES

  const rejectedByMeIds = new Set(

    rejectedRequests
      .filter(request =>
        String(request.recipient) === String(req.user._id)
      )
      .map(request =>
        String(request.sender)
      )

  );


  // LES PROFILS QUI M'ONT REFUSE

  const rejectedByOtherIds = new Set(

    rejectedRequests
      .filter(request =>
        String(request.sender) === String(req.user._id)
      )
      .map(request =>
        String(request.recipient)
      )

  );


  return res.json({

    members: members.map(member => ({

      ...formatCard(member),

      rejectedByMe: rejectedByMeIds.has(
        String(member._id)
      ),

      rejectedByOther: rejectedByOtherIds.has(
        String(member._id)
      )

    })),

    total,
    page,
    pageSize: PAGE_SIZE,
    totalPages: Math.ceil(total / PAGE_SIZE)

  });

});


// CONSULTER UN PROFIL DETAILLE

router.get("/:id", async (req, res) => {

  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({
      error: "Profil introuvable."
    });
  }

  const filter = baseFilter(req.user);

  filter._id = {
    $eq: req.params.id,
    $ne: req.user._id
  };

  const member = await User.findOne(filter)
    .select(
      [
        ...CARD_FIELDS,
        ...DETAIL_FIELDS
      ].join(" ")
    )
    .lean();

  if (!member) {
    return res.status(404).json({
      error: "Profil introuvable."
    });
  }

  const profile = formatCard(member);

  for (const field of DETAIL_FIELDS) {
    profile[field] = member[field];
  }

  return res.json({
    member: profile
  });

});

export default router;