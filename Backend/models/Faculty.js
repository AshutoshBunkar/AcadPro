import mongoose from "mongoose";
import bcrypt from "bcrypt";

const facultySchema = new mongoose.Schema(
  {
    sessionVersion: { type: Number, default: 0 },
    invitationPending: { type: Boolean, default: false },
    emailVerifiedAt: Date,
    email: {
      type: String,
      required: true,
      unique: true,
    },

    password: {
      type: String,
      required: true,
    },

    name: {
      type: String,
      required: true,
    },

    designation: {
      type: String,
      trim: true,
      default: "",
    },

    department: {
      type: String,
      trim: true,
      default: "",
    },

    specialization: {
      type: String,
      trim: true,
      default: "",
    },

    phone: {
      type: String,
      trim: true,
      default: "",
    },

    officeLocation: {
      type: String,
      trim: true,
      default: "",
    },

    officeHours: {
      type: String,
      trim: true,
      default: "",
    },

    qualifications: { type: String, trim: true, maxlength: 1200 },
    experience: { type: String, trim: true, maxlength: 1200 },
    researchInterests: { type: String, trim: true, maxlength: 1200 },
    publications: { type: String, trim: true, maxlength: 1200 },
    scholarUrl: { type: String, trim: true, maxlength: 2048 },
    professionalUrl: { type: String, trim: true, maxlength: 2048 },
    avatar: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true }
);

// Automatically hash password before saving
facultySchema.pre("save", async function () {
  if (!this.isModified("password")) return;

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});


// Compare password during login
facultySchema.methods.isPasswordCorrect = async function (password) {
  return await bcrypt.compare(password, this.password);
};

export const Faculty = mongoose.model("Faculty", facultySchema);
export default Faculty;