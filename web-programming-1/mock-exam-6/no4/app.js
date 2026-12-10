import express from "express";

const app = express();
app.use(express.json());

const isValidNum = (num) => {
  const valid = Number(num);
  return Number.isSafeInteger(valid) && valid > 0 ? valid : null;
};

const isValidCourse = (code, name, credits) => {
  if (
    typeof code !== "string" ||
    !code ||
    code.trim().length < 1 ||
    code.trim().length > 10
  ) {
    return false;
  }
  if (
    typeof name !== "string" ||
    !name ||
    name.trim().length < 1 ||
    name.trim().length > 150
  ) {
    return false;
  }
  if (
    typeof credits !== "number" ||
    !Number.isInteger(credits) ||
    !isValidNum(credits) ||
    !credits ||
    Number(credits) < 1 ||
    Number(credits) > 6
  ) {
    return false;
  }

  return true;
};

export function isValidDuration(minutes) {
  return Number.isInteger(minutes) && minutes >= 30 && minutes <= 120;
}

export function isOverlap(startA, endA, startB, endB) {
  return startA < endB && startB < endA;
}

app.get("/", (req, res) => {
  res.status(200).send("Hello backend!");
});

app.get("/api/courses", async (req, res) => {
  try {
    const data = await pool.query(
      `SELECT id, code, name, credits
       FROM courses
       ORDER BY id`,
    );
    return res.status(200).json(data.rows);
  } catch (err) {
    console.error(err);

    return res.status(500).json({
      error: "Unable to retrieve courses",
    });
  }
});

app.get("/api/courses/:id", async (req, res) => {
  try {
    const id = isValidNum(req.params.id);

    if (id === null) {
      return res.status(400).json({ message: "invalid id" });
    }
    const data = await pool.query(
      `SELECT id, code, name, credits
       FROM courses
       WHERE id = $1
       ORDER BY id`,
      [id],
    );

    if (data.rows.length === 0) {
      return res.status(404).json({ message: "course not found" });
    }

    return res.status(200).json(data.rows[0]);
  } catch (err) {
    console.error(err);

    return res.status(500).json({
      error: "Unable to retrieve courses",
    });
  }
});

app.post("/api/courses", async (req, res) => {
  try {
    const { code, name, credits } = req.body ?? {};

    if (!isValidCourse(code, name, credits)) {
      return res.status(400).json({ message: "invalid input" });
    }

    const exist_code = await pool.query(
      `SELECT code
       FROM courses
       WHERE code = $1`,
      [code.trim()],
    );

    if (exist_code.rows.length !== 0) {
      return res.status(409).json({ message: "code already exists" });
    }

    const result = await pool.query(
      `INSERT INTO courses (code, name, credits)
       VALUES ($1, $2, $3)
       RETURNING id, code, name, credits`,
      [code.trim(), name.trim(), credits],
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);

    return res.status(500).json({
      error: "Unable to create courses",
    });
  }
});

app.put("/api/courses/:id", async (req, res) => {
  try {
    const { code, name, credits } = req.body ?? {};
    const id = isValidNum(req.params.id);

    if (!isValidCourse(code, name, credits)) {
      return res.status(400).json({ message: "invalid input" });
    }
    if (id === null) {
      return res.status(400).json({ message: "invalid id" });
    }

    const exist_data = await pool.query(
      `SELECT id, code, name, credits
       FROM courses
       WHERE id = $1
       ORDER BY id`,
      [id],
    );

    if (exist_data.rows.length === 0) {
      return res.status(404).json({ message: "course not found" });
    }

    const exist_code = await pool.query(
      `SELECT code
       FROM courses
       WHERE code = $1 and id <> $2`,
      [code.trim(), id],
    );

    if (exist_code.rows.length !== 0) {
      return res.status(409).json({ message: "code already exists" });
    }

    const result = await pool.query(
      `UPDATE courses
       SET code = $1, name = $2, credits = $3
       WHERE id = $4
       RETURNING id, code, name, credits`,
      [code.trim(), name.trim(), credits, id],
    );

    res.status(200).json(result.rows[0]);
  } catch (err) {
    console.error(err);

    return res.status(500).json({
      error: "Unable to update courses",
    });
  }
});

app.delete("/api/courses/:id", async (req, res) => {
  try {
    const id = isValidNum(req.params.id);
    if (id === null) {
      return res.status(400).json({ message: "invalid id" });
    }
    const data = await pool.query(
      `SELECT id, code, name, credits
       FROM courses
       WHERE id = $1
       ORDER BY id`,
      [id],
    );

    if (data.rows.length === 0) {
      return res.status(404).json({ message: "course not found" });
    }

    await pool.query(
      `DELETE FROM courses
       WHERE id = $1
       RETURNING id`,
      [id],
    );

    return res.status(204).send();
  } catch (err) {
    console.error(err);

    return res.status(500).json({
      error: "Unable to delete courses",
    });
  }
});

export default app;
