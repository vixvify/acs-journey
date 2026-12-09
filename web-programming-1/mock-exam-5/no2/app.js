import { pool } from "./db.js";
import express from "express";

const app = express();
app.use(express.json());
app.use(express.static("public"));

const isValidNum = (num) => {
  const id = Number(num);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

const isValidCourse = (name, credits) => {
  if (
    typeof name !== "string" ||
    !name ||
    name.trim() === "" ||
    name.trim().length > 150
  ) {
    return false;
  }
  if (
    typeof credits !== "number" ||
    !isValidNum(credits) ||
    !credits ||
    credits > 6
  ) {
    return false;
  }

  return true;
};

app.get("/", (req, res) => {
  res.status(200).send("Hello backend!");
});

app.get("/courses", async (req, res) => {
  try {
    const data = await pool.query(
      `SELECT id, name, credits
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

app.get("/courses/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidNum(id)) return res.status(400).json({ message: "invalid id" });

    const data = await pool.query(
      `SELECT id, name, credits
       FROM courses
       WHERE id = $1
       ORDER BY id`,
      [id],
    );

    if (data.rows.length === 0)
      return res.status(404).json({ message: "course not found" });

    return res.status(200).json(data.rows);
  } catch (err) {
    console.error(err);

    return res.status(500).json({
      error: "Unable to retrieve courses",
    });
  }
});

app.post("/courses", async (req, res) => {
  try {
    const { name, credits } = req.body;
    if (!isValidCourse(name, credits))
      return res.status(400).json({ message: "invalid input" });

    const result = await pool.query(
      `INSERT INTO courses (name, credits)
       VALUES ($1, $2)
       RETURNING id, name, credits`,
      [name.trim(), credits],
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);

    return res.status(500).json({
      error: "Unable to create courses",
    });
  }
});

app.put("/courses/:id", async (req, res) => {
  try {
    const { name, credits } = req.body;
    const { id } = req.params;

    if (!isValidCourse(name, credits))
      return res.status(400).json({ message: "invalid input" });

    if (!isValidNum(id)) return res.status(400).json({ message: "invalid id" });

    const result = await pool.query(
      `UPDATE courses
       SET name = $1, credits = $2
       WHERE id = $3
       RETURNING id, name, credits`,
      [name.trim(), credits, id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "Course not found",
      });
    }

    res.status(200).json(result.rows[0]);
  } catch (err) {
    console.error(err);

    return res.status(500).json({
      error: "Unable to update courses",
    });
  }
});

app.delete("/courses/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidNum(id)) return res.status(400).json({ message: "invalid id" });

    const result = await pool.query(
      `DELETE FROM courses
       WHERE id = $1
       RETURNING id`,
      [id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "Course not found",
      });
    }

    res.status(204).send();
  } catch (err) {
    console.error(err);

    return res.status(500).json({
      error: "Unable to delete courses",
    });
  }
});

const port = Number(process.env.PORT || 3000);

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
