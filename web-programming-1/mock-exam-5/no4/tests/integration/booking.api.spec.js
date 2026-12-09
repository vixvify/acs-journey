import { app } from "../../app";
import { it, expect, beforeEach, afterAll, describe } from "vitest";
import request from "supertest";
import { pool } from "../../db";

beforeEach(async () => {
  await pool.query("DELETE FROM bookings");
});
afterAll(async () => {
  await pool.end();
});

it("retreive all booking data", async () => {
  await pool.query(
    "INSERT INTO bookings (roomId, date, startTime, endTime) VALUES ($1, $2, $3, $4)",
    [1, "2027-01-20", "09:00", "10:00"],
  );
  const res = await request(app).get("/api/bookings");

  expect(res.status).toBe(200);
  expect(res.body).toHaveLength(1);
  expect(res.body[0].id).toBe(1);
  expect(res.body[0].roomId).toBe(1);
  expect(res.body[0].date).toBe("2027-01-20");
  expect(res.body[0].startTime).toBe("09:00");
  expect(res.body[0].endTime).toBe("10:00");
});

it("create booking data", async () => {
  const res = await request(app).post("/api/bookings").send({
    roomId: 1,
    date: "2027-01-20",
    startTime: "09:00",
    endTime: "10:00",
  });
  expect(res.status).toBe(201);

  const result = await pool.query("SELECT * FROM bookings WHERE id = $1", [
    res.body.id,
  ]);

  expect(result.rows).toHaveLength(1);
  expect(result.rows[0].id).toBe(res.body.id);
  expect(result.rows[0].roomId).toBe(1);
  expect(result.rows[0].date).toBe("2027-01-20");
  expect(result.rows[0].startTime).toBe("09:00");
  expect(result.rows[0].endTime).toBe("10:00");
});

it("reject when end time greater than start time", async () => {
  const res = await request(app).post("/api/bookings").send({
    roomId: 1,
    date: "2027-01-20",
    startTime: "10:00",
    endTime: "09:00",
  });
  expect(res.status).toBe(400);
  expect(res.body.error).toBe("START TIME MUST GREATER THAN END TIME");
});

it("reject when not send roomId", async () => {
  const res = await request(app).post("/api/bookings").send({
    date: "2027-01-20",
    startTime: "09:00",
    endTime: "10:00",
  });
  expect(res.status).toBe(400);
  expect(res.body.error).toBe("ROOM ID IS REQUIRED");
});

it("reject when booking same room in overlaps time", async () => {
  await pool.query(
    "INSERT INTO bookings (roomId, date, startTime, endTime) VALUES ($1, $2, $3, $4)",
    [1, "2027-01-20", "09:00", "10:00"],
  );

  const res = await request(app).post("/api/bookings").send({
    roomId: 1,
    date: "2027-01-20",
    startTime: "09:30",
    endTime: "10:30",
  });
  expect(res.status).toBe(409);
  expect(res.body.error).toBe("THIS ROOM IS UNAVAILABLE");
});

it("accpet when booking same room in not overlaps time", async () => {
  await pool.query(
    "INSERT INTO bookings (roomId, date, startTime, endTime) VALUES ($1, $2, $3, $4)",
    [1, "2027-01-20", "09:00", "10:00"],
  );

  const res = await request(app).post("/api/bookings").send({
    roomId: 1,
    date: "2027-01-20",
    startTime: "10:00",
    endTime: "11:00",
  });

  expect(res.status).toBe(201);

  const result = await pool.query("SELECT * FROM bookings WHERE id = $1", [
    res.body.id,
  ]);

  expect(result.rows).toHaveLength(1);
  expect(result.rows[0].id).toBe(res.body.id);
  expect(result.rows[0].roomId).toBe(1);
  expect(result.rows[0].date).toBe("2027-01-20");
  expect(result.rows[0].startTime).toBe("10:00");
  expect(result.rows[0].endTime).toBe("11:00");
});

it("accpet when booking other room in overlaps time", async () => {
  await pool.query(
    "INSERT INTO bookings (roomId, date, startTime, endTime) VALUES ($1, $2, $3, $4)",
    [1, "2027-01-20", "09:00", "10:00"],
  );

  const res = await request(app).post("/api/bookings").send({
    roomId: 2,
    date: "2027-01-20",
    startTime: "09:30",
    endTime: "10:30",
  });

  expect(res.status).toBe(201);

  const result = await pool.query("SELECT * FROM bookings WHERE id = $1", [
    res.body.id,
  ]);

  expect(result.rows).toHaveLength(1);
  expect(result.rows[0].id).toBe(res.body.id);
  expect(result.rows[0].roomId).toBe(2);
  expect(result.rows[0].date).toBe("2027-01-20");
  expect(result.rows[0].startTime).toBe("09:30");
  expect(result.rows[0].endTime).toBe("10:30");
});
