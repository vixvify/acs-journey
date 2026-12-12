import { pool } from "./db.js";
import express from "express";
import session from "express-session";
import argon2 from "argon2";

const app = express();
app.use(express.json());
app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: false,
      sameSite: "lax",
      maxAge: 1000 * 60 * 15,
    },
  }),
);

const email_regex = /^((?!\.)[\w\-_.]*[^.])(@\w+)(\.\w+(\.\w+)?[^.\W])$/;

const validUserRegister = (student_id, email, password) => {
  if (
    typeof student_id !== "string" ||
    !student_id ||
    student_id.trim().length !== 10
  ) {
    throw new Error("invalid input");
  }

  if (typeof email !== "string" || !email || !email_regex.test(email)) {
    throw new Error("invalid input");
  }

  if (!password || password.length < 8) {
    throw new Error("invalid input");
  }

  return {
    student_id: student_id.trim(),
    email: email.toLowerCase().trim(),
    password,
  };
};

const validUserLogin = (email, password) => {
  if (typeof email !== "string" || !email || !email_regex.test(email)) {
    throw new Error("invalid input");
  }

  if (!password || password.length < 8) {
    throw new Error("invalid input");
  }

  return {
    email: email.toLowerCase().trim(),
    password,
  };
};

app.post("/api/register", async (req, res) => {
  try {
    const { student_id, email, password } = validUserRegister(
      req.body.student_id,
      req.body.email,
      req.body.password,
    );

    const remain_student_id = await pool.query(
      `SELECT student_id
       FROM users
       WHERE student_id = $1`,
      [student_id],
    );

    if (remain_student_id.rows.length !== 0) {
      return res.status(409).json({ message: "duplicate student_id" });
    }

    const remain_email = await pool.query(
      `SELECT email
       FROM users
       WHERE LOWER(email) = $1`,
      [email],
    );

    if (remain_email.rows.length !== 0) {
      return res.status(409).json({ message: "duplicate email" });
    }

    const password_hash = await argon2.hash(password, {
      type: argon2.argon2id,
    });

    const result = await pool.query(
      `INSERT INTO users (student_id, email, password_hash)
           VALUES ($1, $2, $3)
           RETURNING id, student_id, email, is_active`,
      [student_id, email, password_hash],
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);

    if (err.message === "invalid input") {
      return res.status(400).json({
        message: "invalid input",
      });
    }
    return res.status(500).json({
      error: "Unable to register",
    });
  }
});

app.post("/api/login", async (req, res, next) => {
  try {
    const { email, password } = validUserLogin(
      req.body.email,
      req.body.password,
    );

    const result = await pool.query(
      "SELECT * FROM users WHERE LOWER(email) = $1",
      [email],
    );

    const user = result.rows[0];

    if (!user || !(await argon2.verify(user.password_hash, password))) {
      return res.status(401).json({
        message: "Invalid credentials",
      });
    }

    if (!user.is_active) {
      return res.status(401).json({
        message: "Account suspended",
      });
    }

    req.session.regenerate((err) => {
      if (err) return next(err);

      req.session.userId = user.id;
      req.session.email = user.email;
      req.session.student_id = user.student_id;

      return res.status(200).json({
        message: "Login successful",
        user: {
          id: user.id,
          student_id: user.student_id,
          email: user.email,
        },
      });
    });
  } catch (err) {
    console.error(err);
    if (err.message === "invalid input") {
      return res.status(400).json({
        message: "invalid input",
      });
    }
    return res.status(500).json({
      message: "Unable to login",
    });
  }
});

const port = Number(process.env.PORT || 3000);

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
