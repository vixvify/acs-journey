const express = require("express");
const app = express();
app.use(express.json());

let products = [
  { id: 1, name: "Keyboard", price: 1200, stock: 10 },
  { id: 2, name: "Mouse", price: 500, stock: 20 },
  { id: 3, name: "Monitor", price: 4500, stock: 0 },
];

let nextId = 4;

const isValidNum = (num) => {
  const valid = Number(num);
  return Number.isSafeInteger(valid) && valid > 0 ? valid : null;
};

const isValidProduct = (name, price, stock) => {
  if (typeof name !== "string" || !name || name.trim() === "") {
    return false;
  }
  if (typeof price !== "number" || !isValidNum(price) || !price) {
    return false;
  }
  if (
    typeof stock !== "number" ||
    !Number.isInteger(stock) ||
    !isValidNum(stock) ||
    !stock
  ) {
    return false;
  }

  return true;
};

app.get("/", (req, res) => {
  res.status(200).send("Hello backend!");
});

app.get("/api/products", (req, res) => {
  const minPrice = req.query.minPrice;
  const maxPrice = req.query.maxPrice;
  const inStock = req.query.inStock;

  let result = products;

  if (minPrice && !isValidNum(minPrice)) {
    return res.status(400).json({ message: "invalid query" });
  }

  if (maxPrice && !isValidNum(maxPrice)) {
    return res.status(400).json({ message: "invalid query" });
  }

  if (minPrice && maxPrice && Number(maxPrice) < Number(minPrice)) {
    return res.status(400).json({ message: "invalid query" });
  }

  if (minPrice) {
    result = products.filter((p) => p.price >= minPrice);
  }
  if (maxPrice) {
    result = products.filter((p) => p.price <= maxPrice);
  }
  if (inStock) {
    result = products.filter((p) => p.stock > 0);
  }

  return res.status(200).json(result);
});

app.get("/api/products/:id", (req, res) => {
  const { id } = req.params;

  if (!isValidNum(id)) {
    return res.status(400).json({ message: "invalid id" });
  }

  const result = products.find((p) => p.id === Number(id));

  if (!result) {
    return res.status(404).json({ message: "product not found" });
  }

  return res.status(200).json(result);
});

app.post("/api/products", (req, res) => {
  const { name, price, stock } = req.body;

  if (!isValidProduct(name, price, stock)) {
    return res.status(400).json({ message: "invalid body" });
  }

  const result = { id: nextId++, name, price, stock };
  products.push(result);
  return res.status(201).json(result);
});

app.listen(3000, () => {
  console.log("http://localhost:3000");
});
