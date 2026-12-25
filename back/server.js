import "dotenv/config";
import "express-async-errors";

import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";

import { connectDB } from "./db.js";

import User from "./models/User.js";
import ExchangeRequest from "./models/ExchangeRequest.js";

import authRoutes from "./routes/auth.js";
import adminRoutes from "./routes/admin.js";
import memberRoutes from "./routes/members.js";
import exchangeRequestRoutes from "./routes/exchangeRequests.js";

const app = express();

app.use(cors({
  origin: "http://localhost:5173"
}));

app.use(express.json());


// ROUTES API

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/members", memberRoutes);
app.use("/api/exchange-requests", exchangeRequestRoutes);


// GESTION DES ERREURS

app.use((err, req, res, next) => {
  if (err.code === 11000) {
    return res.status(409).json({
      error: "Une donnée identique existe déjà."
    });
  }

  console.error(err);

  return res.status(500).json({
    error: "Erreur serveur."
  });
});


// DEMARRAGE DU SERVEUR

async function start() {
  await connectDB();

  await ExchangeRequest.createIndexes();

  // SUPPRESSION DES ANCIENNES DEMANDES ANNULEES

  await ExchangeRequest.deleteMany({
    status: "cancelled"
  });


  // CREATION AUTOMATIQUE DU COMPTE ADMIN

  const adminExists = await User.findOne({
    role: "admin"
  });

  if (!adminExists) {
    await User.create({
      pseudo: process.env.ADMIN_PSEUDO,
      email: process.env.ADMIN_EMAIL,

      passwordHash: bcrypt.hashSync(
        process.env.ADMIN_PASSWORD,
        10
      ),

      nom: "Admin",
      prenom: "Admin",
      age: 99,
      role: "admin",
      status: "approved"
    });

    console.log(
      `Compte admin créé : ${process.env.ADMIN_EMAIL}`
    );
  }

  const PORT = process.env.PORT || 3000;

  app.listen(PORT, () =>
    console.log(`API sur http://localhost:${PORT}`)
  );
}

start().catch(error => {
  console.error(
    "Erreur au démarrage du serveur :",
    error
  );

  process.exit(1);
});