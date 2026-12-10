import { pool } from "./db.js";
import express from "express";
import session from "express-session";
import bcrypt from "bcrypt";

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

const requireAdmin = (req, res, next) => {
  if (req.session.role !== "ADMIN") {
    return res.status(403).json({
      message: "Forbidden",
    });
  }

  next();
};

app.post("/api/register", async (req, res) => {
  try {
    const { username, password } = req.body ?? {};
    if (!isValidUser(username, password)) {
      return res.status(400).json({ message: "invalid input" });
    }

    const remain_username = await pool.query(
      `SELECT username
       FROM users
       WHERE username = $1`,
      [username.trim()],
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

app.post("/api/login", async (req, res, next) => {
  try {
    const { username, password } = req.body ?? {};

    if (!isValidUser(username, password)) {
      return res.status(400).json({
        message: "invalid input",
      });
    }

    const result = await pool.query("SELECT * FROM users WHERE username = $1", [
      username.trim(),
    ]);

    const user = result.rows[0];

    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({
        message: "Invalid credentials",
      });
    }

    req.session.regenerate((err) => {
      if (err) return next(err);

      req.session.userId = user.id;
      req.session.username = user.username;
      req.session.role = user.role;

      return res.status(200).json({
        id: user.id,
        username: user.username,
        role: user.role,
      });
    });
  } catch (err) {
    console.error(err);

    return res.status(500).json({
      message: "Unable to login",
    });
  }
});

app.get("/api/me", requireAuth, (req, res) => {
  return res.status(200).json({
    id: req.session.userId,
    username: req.session.username,
    role: req.session.role,
  });
});

app.get("/api/admin", requireAuth, requireAdmin, (req, res) => {
  res.json({
    message: "Welcome admin",
  });
});

app.post("/api/logout", (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);

    res.clearCookie("connect.sid");

    return res.status(204).send();
  });
});

const port = Number(process.env.PORT || 3000);

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
