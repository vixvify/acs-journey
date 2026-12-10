import { app } from "../../app";
import { it, expect, beforeEach, afterAll, describe } from "vitest";
import request from "supertest";
import { pool } from "../../db";

beforeEach(async () => {
  await pool.query("DELETE FROM courses");
});
afterAll(async () => {
  await pool.end();
});

it("retreive all courses data", async () => {
  const result = await pool.query(
    "INSERT INTO courses (code, name, credits) VALUES ($1, $2, $3) RETURNING id",
    ["CSS112", "Computer-programming", 3],
  );
  const res = await request(app).get("/api/courses");

  expect(res.status).toBe(200);
  expect(res.body).toHaveLength(1);
  expect(res.body[0]).toMatchObject({
    id: result.rows[0].id,
    code: "CSS112",
    name: "Computer-programming",
    credits: 3,
  });
});

it("create course data", async () => {
  const res = await request(app).post("/api/courses").send({
    code: "CSS112",
    name: "Computer-programming",
    credits: 3,
  });
  expect(res.status).toBe(201);

  const result = await pool.query("SELECT * FROM courses WHERE id = $1", [
    res.body.id,
  ]);

  expect(result.rows).toHaveLength(1);
  expect(result.rows[0]).toMatchObject({
    id: res.body.id,
    code: "CSS112",
    name: "Computer-programming",
    credits: 3,
  });
});

it("reject when credits = 0", async () => {
  const res = await request(app).post("/api/courses").send({
    code: "CSS112",
    name: "Computer-programming",
    credits: 0,
  });
  expect(res.status).toBe(400);
  expect(res.body.message).toBe("invalid input");
});

it("reject when duplicate code", async () => {
  await pool.query(
    "INSERT INTO courses (code, name, credits) VALUES ($1, $2, $3)",
    ["CSS112", "Computer-programming", 3],
  );

  const res = await request(app).post("/api/courses").send({
    code: "CSS112",
    name: "Database",
    credits: 2,
  });
  expect(res.status).toBe(409);
  expect(res.body.message).toBe("code already exists");
});

it("reject when course not found", async () => {
  const res = await request(app).get("/api/courses/1");

  expect(res.status).toBe(404);
  expect(res.body.message).toBe("course not found");
});
