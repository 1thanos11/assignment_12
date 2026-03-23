import mongoose from "mongoose";

const tokenSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    jti: {
      type: String,
      required: true,
    },
    expiresIn: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

//index
tokenSchema.index("expiresIn", { expireAfterSeconds: 0 });

//model
export const Token =
  mongoose.models.Token || mongoose.model("Token", tokenSchema);
