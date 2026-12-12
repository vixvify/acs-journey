let equipment = [
  { id: 1, name: "Keyboard", quantity: 10 },
  { id: 2, name: "Mouse", quantity: 0 },
  { id: 3, name: "Monitor", quantity: 5 },
  { id: 4, name: "Headphone", quantity: 0 },
];

let nextId = 5;

const isValidNum = (num) => {
  const valid = Number(num);
  return Number.isSafeInteger(valid) && valid > 0 ? valid : null;
};
