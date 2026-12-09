const express = require("express");
const app = express();
app.use(express.json());

const products = [
  { id: 1, name: "Keyboard", price: 1500 },
  { id: 2, name: "Mouse", price: 500 },
  { id: 3, name: "Monitor", price: 4500 },
];

let nextId = 4;

const isValidNum = (num) => {
  const id = Number(num);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

const isValidProduct = (name, price) => {
  if (typeof name !== "string" || !name || name.trim() === "") {
    return false;
  }
  if (typeof price !== "number" || !isValidNum(price) || !price) {
    return false;
  }

  return true;
};

app.get("/", (req, res) => {
  res.status(200).send("Hello backend!");
});

app.get("/products", (req, res) => {
  const maxPrice = req.query.maxPrice;
  if (!maxPrice) return res.status(200).json(products);

  if (!isValidNum(maxPrice))
    return res.status(400).json({ error: "invalid input" });
  const result = products.filter((p) => p.price <= maxPrice);
  if (!result) return res.status(404).json({ message: "product not found" });

  return res.status(200).json(result);
});

app.get("/products/:id", (req, res) => {
  const id = req.params.id;

  if (!isValidNum(id)) return res.status(400).json({ error: "invalid input" });
  const result = products.find((p) => p.id == id);
  if (!result) return res.status(404).json({ message: "product not found" });

  return res.status(200).json(result);
});

app.post("/products", (req, res) => {
  const { name, price } = req.body;
  if (!isValidProduct(name, price))
    return res.status(400).json({ error: "invalid input" });

  const body = { id: nextId++, name: name.trim(), price };
  products.push(body);
  return res.status(201).json(body);
});

app.listen(3000, () => {
  console.log("http://localhost:3000");
});
