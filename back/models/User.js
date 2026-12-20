import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    pseudo: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },

    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true
    },

    passwordHash: {
      type: String,
      required: true,
      select: false
    },

    nom: {
      type: String,
      required: true,
      trim: true
    },

    prenom: {
      type: String,
      required: true,
      trim: true
    },

    age: {
      type: Number,
      required: true,
      min: 1,
      max: 120
    },

    dateNaissance: {
      type: Date
    },

    sexe: {
      type: String,
      enum: ["Homme", "Femme"]
    },

    whatsapp: {
      type: String,
      trim: true
    },

    pays: {
      type: String,
      trim: true
    },

    ville: {
      type: String,
      trim: true
    },

    taille: {
      type: Number,
      min: 1
    },

    statutCivil: {
      type: String,
      trim: true
    },

    nombreEnfants: {
      type: Number,
      min: 0
    },

    statutProfessionnel: {
      type: String,
      trim: true
    },

    langues: {
      type: [String],
      default: undefined
    },

    minhaj: {
      type: String,
      trim: true
    },

    tenueVestimentaire: {
      type: String,
      trim: true
    },

    apprentissageReligieux: {
      type: String,
      trim: true
    },

    personnalite: {
      type: String,
      trim: true
    },

    projets: {
      type: String,
      trim: true
    },

    profilRecherche: {
      type: String,
      trim: true
    },

    criteresRedhibitoires: {
      type: String,
      trim: true
    },

    acceptePolygamie: {
      type: Boolean
    },

    accepteEnfants: {
      type: Boolean
    },

    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user"
    },

    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending"
    }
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
      }
    }
  }
);

export default mongoose.model(
  "User",
  userSchema
);