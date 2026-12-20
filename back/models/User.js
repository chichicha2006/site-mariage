import mongoose from "mongoose";

const requiredForUser = function () {
  return this.role !== "admin";
};

const userSchema = new mongoose.Schema(
  {
    // Informations du compte
    pseudo: { type: String, required: true, unique: true, trim: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    passwordHash: { type: String, required: true, select: false },

    // Informations personnelles
    nom: { type: String, required: true, trim: true },
    prenom: { type: String, required: true, trim: true },
    age: { type: Number, required: true, min: 16, max: 120 },
    dateNaissance: { type: Date, required: requiredForUser },
    sexe: { type: String, enum: ["Homme", "Femme"], required: requiredForUser },
    whatsapp: { type: String, trim: true, required: requiredForUser, select: false },
    pays: { type: String, required: requiredForUser },
    ville: { type: String, trim: true, required: requiredForUser },
    taille: { type: Number, min: 1, required: requiredForUser },

    // Situation personnelle
    statutCivil: {
      type: String,
      enum: ["Célibataire", "Divorcé(e)", "Marié(e)", "Veuf/Veuve"],
      required: requiredForUser
    },

    nombreEnfants: {
      type: Number,
      min: 0,
      required: requiredForUser
    },

    statutProfessionnel: {
      type: String,
      required: requiredForUser
    },

    langues: {
      type: [String],
      default: undefined,
      required: requiredForUser,
      validate: {
        validator: function (value) {
          return Array.isArray(value) && value.length > 0;
        },
        message: "Sélectionnez au moins une langue."
      }
    },

    // Religion et pratique
    minhaj: { type: String, trim: true, required: requiredForUser },
    tenueVestimentaire: { type: String, trim: true, required: requiredForUser },
    apprentissageReligieux: { type: String, trim: true, required: requiredForUser },

    // Personnalité et projets
    personnalite: { type: String, trim: true, required: requiredForUser },
    projets: { type: String, trim: true, required: requiredForUser },

    // Recherche matrimoniale
    acceptePolygamie: { type: Boolean, required: requiredForUser },
    accepteEnfants: { type: Boolean, required: requiredForUser },
    profilRecherche: { type: String, trim: true, required: requiredForUser },
    criteresRedhibitoires: { type: String, trim: true, required: requiredForUser },

    // Gestion du compte
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user"
    },

    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending"
    },
  },
  {
    timestamps: true,

    toJSON: {
      transform(doc, ret) {
        ret.id = ret._id.toString();
        ret.created_at = ret.createdAt;

        delete ret._id;
        delete ret.__v;
        delete ret.createdAt;
        delete ret.updatedAt;
        delete ret.passwordHash;

        return ret;
      },
    },
  }
);

export default mongoose.model("User", userSchema);