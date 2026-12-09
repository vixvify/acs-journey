import { pool } from "./db.js";
import express from "express";
import session from "express-session";
import "dotenv/config";
import bcrypt from "bcryptjs";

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
      maxAge: 1000 * 60 * 60,
    },
  }),
);

const isValidNum = (num) => {
  const id = Number(num);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

const isValidUser = (username, password) => {
  if (
    typeof username !== "string" ||
    !username ||
    username.trim().length < 3 ||
    username.trim().length > 50
  ) {
    return false;
  }

  if (typeof password !== "string" || !password || password.trim().length < 8) {
    return false;
  }

  return true;
};

const requireAuth = (req, res, next) => {
  if (!req.session.userId) {
    return res.status(401).json({
      message: "Unauthorized",
    });
  }

  next();
};

app.get("/", (req, res) => {
  res.status(200).send("Hello backend!");
});

app.post("/api/register", async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!isValidUser(username, password)) {
      return res.status(400).json({ message: "invalid input" });
    }

    const remain_username = await pool.query(
      `SELECT username
       FROM users
       WHERE username = $1`,
      [username],
    );

    if (remain_username.rows.length !== 0) {
      return res.status(409).json({ message: "duplicate username" });
    }

    const password_hash = await bcrypt.hash(password, 15);

    const result = await pool.query(
      `INSERT INTO users (username, password_hash, role)
           VALUES ($1, $2, $3)
           RETURNING id, username, role`,
      [username.trim(), password_hash, "USER"],
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);

    return res.status(500).json({
      error: "Unable to register",
    });
  }
});

app.post("/login", async (req, res, next) => {
  const { username, password } = req.body;

  const result = await pool.query("SELECT * FROM users WHERE username = $1", [
    username,
  ]);

  const user = result.rows[0];

  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({
      message: "Invalid credentials",
    });
  }

  req.session.regenerate((err) => {
    if (err) return next(err);

    req.session.userId = user.id;

    return res.json({
      message: "Login successful",
    });
  });
});

app.get("/profile", requireAuth, (req, res) => {
  res.json({
    userId: req.session.userId,
  });
});

app.post("/logout", (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);

    res.clearCookie("connect.sid");

    res.json({
      message: "Logout successful",
    });
  });
});

const port = Number(process.env.PORT || 3000);

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
