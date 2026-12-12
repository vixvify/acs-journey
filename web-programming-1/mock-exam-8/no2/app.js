import { pool } from "./db.js";
import express from "express";

const app = express();
app.use(express.json());

const isValidNum = (num) => {
  const valid = Number(num);
  return Number.isSafeInteger(valid) && valid > 0 ? valid : null;
};

const isValidStudentId = (student_id) => {
  if (
    typeof student_id !== "string" ||
    !student_id ||
    student_id.trim().length !== 10
  ) {
    throw new Error("invalid input");
  }
  return student_id;
};

const isValidEquipment = (equipment_id, student_id, quantity) => {
  if (
    typeof equipment_id !== "number" ||
    !Number.isInteger(equipment_id) ||
    !isValidNum(equipment_id) ||
    !equipment_id
  ) {
    throw new Error("invalid input");
  }
  if (
    typeof student_id !== "string" ||
    !student_id ||
    student_id.trim().length !== 10
  ) {
    throw new Error("invalid input");
  }
  if (
    typeof quantity !== "number" ||
    !Number.isInteger(quantity) ||
    !isValidNum(quantity) ||
    !quantity ||
    quantity > 3
  ) {
    throw new Error("invalid input");
  }

  return { equipment_id, student_id, quantity };
};

app.get("/", (req, res) => {
  res.status(200).send("Hello backend!");
});

app.get("/api/equipments", async (req, res) => {
  try {
    const equip_data = await pool.query(
      `SELECT id, name, total_quantity
       FROM equipments
       WHERE is_active = true
       ORDER BY id`,
    );
    const borrow_data = await pool.query(
      `SELECT id, quantity,  equipment_id, returned_at
       FROM borrowings
       ORDER BY id`,
    );

    const result = equip_data.rows.map((e) => {
      const current_borrow = borrow_data.rows
        .filter((b) => b.equipment_id === e.id && b.returned_at === null)
        .map((b) => b.quantity)
        .reduce((prev, curr) => prev + curr, 0);
      return {
        ...e,
        borrowed_quantity: current_borrow,
        available_quantity: e.total_quantity - current_borrow,
      };
    });

    return res.status(200).json(result);
  } catch (err) {
    console.error(err);

    return res.status(500).json({
      error: "Unable to retrieve equipment",
    });
  }
});

app.get("/api/borrowings", async (req, res) => {
  try {
    const { student_id, status } = req.query;

    if (!student_id || !isValidStudentId(student_id)) {
      return res.status(400).json({ message: "invalid input" });
    }

    if (!status) {
      const result = await pool.query(
        `SELECT borrowings.id, equipment_id, name as equipment_name, 
        student_id, quantity, returned_at
        FROM borrowings
        LEFT JOIN equipments on equipments.id = borrowings.equipment_id
        ORDER BY id`,
      );

      return res.status(200).json(result.rows);
    }

    if (status !== "active" && status !== "returned") {
      return res.status(400).json({ message: "invalid input" });
    }

    if (status === "active") {
      const result = await pool.query(
        `SELECT borrowings.id, equipment_id, name as equipment_name, 
        student_id, quantity, returned_at
        FROM borrowings
        LEFT JOIN equipments on equipments.id = borrowings.equipment_id
        WHERE returned_at is null  
        ORDER BY id`,
      );

      return res.status(200).json(result.rows);
    }
    if (status === "returned") {
      const result = await pool.query(
        `SELECT borrowings.id, equipment_id, name as equipment_name, 
        student_id, quantity, returned_at
        FROM borrowings
        LEFT JOIN equipments on equipments.id = borrowings.equipment_id
        WHERE returned_at is not null  
        ORDER BY id`,
      );

      return res.status(200).json(result.rows);
    }
  } catch (err) {
    console.error(err);

    return res.status(500).json({
      error: "Unable to retrieve equipment",
    });
  }
});

app.post("/api/borrowings", async (req, res) => {
  try {
    const { equipment_id, student_id, quantity } = isValidEquipment(
      req.body.equipment_id,
      req.body.student_id,
      req.body.quantity,
    );

    const exist_equipment = await pool.query(
      `SELECT id, is_active, total_quantity
       FROM equipments
       WHERE id = $1`,
      [equipment_id],
    );

    const borrow_data = await pool.query(
      `SELECT id, quantity, equipment_id, returned_at
       FROM borrowings
       ORDER BY id`,
    );

    const equipment_quantity =
      exist_equipment.rows[0].total_quantity -
      borrow_data.rows
        .filter(
          (b) => b.equipment_id === equipment_id && b.returned_at === null,
        )
        .map((b) => b.quantity)
        .reduce((prev, curr) => prev + curr, 0);

    if (exist_equipment.rows.length === 0) {
      return res.status(404).json({ message: "equipment not found" });
    }
    if (!exist_equipment.rows[0].is_active) {
      return res.status(400).json({ message: "equipment not available" });
    }
    if (quantity > equipment_quantity) {
      return res.status(400).json({ message: "equipment not available" });
    }

    const student_exist_borrow = await pool.query(
      `SELECT id, student_id, equipment_id
       FROM borrowings
       WHERE equipment_id = $1 and student_id = $2`,
      [equipment_id, student_id],
    );

    if (student_exist_borrow.rows.length !== 0) {
      return res
        .status(400)
        .json({ message: "student should return this equipment" });
    }

    const total_student_borrow = await pool.query(
      `SELECT id, student_id, quantity
       FROM borrowings
       WHERE student_id = $1`,
      [student_id],
    );
    const total = total_student_borrow.rows
      .map((b) => b.quantity)
      .reduce((prev, curr) => prev + curr, 0);

    if (total >= 5) {
      return res
        .status(400)
        .json({ message: "student should return other equipment" });
    }

    const result = await pool.query(
      `INSERT INTO borrowings (equipment_id, student_id, quantity)
       VALUES ($1, $2, $3)
       RETURNING id, equipment_id, student_id, quantity, borrowed_at, returned_at`,
      [equipment_id, student_id, quantity],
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
      error: "Unable to borrow equipment",
    });
  }
});

app.patch("/api/borrowings/:id/return", async (req, res) => {
  try {
    const id = isValidNum(req.params.id);

    if (id === null) {
      return res.status(400).json({ message: "invalid id" });
    }

    const exist_item = await pool.query(
      `SELECT id, student_id, equipment_id, returned_at
       FROM borrowings
       WHERE id = $1`,
      [id],
    );

    if (exist_item.rows.length === 0) {
      return res.status(404).json({ message: "borrows not found" });
    }
    if (exist_item.rows[0].returned_at !== null) {
      return res.status(400).json({ message: "borrows already return" });
    }

    await pool.query(
      `UPDATE borrowings
       SET returned_at = $1
       WHERE id = $2`,
      [new Date(Date.now()), id],
    );
    res.status(200).json({ message: "Equipment returned successfully" });
  } catch (err) {
    console.error(err);

    if (err.message === "invalid input") {
      return res.status(400).json({
        message: "invalid input",
      });
    }

    return res.status(500).json({
      error: "Unable to return equipment",
    });
  }
});

app.listen(3000, () => {
  console.log("http://localhost:3000");
});
