import mongoose from "mongoose";

const messageSchema = new mongoose.Schema({

  conversation: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  },

  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },

  content: {
    type: String,
    required: true,
    trim: true,
    maxlength: 2000
  },

  sentAt: {
    type: Date,
    default: Date.now,
    required: true
  },

  readAt: {
    type: Date,
    default: null
  }

});

messageSchema.index({
  conversation: 1,
  sentAt: 1
});

export default mongoose.model(
  "Message",
  messageSchema
);