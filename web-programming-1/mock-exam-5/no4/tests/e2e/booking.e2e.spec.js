import { test, expect } from "@playwright/test";
import { pool } from "../../db";

test.beforeEach(async () => {
  await pool.query("DELETE FROM bookings");
});

test.afterAll(async () => {
  await pool.end();
});

test("successful booking", async ({ page }) => {
  await page.goto("http://localhost:3000/booking");

  await page.getByLabel("Room").selectOption("1");
  await page.getByLabel("Booking date").fill("2027-01-20");
  await page.getByLabel("Start time").fill("09:00");
  await page.getByLabel("End time").fill("10:00");

  await page
    .getByRole("button", {
      name: "Book room",
    })
    .click();

  await expect(
    page.getByText("Booking confirmed", { exact: true }),
  ).toBeVisible();
});

test("invalid start and end time while booking", async ({ page }) => {
  await page.goto("http://localhost:3000/booking");

  await page.getByLabel("Room").selectOption("1");
  await page.getByLabel("Booking date").fill("2027-01-20");
  await page.getByLabel("Start time").fill("10:00");
  await page.getByLabel("End time").fill("09:00");

  await page
    .getByRole("button", {
      name: "Book room",
    })
    .click();

  await expect(
    page.getByText("Invalid booking time", { exact: true }),
  ).toBeVisible();
});

test("conflict booking", async ({ page }) => {
  await pool.query(
    "INSERT INTO bookings (roomId, date, startTime, endTime) VALUES ($1, $2, $3, $4)",
    [1, "2027-01-20", "09:00", "10:00"],
  );

  await page.goto("http://localhost:3000/booking");

  await page.getByLabel("Room").selectOption("1");
  await page.getByLabel("Booking date").fill("2027-01-20");
  await page.getByLabel("Start time").fill("09:30");
  await page.getByLabel("End time").fill("10:30");

  await page
    .getByRole("button", {
      name: "Book room",
    })
    .click();

  await expect(
    page.getByText("Room is unavailable", { exact: true }),
  ).toBeVisible();
});
