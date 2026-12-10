import { test, expect } from "@playwright/test";
import { pool } from "../../db";

test.beforeEach(async () => {
  await pool.query("DELETE FROM courses");
});

test.afterAll(async () => {
  await pool.end();
});

test("Successfully create a course", async ({ page }) => {
  await page.goto("http://localhost:3000");

  await page.getByLabel("Course code").fill("TEST101");
  await page.getByLabel("Course name").fill("Introduction to Testing");
  await page.getByLabel("Credits").selectOption("3");

  await page
    .getByRole("button", {
      name: "Add course",
    })
    .click();

  await expect(
    page.getByText("Course created successfully", { exact: true }),
  ).toBeVisible();

  await expect(page.getByRole("list")).toBeVisible();
  await expect(
    page.getByRole("listitem").filter({
      hasText: "Introduction to Testing",
    }),
  ).toBeVisible();
});

test("Reject duplicate course code", async ({ page }) => {
  await pool.query(
    "INSERT INTO courses (code, name, credits) VALUES ($1, $2, $3)",
    ["CSS233", "Database", 3],
  );
  await page.goto("http://localhost:3000");

  await page.getByLabel("Course code").fill("CSS233");
  await page.getByLabel("Course name").fill("Duplicate Course");
  await page.getByLabel("Credits").selectOption("3");

  await page
    .getByRole("button", {
      name: "Add course",
    })
    .click();

  await expect(
    page.getByText("Unable to create course", { exact: true }),
  ).toBeVisible();

  await expect(page.getByRole("list")).toBeVisible();
  await expect(
    page.getByRole("listitem").filter({
      hasText: "Duplicate Course",
    }),
  ).not.toBeVisible();
});
