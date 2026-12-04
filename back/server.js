import "dotenv/config";
import "express-async-errors"; // permet d'utiliser async/await dans les routes Express 4
import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import { connectDB } from "./db.js";
import User from "./models/User.js";
import authRoutes from "./routes/auth.js";
import adminRoutes from "./routes/admin.js";

const app = express();
app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);

// Gestion globale des erreurs
app.use((err, req, res, next) => {
  if (err.code === 11000) {
    return res.status(409).json({ error: "Pseudo ou email déjà utilisé." });
  }
  console.error(err);
  res.status(500).json({ error: "Erreur serveur." });
});

async function start() {
  await connectDB();

  // Création automatique du compte admin au premier lancement
  const adminExists = await User.findOne({ role: "admin" });
  if (!adminExists) {
    await User.create({
      pseudo: process.env.ADMIN_PSEUDO,
      email: process.env.ADMIN_EMAIL,
      passwordHash: bcrypt.hashSync(process.env.ADMIN_PASSWORD, 10),
      nom: "Admin",
      prenom: "Admin",
      age: 99,
      role: "admin",
      status: "approved",
    });
    console.log(`Compte admin créé : ${process.env.ADMIN_EMAIL}`);
  }

  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`API sur http://localhost:${PORT}`));
}

start();