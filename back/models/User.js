import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    pseudo: { type: String, required: true, unique: true, trim: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    passwordHash: { type: String, required: true, select: false },
    nom: { type: String, required: true, trim: true },
    prenom: { type: String, required: true, trim: true },
    age: { type: Number, required: true, min: 1, max: 120 },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
  },
  {
    timestamps: true,
    // Renvoie le même format que l'ancienne version : id, created_at, sans le hash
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