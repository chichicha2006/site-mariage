// stocker les demandes d'echange dans la bd

import mongoose from "mongoose";

const exchangeRequestSchema = new mongoose.Schema(

  {


    pairKey: {
      type: String,
      required: true,
      unique: true
    },



    attemptId: {
      type: mongoose.Schema.Types.ObjectId,
      default: () => new mongoose.Types.ObjectId(),
      required: true,
      unique: true
    },



    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },


    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },



    status: {
      type: String,

      enum: [
        "pending",
        "accepted",
        "rejected",
        "cancelled"
      ],

      default: "pending",
      required: true
    },


    requestedAt: {
      type: Date,
      default: Date.now,
      required: true
    },


    respondedAt: {
      type: Date,
      default: null
    }

  },

  {
    timestamps: true
  }

);



exchangeRequestSchema.index({
  sender: 1,
  requestedAt: -1
});

exchangeRequestSchema.index({
  recipient: 1,
  requestedAt: -1
});


export default mongoose.model(
  "ExchangeRequest",
  exchangeRequestSchema
);
