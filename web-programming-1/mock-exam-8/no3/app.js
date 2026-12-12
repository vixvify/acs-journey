import { pool } from "./db.js";
import express from "express";

const app = express();
app.use(express.json());
app.use(express.static("public"));

const isValidNum = (num) => {
  const id = Number(num);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

app.get("/api/menus", async (req, res) => {
  const { keyword, category, max_price, available } = req.query;
  const default_query = !keyword && !category && !max_price && !available;

  if (default_query) {
    const result = await pool.query(
      `SELECT *
       FROM menus
       ORDER BY price, id`,
    );
    const data = result.rows.map((m) => {
      return { ...m, is_available: m.is_active && m.stock > 0 };
    });
    return res.status(200).json(data);
  }

  if (
    category &&
    category !== "food" &&
    category !== "drink" &&
    category !== "dessert"
  ) {
    return res.status(400).json({ message: "invalid input" });
  }

  if (max_price && !isValidNum(max_price)) {
    return res.status(400).json({ message: "invalid input" });
  }

  if (
    available !== null &&
    available !== undefined &&
    typeof Boolean(available) !== "boolean"
  ) {
    return res.status(400).json({ message: "invalid input" });
  }

  const result = await pool.query(
    `SELECT *
     FROM menus
     WHERE (LOWER(name) like LOWER($1) or $1 is null) and
     (category = $2 or $2 is null) and
     (price <= $3 or $3 is null) 
     ORDER BY price, id`,
    [keyword?.trim() ? `%${keyword.trim()}%` : null, category, max_price],
  );
  const data = result.rows.map((m) => {
    return { ...m, is_available: m.is_active && m.stock > 0 };
  });

  if (available === "true") {
    const filtered = data.filter((d) => d.is_available === true);
    return res.status(200).json(filtered);
  }

  return res.status(200).json(data);
});

const port = Number(process.env.PORT || 3000);

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
