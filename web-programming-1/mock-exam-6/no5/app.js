import { randomInt, createHmac } from "node:crypto";
import nodemailer from "nodemailer";
import express from "express";
import "dotenv/config";

const otp_store = new Map();

const app = express();
app.use(express.json());

export const generateOTP = () => {
  return randomInt(0, 1000000).toString().padStart(6, "0");
};

export const hashOTP = (email, otp) => {
  return createHmac("sha256", process.env.OTP_SECRET)
    .update(`${email}:${otp}`)
    .digest("hex");
};

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD,
  },
});

const sendOTP = async (email, otp) => {
  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to: email,
    subject: "Your verification code",
    text: `Your OTP is ${otp}. It expires in 5 minutes.`,
  });
};

app.post("/auth/send-otp", async (req, res) => {
  const { email } = req.body;

  if (typeof email !== "string" || !email.trim()) {
    return res.status(400).json({
      message: "Invalid email",
    });
  }

  const otp = generateOTP();

  otp_store.set(email, {
    hash: hashOTP(email, otp),
    expiresAt: Date.now() + 5 * 60 * 1000,
    attempts: 0,
  });

  try {
    await sendOTP(email, otp);

    return res.status(200).json({
      message: "OTP sent successfully",
    });
  } catch (error) {
    otp_store.delete(email);

    return res.status(500).json({
      message: "Failed to send OTP",
    });
  }
});

app.post("/auth/verify-otp", (req, res) => {
  const { email, otp } = req.body;

  if (
    typeof email !== "string" ||
    typeof otp !== "string" ||
    !/^\d{6}$/.test(otp)
  ) {
    return res.status(400).json({
      message: "Invalid input",
    });
  }

  const stored = otp_store.get(email);

  if (!stored || Date.now() >= stored.expiresAt) {
    otp_store.delete(email);

    return res.status(400).json({
      message: "Invalid or expired OTP",
    });
  }

  if (stored.hash !== hashOTP(email, otp)) {
    stored.attempts++;

    if (stored.attempts >= 5) {
      otp_store.delete(email);
    }

    return res.status(400).json({
      message: "Invalid OTP",
    });
  }

  otp_store.delete(email);

  return res.status(200).json({
    message: "OTP verified successfully",
  });
});

app.listen(3000, () => {
  console.log("http://localhost:3000");
});
