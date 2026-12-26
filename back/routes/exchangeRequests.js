import { Router } from "express";
import Message from "../models/Message.js";
import mongoose from "mongoose";
import User from "../models/User.js";
import ExchangeRequest from "../models/ExchangeRequest.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

const REFUSAL_DELAY = 7 * 24 * 60 * 60 * 1000;
const PAGE_SIZE = 24;
const EXCHANGE_DURATION = 15 * 24 * 60 * 60 * 1000;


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


// VERIFICATION DES MEMBRES

function isEligibleMember(user) {
  if (!user) return false;

  const age = calculateAge(user.dateNaissance);

  return (
    user.role === "user" &&
    user.status === "approved" &&
    ["Homme", "Femme"].includes(user.sexe) &&
    age !== null &&
    age >= 18
  );
}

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
      error: "Accès réservé aux membres majeurs validés."
    });
  }

  res.set("Cache-Control", "no-store");

  next();
});


// IDENTIFIANT COMMUN AUX DEUX MEMBRES

function createPairKey(firstId, secondId) {
  return [String(firstId), String(secondId)]
    .sort()
    .join("_");
}


// INFORMATIONS AUTORISEES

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

async function findMember(id) {
  if (!mongoose.isObjectIdOrHexString(id)) {
    return null;
  }

  return User.findById(id)
    .select(MEMBER_FIELDS)
    .lean();
}

function formatMember(member) {
  if (!member) return null;

  return {
    id: String(member._id),
    pseudo: member.pseudo,
    age: calculateAge(member.dateNaissance),
    pays: member.pays,
    ville: member.ville,
    statutCivil: member.statutCivil
  };
}


// DELAI DE 7 JOURS APRES UN REFUS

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

function canSendRequest(request) {
  if (!request) return true;

  if (request.status === "rejected") {
    const retryDate = getRetryDate(request);

    return (
      retryDate !== null &&
      Date.now() >= retryDate.getTime()
    );
  }

  return false;
}


// FORMAT DES DEMANDES

function formatRequest(request, user, otherMember) {
  const direction =
    String(request.sender) === String(user._id)
      ? "sent"
      : "received";

  const eligible = canInteract(user, otherMember);

  return {
    id: String(request.attemptId),
    direction,
    status: request.status,
    requestedAt: request.requestedAt,
    respondedAt: request.respondedAt,
    retryAt: getRetryDate(request),

    canSend: eligible && canSendRequest(request),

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

    member: eligible
      ? formatMember(otherMember)
      : null
  };
}


// ENVOYER UNE DEMANDE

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

  if (memberId === String(req.user._id)) {
    return res.status(400).json({
      error: "Vous ne pouvez pas vous envoyer une demande."
    });
  }

  const recipient = await findMember(memberId);

  if (!canInteract(req.user, recipient)) {
    return res.status(404).json({
      error: "Ce profil est indisponible."
    });
  }

  const pairKey = createPairKey(
    req.user._id,
    recipient._id
  );

  const existing = await ExchangeRequest.findOne({
    pairKey
  });

  if (existing && !canSendRequest(existing)) {

    if (existing.status === "pending") {
      return res.status(409).json({
        error: "Une demande est déjà en attente entre ces deux membres."
      });
    }

    if (existing.status === "accepted") {
      return res.status(409).json({
        error: "Une demande a déjà été acceptée entre ces deux membres."
      });
    }

    return res.status(409).json({
      error: "Vous devez attendre 7 jours après le refus.",
      retryAt: getRetryDate(existing)
    });
  }

  const requestData = {
    sender: req.user._id,
    recipient: recipient._id,
    attemptId: new mongoose.Types.ObjectId(),
    status: "pending",
    requestedAt: new Date(),
    respondedAt: null
  };

  try {
    let request;

    if (!existing) {

      request = await ExchangeRequest.create({
        pairKey,
        ...requestData
      });

    } else {

      request = await ExchangeRequest.findOneAndUpdate(
        {
          _id: existing._id,
          attemptId: existing.attemptId,
          status: "rejected",
          respondedAt: {
            $ne: null,
            $lte: new Date(Date.now() - REFUSAL_DELAY)
          }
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
          error: "La demande a été modifiée. Veuillez actualiser."
        });
      }
    }

    return res.status(201).json({
      message: "Votre demande d'échange a été envoyée.",
      request: formatRequest(request, req.user, recipient)
    });

  } catch (error) {

    if (error.code === 11000) {
      return res.status(409).json({
        error: "Une demande existe déjà. Veuillez actualiser."
      });
    }

    throw error;
  }
});


// ETAT D'UNE DEMANDE ENTRE DEUX MEMBRES

router.get("/with/:memberId", async (req, res) => {

  const member = await findMember(req.params.memberId);

  if (!canInteract(req.user, member)) {
    return res.status(404).json({
      error: "Ce profil est indisponible."
    });
  }

  const pairKey = createPairKey(
    req.user._id,
    member._id
  );

  const request = await ExchangeRequest.findOne({
    pairKey
  });

  return res.json({
    canSend: canSendRequest(request),

    request: request
      ? formatRequest(request, req.user, member)
      : null
  });
});


// COMPTEURS DES NOTIFICATIONS

router.get("/pending-count", async (req, res) => {

  const [pendingReceived, requests] =
    await Promise.all([

      ExchangeRequest.countDocuments({
        recipient: req.user._id,
        status: "pending"
      }),

      ExchangeRequest.find({
        status: "accepted",
        $or: [
          { sender: req.user._id },
          { recipient: req.user._id }
        ]
      }).lean()

    ]);

  const memberIds = requests.map(request =>
    String(request.sender) === String(req.user._id)
      ? request.recipient
      : request.sender
  );

  const members = await User.find({
    _id: { $in: memberIds }
  })
    .select(MEMBER_FIELDS)
    .lean();

  const memberMap = new Map(
    members.map(member => [
      String(member._id),
      member
    ])
  );

  const allowedRequests = requests.filter(request => {

    const otherId =
      String(request.sender) === String(req.user._id)
        ? request.recipient
        : request.sender;

    return canInteract(
      req.user,
      memberMap.get(String(otherId))
    );

  });

  const unreadMessages = await Message.countDocuments({
    conversation: {
      $in: allowedRequests.map(request => request.attemptId)
    },
    sender: {
      $ne: req.user._id
    },
    readAt: null
  });

  return res.json({
    pendingReceived,
    unreadMessages
  });

});


// RECUPERER LES DEMANDES RECUES OU ENVOYEES

router.get("/", async (req, res) => {

  const direction = req.query.direction || "received";

  if (!["received", "sent"].includes(direction)) {
    return res.status(400).json({
      error: "Type de demande invalide."
    });
  }

  const page = Number(req.query.page || 1);

  if (
    !Number.isSafeInteger(page) ||
    page < 1 ||
    page > 100000
  ) {
    return res.status(400).json({
      error: "Numéro de page invalide."
    });
  }

  const filter =
    direction === "received"
      ? { recipient: req.user._id }
      : { sender: req.user._id };

  if (req.query.status) {

    const validStatuses = [
      "pending",
      "accepted",
      "rejected"
    ];

    if (!validStatuses.includes(req.query.status)) {
      return res.status(400).json({
        error: "Statut invalide."
      });
    }

    filter.status = req.query.status;
  }

  const [
    requests,
    total,
    pendingReceived,
    pendingSent
  ] = await Promise.all([

    ExchangeRequest.find(filter)
      .sort({ requestedAt: -1, _id: -1 })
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

  const memberIds = requests.map(request =>
    direction === "received"
      ? request.sender
      : request.recipient
  );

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

  const formattedRequests = requests.map(request => {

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
    totalPages: Math.ceil(total / PAGE_SIZE),

    counts: {
      pendingReceived,
      pendingSent
    }
  });
});


// CALCUL DU COMPTEUR DES 15 JOURS

function getConversationTiming(firstMessageAt) {

  const expiresAt = firstMessageAt
    ? new Date(
        new Date(firstMessageAt).getTime() +
        EXCHANGE_DURATION
      )
    : null;

  const remainingTime = expiresAt
    ? expiresAt.getTime() - Date.now()
    : null;

  return {
    firstMessageAt: firstMessageAt || null,
    expiresAt,

    isClosed:
      remainingTime !== null &&
      remainingTime <= 0,

    remainingDays: remainingTime !== null
      ? Math.max(
          0,
          Math.ceil(
            remainingTime / (24 * 60 * 60 * 1000)
          )
        )
      : null
  };
}


// RECUPERER LES CONVERSATIONS

router.get("/conversations", async (req, res) => {

  const requests = await ExchangeRequest.find({
    status: "accepted",
    $or: [
      { sender: req.user._id },
      { recipient: req.user._id }
    ]
  })
    .sort({ respondedAt: -1 })
    .lean();

  const memberIds = requests.map(request =>
    String(request.sender) === String(req.user._id)
      ? request.recipient
      : request.sender
  );

  const members = await User.find({
    _id: { $in: memberIds }
  })
    .select(MEMBER_FIELDS)
    .lean();

  const memberMap = new Map(
    members.map(member => [
      String(member._id),
      member
    ])
  );

  const summaries = await Message.aggregate([

    {
      $match: {
        conversation: {
          $in: requests.map(request => request.attemptId)
        }
      }
    },

    {
      $sort: {
        sentAt: 1,
        _id: 1
      }
    },

    {
      $group: {

        _id: "$conversation",

        firstMessageAt: {
          $first: "$sentAt"
        },

        lastMessage: {
          $last: "$content"
        },

        lastMessageAt: {
          $last: "$sentAt"
        },

        lastMessageSender: {
          $last: "$sender"
        },

        lastMessageReadAt: {
          $last: {
            $ifNull: ["$readAt", null]
          }
        },

        unreadCount: {
          $sum: {
            $cond: [
              {
                $and: [
                  {
                    $ne: ["$sender", req.user._id]
                  },
                  {
                    $eq: [
                      { $ifNull: ["$readAt", null] },
                      null
                    ]
                  }
                ]
              },
              1,
              0
            ]
          }
        }

      }
    }

  ]);

  const summaryMap = new Map(
    summaries.map(summary => [
      String(summary._id),
      summary
    ])
  );

  const conversations = requests.flatMap(request => {

    const otherId =
      String(request.sender) === String(req.user._id)
        ? request.recipient
        : request.sender;

    const member = memberMap.get(String(otherId));

    if (!canInteract(req.user, member)) {
      return [];
    }

    const summary = summaryMap.get(
      String(request.attemptId)
    );

    return [{

      id: String(request.attemptId),

      member: formatMember(member),

      acceptedAt: request.respondedAt,

      lastMessage: summary?.lastMessage || null,

      lastMessageAt: summary?.lastMessageAt || null,

      lastMessageMine: Boolean(
        summary &&
        String(summary.lastMessageSender) ===
        String(req.user._id)
      ),

      lastMessageReadAt:
        summary?.lastMessageReadAt || null,

      unreadCount: summary?.unreadCount || 0,

      ...getConversationTiming(
        summary?.firstMessageAt
      )

    }];

  });

  conversations.sort((a, b) =>
    new Date(b.lastMessageAt || b.acceptedAt) -
    new Date(a.lastMessageAt || a.acceptedAt)
  );

  return res.json({ conversations });

});


// VERIFICATION DE L'ACCES A LA CONVERSATION

async function findConversation(id, user) {

  if (!mongoose.isObjectIdOrHexString(id)) {
    return null;
  }

  const request = await ExchangeRequest.findOne({
    attemptId: id,
    status: "accepted",
    $or: [
      { sender: user._id },
      { recipient: user._id }
    ]
  });

  if (!request) return null;

  const otherId =
    String(request.sender) === String(user._id)
      ? request.recipient
      : request.sender;

  const member = await findMember(otherId);

  if (!canInteract(user, member)) {
    return null;
  }

  return request;
}


// FORMAT D'UN MESSAGE

function formatMessage(message, user) {
  return {
    id: String(message._id),
    content: message.content,
    sentAt: message.sentAt,
    readAt: message.readAt || null,

    mine:
      String(message.sender) === String(user._id)
  };
}


// RECUPERER LES MESSAGES

router.get(
  "/conversations/:id/messages",
  async (req, res) => {

    const conversation = await findConversation(
      req.params.id,
      req.user
    );

    if (!conversation) {
      return res.status(404).json({
        error: "Conversation introuvable."
      });
    }

    const messages = await Message.find({
      conversation: conversation.attemptId
    })
      .sort({ sentAt: 1, _id: 1 })
      .lean();

    return res.json({

      messages: messages.map(message =>
        formatMessage(message, req.user)
      ),

      ...getConversationTiming(
        messages[0]?.sentAt
      )

    });

  }
);


// ENVOYER UN MESSAGE

router.post(
  "/conversations/:id/messages",
  async (req, res) => {

    const conversation = await findConversation(
      req.params.id,
      req.user
    );

    if (!conversation) {
      return res.status(404).json({
        error: "Conversation introuvable."
      });
    }

    const content =
      typeof req.body?.content === "string"
        ? req.body.content.trim()
        : "";

    if (!content || content.length > 2000) {
      return res.status(400).json({
        error: "Le message doit contenir entre 1 et 2000 caractères."
      });
    }

    const firstMessage = await Message.findOne({
      conversation: conversation.attemptId
    })
      .sort({ sentAt: 1, _id: 1 })
      .lean();

    const timing = getConversationTiming(
      firstMessage?.sentAt
    );

    if (timing.isClosed) {
      return res.status(403).json({
        error: "Cette discussion est terminée."
      });
    }

    const message = await Message.create({
      conversation: conversation.attemptId,
      sender: req.user._id,
      content,
      sentAt: new Date()
    });

    return res.status(201).json({

      message: formatMessage(message, req.user),

      ...getConversationTiming(
        firstMessage?.sentAt || message.sentAt
      )

    });

  }
);


// MARQUER LES MESSAGES COMME LUS

router.patch(
  "/conversations/:id/read",
  async (req, res) => {

    const conversation = await findConversation(
      req.params.id,
      req.user
    );

    if (!conversation) {
      return res.status(404).json({
        error: "Conversation introuvable."
      });
    }

    const { messageIds } = req.body || {};

    if (
      !Array.isArray(messageIds) ||
      messageIds.length === 0 ||
      messageIds.length > 200 ||
      !messageIds.every(id =>
        typeof id === "string" &&
        mongoose.isObjectIdOrHexString(id)
      )
    ) {
      return res.status(400).json({
        error: "Identifiants des messages invalides."
      });
    }

    const readAt = new Date();

    await Message.updateMany(
      {
        _id: { $in: messageIds },
        conversation: conversation.attemptId,
        sender: {
          $ne: req.user._id
        },
        readAt: null
      },
      {
        $set: { readAt }
      }
    );

    return res.json({
      message: "Messages marqués comme lus.",
      readAt
    });

  }
);


// ACCEPTER, REFUSER OU ANNULER

router.patch("/:id", async (req, res) => {

  const { action } = req.body || {};

  if (!mongoose.isObjectIdOrHexString(req.params.id)) {
    return res.status(400).json({
      error: "Identifiant invalide."
    });
  }

  if (!["accept", "reject", "cancel"].includes(action)) {
    return res.status(400).json({
      error: "Action invalide."
    });
  }

  const request = await ExchangeRequest.findOne({
    attemptId: req.params.id,
    $or: [
      { sender: req.user._id },
      { recipient: req.user._id }
    ]
  });

  if (!request) {
    return res.status(404).json({
      error: "Demande introuvable."
    });
  }

  if (request.status !== "pending") {
    return res.status(409).json({
      error: "Cette demande n'est plus en attente."
    });
  }

  const isSender =
    String(request.sender) === String(req.user._id);

  const isRecipient =
    String(request.recipient) === String(req.user._id);


  // ANNULATION

  if (action === "cancel") {

    if (!isSender) {
      return res.status(403).json({
        error: "Seul l'expéditeur peut annuler la demande."
      });
    }

    const deleted = await ExchangeRequest.findOneAndDelete({
      attemptId: req.params.id,
      sender: req.user._id,
      status: "pending"
    });

    if (!deleted) {
      return res.status(409).json({
        error: "La demande a déjà été modifiée."
      });
    }

    return res.json({
      message: "Demande annulée.",
      request: null,
      canSend: true
    });

  }


  // ACCEPTATION OU REFUS

  if (!isRecipient) {
    return res.status(403).json({
      error: "Seul le destinataire peut répondre."
    });
  }

  const newStatus =
    action === "accept" ? "accepted" : "rejected";

  const message =
    action === "accept"
      ? "Demande acceptée."
      : "Demande refusée.";

  const otherMember = await findMember(
    isSender ? request.recipient : request.sender
  );

  if (
    action === "accept" &&
    !canInteract(req.user, otherMember)
  ) {
    return res.status(409).json({
      error: "Ce membre n'est plus disponible."
    });
  }

  const updated = await ExchangeRequest.findOneAndUpdate(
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
      error: "La demande a déjà été modifiée."
    });
  }

  return res.json({
    message,
    request: formatRequest(updated, req.user, otherMember)
  });

});

export default router;