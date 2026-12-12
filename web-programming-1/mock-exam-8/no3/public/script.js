const form = document.getElementById("search-form");
const message = document.getElementById("message");
const menu_list = document.getElementById("menu-list");

const url = "http://localhost:3000/api/menus";

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const keyword = document.getElementById("keyword").value;
  const category = document.getElementById("category").value;
  const max_price = document.getElementById("max-price").value;
  const available = document.getElementById("available").checked;

  menu_list.innerHTML = "";

  const params = new URLSearchParams();
  if (keyword) {
    params.append("keyword", keyword);
  }
  if (category) {
    params.append("category", category);
  }
  if (max_price !== undefined && max_price !== null && max_price !== "") {
    params.append("max_price", max_price);
  }
  if (available) {
    params.append("available", "true");
  }

  const url_query = `${url}?${params.toString()}`;

  const data = await fetch(url_query);
  const result = await data.json();

  message.innerText = `Found ${result.length} menus`;
  result.forEach((e) => {
    const el = document.createElement("li");
    el.innerText = `${e.name} - ${e.price} THB (${e.is_available})`;
    menu_list.append(el);
  });
});

const loadData = async () => {
  const data = await fetch(url);
  const result = await data.json();

  message.innerText = `Found ${result.length} menus`;
  result.forEach((e) => {
    const el = document.createElement("li");
    el.innerText = `${e.name} - ${e.price} THB (${e.is_available})`;
    menu_list.append(el);
  });
};

loadData();
