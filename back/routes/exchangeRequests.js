// gère l'envoi, l'acceptation, le refus, l'annula, la récup des demandes et le delai des 7j

import { Router } from "express";
import mongoose from "mongoose";

import User from "../models/User.js";
import ExchangeRequest from "../models/ExchangeRequest.js";

import { requireAuth } from "../middleware/auth.js";


const router = Router();

const REFUSAL_DELAY =
  7 * 24 * 60 * 60 * 1000;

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


// VERIFIER SI UN MEMBRE EST ELIGIBLE

function isEligibleMember(user) {

  if (!user) return false;

  const age = calculateAge(
    user.dateNaissance
  );

  return (
    user.role === "user" &&
    user.status === "approved" &&
    ["Homme", "Femme"].includes(user.sexe) &&
    age !== null &&
    age >= 18
  );

}


// VERIFIER SI DEUX MEMBRES PEUVENT ECHANGER

function canInteract(first, second) {

  return (
    isEligibleMember(first) &&
    isEligibleMember(second) &&

    String(first._id) !== String(second._id) &&

    first.sexe !== second.sexe
  );

}


// PROTECTION DES ROUTES

router.use(requireAuth);

router.use((req, res, next) => {

  if (!isEligibleMember(req.user)) {

    return res.status(403).json({
      error:
        "Accès réservé aux membres majeurs validés."
    });

  }

  res.set("Cache-Control", "no-store");

  next();

});


// IDENTIFIANT COMMUN AUX DEUX MEMBRES

function createPairKey(firstId, secondId) {

  return [
    String(firstId),
    String(secondId)
  ]
    .sort()
    .join("_");

}


// CHAMPS AUTORISES POUR LES PROFILS

const MEMBER_FIELDS = [
  "pseudo",
  "dateNaissance",
  "pays",
  "ville",
  "statutCivil",
  "sexe",
  "role",
  "status"
].join(" ");


// RECUPERER UN MEMBRE

async function findMember(id) {

  if (!mongoose.isObjectIdOrHexString(id)) {
    return null;
  }

  return User.findById(id)
    .select(MEMBER_FIELDS)
    .lean();

}


// INFORMATIONS PUBLIQUES DU MEMBRE

function formatMember(member) {

  if (!member) return null;

  return {

    id: String(member._id),

    pseudo: member.pseudo,

    age: calculateAge(
      member.dateNaissance
    ),

    pays: member.pays,

    ville: member.ville,

    statutCivil: member.statutCivil

  };

}


// DATE A PARTIR DE LAQUELLE UNE NOUVELLE
// DEMANDE EST AUTORISEE

function getRetryDate(request) {

  if (
    request?.status !== "rejected" ||
    !request.respondedAt
  ) {
    return null;
  }

  return new Date(
    new Date(request.respondedAt).getTime() +
    REFUSAL_DELAY
  );

}


// VERIFIER SI UNE NOUVELLE DEMANDE
// PEUT ETRE ENVOYEE

function canSendRequest(request) {

  if (!request) return true;

  if (request.status === "cancelled") {
    return true;
  }

  if (request.status === "rejected") {

    const retryDate = getRetryDate(request);

    return (
      retryDate !== null &&
      Date.now() >= retryDate.getTime()
    );

  }

  return false;

}


// FORMAT DE LA REPONSE API

function formatRequest(request, user, otherMember) {

  const direction =
    String(request.sender) === String(user._id)

      ? "sent"

      : "received";

  const eligible = canInteract(
    user,
    otherMember
  );

  return {

    id: String(request.attemptId),

    direction,

    status: request.status,

    requestedAt: request.requestedAt,

    respondedAt: request.respondedAt,

    retryAt: getRetryDate(request),

    canSend:
      eligible && canSendRequest(request),

    canCancel:
      direction === "sent" &&
      request.status === "pending",

    canAccept:
      eligible &&
      direction === "received" &&
      request.status === "pending",

    canReject:
      direction === "received" &&
      request.status === "pending",

    member:
      eligible
        ? formatMember(otherMember)
        : null

  };

}


// ==========================================
// ENVOYER UNE DEMANDE
// ==========================================

router.post("/", async (req, res) => {

  const { memberId } = req.body || {};

  if (
    typeof memberId !== "string" ||
    !mongoose.isObjectIdOrHexString(memberId)
  ) {
    return res.status(400).json({
      error: "Identifiant du membre invalide."
    });
  }


  // INTERDICTION DE S'ENVOYER UNE DEMANDE

  if (
    memberId === String(req.user._id)
  ) {

    return res.status(400).json({
      error:
        "Vous ne pouvez pas vous envoyer une demande."
    });

  }


  // VERIFICATION DU DESTINATAIRE

  const recipient = await findMember(
    memberId
  );

  if (!canInteract(req.user, recipient)) {

    return res.status(404).json({
      error: "Ce profil est indisponible."
    });

  }


  const pairKey = createPairKey(
    req.user._id,
    recipient._id
  );


  // CHERCHER UNE DEMANDE EXISTANTE

  const existing =
    await ExchangeRequest.findOne({
      pairKey
    });


  if (existing && !canSendRequest(existing)) {

    if (existing.status === "pending") {

      return res.status(409).json({
        error:
          "Une demande est déjà en attente entre ces deux membres."
      });

    }

    if (existing.status === "accepted") {

      return res.status(409).json({
        error:
          "Une demande a déjà été acceptée entre ces deux membres."
      });

    }

    return res.status(409).json({
      error:
        "Vous devez attendre 7 jours après le refus.",

      retryAt: getRetryDate(existing)
    });

  }


  const now = new Date();

  const requestData = {

    sender: req.user._id,

    recipient: recipient._id,

    attemptId: new mongoose.Types.ObjectId(),

    status: "pending",

    requestedAt: now,

    respondedAt: null

  };


  try {

    let request;


    // PREMIERE DEMANDE ENTRE LES MEMBRES

    if (!existing) {

      request = await ExchangeRequest.create({

        pairKey,

        ...requestData

      });

    } else {


      // NOUVELLE DEMANDE APRES ANNULATION
      // OU APRES LE DELAI DE 7 JOURS

      request =
        await ExchangeRequest.findOneAndUpdate(

          {

            _id: existing._id,

            attemptId: existing.attemptId,

            $or: [

              {
                status: "cancelled"
              },

              {
                status: "rejected",

                respondedAt: {
                  $ne: null,
                  $lte: new Date(
                    Date.now() - REFUSAL_DELAY
                  )
                }
              }

            ]

          },

          {
            $set: requestData
          },

          {
            new: true,
            runValidators: true
          }

        );


      if (!request) {

        return res.status(409).json({
          error:
            "La demande a été modifiée. Veuillez actualiser."
        });

      }

    }


    return res.status(201).json({

      message:
        "Votre demande d'échange a été envoyée.",

      request: formatRequest(
        request,
        req.user,
        recipient
      )

    });

  } catch (error) {

    // PROTECTION CONTRE LES DEMANDES SIMULTANEES

    if (error.code === 11000) {

      return res.status(409).json({
        error:
          "Une demande existe déjà. Veuillez actualiser."
      });

    }

    throw error;

  }

});


// ==========================================
// ETAT D'UNE DEMANDE AVEC UN MEMBRE
// ==========================================

router.get("/with/:memberId", async (req, res) => {

  const member = await findMember(
    req.params.memberId
  );

  if (!canInteract(req.user, member)) {

    return res.status(404).json({
      error: "Ce profil est indisponible."
    });

  }


  const pairKey = createPairKey(
    req.user._id,
    member._id
  );

  const request =
    await ExchangeRequest.findOne({
      pairKey
    });


  return res.json({

    canSend: canSendRequest(request),

    request: request

      ? formatRequest(
          request,
          req.user,
          member
        )

      : null

  });

});


// ==========================================
// RECUPERER LES DEMANDES RECUES OU ENVOYEES
// ==========================================

router.get("/", async (req, res) => {

  const direction =
    req.query.direction || "received";

  if (!["received", "sent"].includes(direction)) {

    return res.status(400).json({
      error: "Type de demande invalide."
    });

  }


  const page = Number(
    req.query.page || 1
  );

  if (
    !Number.isSafeInteger(page) ||
    page < 1 ||
    page > 100000
  ) {

    return res.status(400).json({
      error: "Numéro de page invalide."
    });

  }


  // FILTRE DES DEMANDES

  const filter =

    direction === "received"

      ? { recipient: req.user._id }

      : { sender: req.user._id };


  // FILTRE FACULTATIF PAR STATUT

  if (req.query.status) {

    const validStatuses = [
      "pending",
      "accepted",
      "rejected",
      "cancelled"
    ];

    if (!validStatuses.includes(req.query.status)) {

      return res.status(400).json({
        error: "Statut invalide."
      });

    }

    filter.status = req.query.status;

  }


  // RECUPERATION DES DEMANDES ET COMPTEURS

  const [
    requests,
    total,
    pendingReceived,
    pendingSent
  ] = await Promise.all([

    ExchangeRequest.find(filter)
      .sort({
        requestedAt: -1,
        _id: -1
      })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .lean(),

    ExchangeRequest.countDocuments(filter),

    ExchangeRequest.countDocuments({
      recipient: req.user._id,
      status: "pending"
    }),

    ExchangeRequest.countDocuments({
      sender: req.user._id,
      status: "pending"
    })

  ]);


  // IDENTIFIANTS DES AUTRES MEMBRES

  const memberIds = requests.map(request =>

    direction === "received"

      ? request.sender

      : request.recipient

  );


  // RECUPERATION DES PROFILS

  const members = await User.find({

    _id: {
      $in: memberIds
    }

  })
    .select(MEMBER_FIELDS)
    .lean();


  const memberMap = new Map(

    members.map(member => [
      String(member._id),
      member
    ])

  );


  // FORMATAGE DES RESULTATS

  const formattedRequests =
    requests.map(request => {

      const otherId =

        direction === "received"

          ? request.sender

          : request.recipient;

      return formatRequest(

        request,

        req.user,

        memberMap.get(String(otherId))

      );

    });


  return res.json({

    requests: formattedRequests,

    total,

    page,

    pageSize: PAGE_SIZE,

    totalPages: Math.ceil(
      total / PAGE_SIZE
    ),

    counts: {

      pendingReceived,

      pendingSent

    }

  });

});


// ==========================================
// ACCEPTER, REFUSER OU ANNULER UNE DEMANDE
// ==========================================

router.patch("/:id", async (req, res) => {

  const { action } = req.body || {};

  if (
    !mongoose.isObjectIdOrHexString(req.params.id)
  ) {

    return res.status(400).json({
      error: "Identifiant invalide."
    });

  }


  if (
    !["accept", "reject", "cancel"].includes(action)
  ) {

    return res.status(400).json({
      error: "Action invalide."
    });

  }


  // VERIFIER QUE LE MEMBRE PARTICIPE A LA DEMANDE

  const request =
    await ExchangeRequest.findOne({

      attemptId: req.params.id,

      $or: [

        {
          sender: req.user._id
        },

        {
          recipient: req.user._id
        }

      ]

    });


  if (!request) {

    return res.status(404).json({
      error: "Demande introuvable."
    });

  }


  // SEULES LES DEMANDES EN ATTENTE
  // PEUVENT ETRE MODIFIEES

  if (request.status !== "pending") {

    return res.status(409).json({
      error:
        "Cette demande n'est plus en attente."
    });

  }


  const isSender =
    String(request.sender) ===
    String(req.user._id);

  const isRecipient =
    String(request.recipient) ===
    String(req.user._id);


  let newStatus;

  let message;


  // ANNULATION PAR L'EXPEDITEUR

  if (action === "cancel") {

    if (!isSender) {

      return res.status(403).json({
        error:
          "Seul l'expéditeur peut annuler la demande."
      });

    }

    newStatus = "cancelled";

    message = "Demande annulée.";

  }


  // ACCEPTATION OU REFUS PAR LE DESTINATAIRE

  if (
    action === "accept" ||
    action === "reject"
  ) {

    if (!isRecipient) {

      return res.status(403).json({
        error:
          "Seul le destinataire peut répondre."
      });

    }

    newStatus =

      action === "accept"

        ? "accepted"

        : "rejected";

    message =

      action === "accept"

        ? "Demande acceptée."

        : "Demande refusée.";

  }


  // RECUPERER L'AUTRE MEMBRE

  const otherMember = await findMember(

    isSender

      ? request.recipient

      : request.sender

  );


  // VERIFIER LES COMPTES AVANT ACCEPTATION

  if (
    action === "accept" &&
    !canInteract(req.user, otherMember)
  ) {

    return res.status(409).json({
      error:
        "Ce membre n'est plus disponible."
    });

  }


  // MISE A JOUR ATOMIQUE DE LA DEMANDE

  const updated =
    await ExchangeRequest.findOneAndUpdate(

      {

        attemptId: req.params.id,

        status: "pending",

        ...(isSender

          ? { sender: req.user._id }

          : { recipient: req.user._id }

        )

      },

      {

        $set: {

          status: newStatus,

          respondedAt: new Date()

        }

      },

      {

        new: true,

        runValidators: true

      }

    );


  if (!updated) {

    return res.status(409).json({
      error:
        "La demande a déjà été modifiée."
    });

  }


  return res.json({

    message,

    request: formatRequest(
      updated,
      req.user,
      otherMember
    )

  });

});


export default router;
