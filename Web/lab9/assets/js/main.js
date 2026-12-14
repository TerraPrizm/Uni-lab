/**
 * TechShop — Лабораторна робота №9
 * "Дані" відокремлені від "Відображення":
 * нижче — лише дані (масив об'єктів), а HTML-картки генеруються скриптом.
 */

// ====== 1. База даних (масив об'єктів товарів) ======
const products = [
  {
    id: 1,
    title: "Ноутбук Apple MacBook Pro 16",
    price: 99999,
    category: "laptops",
    image: "https://via.placeholder.com/300x200",
  },
  {
    id: 2,
    title: "Смартфон Samsung Galaxy S24",
    price: 39999,
    category: "smartphones",
    image: "https://via.placeholder.com/300x200",
  },
  // Додаткові товари різних категорій та цін
  {
    id: 3,
    title: "Ноутбук ASUS ZenBook 14 OLED",
    price: 45999,
    category: "laptops",
    image: "https://via.placeholder.com/300x200",
  },
  {
    id: 4,
    title: "Смартфон Apple iPhone 15 Pro",
    price: 52999,
    category: "smartphones",
    image: "https://via.placeholder.com/300x200",
  },
  {
    id: 5,
    title: "Планшет iPad Air 11",
    price: 34999,
    category: "tablets",
    image: "https://via.placeholder.com/300x200",
  },
  {
    id: 6,
    title: "Навушники Sony WH-1000XM5",
    price: 17999,
    category: "audio",
    image: "https://via.placeholder.com/300x200",
  },
  {
    id: 7,
    title: "Механічна клавіатура Keychron K8",
    price: 5499,
    category: "accessories",
    image: "https://via.placeholder.com/300x200",
  },
  {
    id: 8,
    title: "Мишка Logitech MX Master 3S",
    price: 6499,
    category: "accessories",
    image: "https://via.placeholder.com/300x200",
  },
];

// ====== 2. Алгоритм рендерингу (генерація верстки через JS) ======
// Знаходимо контейнер за допомогою DOM API
const container = document.querySelector(".products-grid");

// Використовуємо .map() щоб перетворити масив об'єктів на масив HTML-рядків
const htmlString = products
  .map((product) => {
    return `
        <article class="product-card">
            <img src="${product.image}" alt="${product.title}">
            <h3>${product.title}</h3>
            <p class="price">${product.price} грн</p>
            <button class="btn btn-buy" data-id="${product.id}">Купити</button>
        </article>
    `;
  })
  .join(""); // Об'єднуємо масив рядків в ОДИН великий текст

// Вставляємо згенерований текст на сторінку
container.innerHTML = htmlString;