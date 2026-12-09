import express from "express";

const app = express();
app.use(express.json());

export function isValidDuration(start, end) {
  // Implemented
}

export function isOverlapping(startA, endA, startB, endB) {
  // Implemented
}

export default app;
