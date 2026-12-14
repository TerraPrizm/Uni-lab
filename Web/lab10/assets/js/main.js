/**
 * TechShop — Лабораторна робота №10
 * "Двигун" магазину: кошик покупця.
 * Прослуховування кліків (делегування подій), додавання товарів,
 * підрахунок суми через .reduce() та збереження стану в localStorage.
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

// ====== 2. Рендеринг товарів (з ПР №9) ======
const container = document.querySelector(".products-grid");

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
  .join("");

container.innerHTML = htmlString;

// ====== 3. Кошик ======
// Використовуємо let, бо товари в ньому будуть змінюватись
let cart = [];

// Відновлюємо кошик з локальної пам'яті браузера (якщо він зберігався)
const savedCart = localStorage.getItem("techshop-cart");
if (savedCart) {
  cart = JSON.parse(savedCart);
}

// ====== 4. Обробка кліків — Делегування подій (Event Delegation) ======
// Один обробник на весь контейнер замість окремого на кожну кнопку
container.addEventListener("click", (event) => {
  // Якщо клік був на елементі з класом 'btn-buy'
  if (event.target.classList.contains("btn-buy")) {
    // 1. Отримуємо ID товару з data-атрибута кнопки (рядок конвертуємо в число)
    const productId = Number(event.target.dataset.id);

    // 2. Шукаємо весь об'єкт товару в оригінальному масиві `products`
    const selectedProduct = products.find((p) => p.id === productId);

    // 3. Додаємо в Кошик
    addToCart(selectedProduct);
  }
});

// ====== 5. Функція додавання до кошика ======
function addToCart(product) {
  // Перевіряємо (через метод find) чи існує вже такий товар
  const existingItem = cart.find((item) => item.id === product.id);

  if (existingItem) {
    // Якщо товар вже в кошику, просто збільшуємо кількість у властивості `quantity`
    existingItem.quantity += 1;
  } else {
    // Інакше додаємо новий об'єкт у масив, встановлюючи початкову кількість = 1 (Spread оператор)
    cart.push({ ...product, quantity: 1 });
  }

  updateUI(); // Викликаємо оновлення екрану
}

// ====== 6. Бізнес-логіка — підрахунок суми ======
function calculateTotal() {
  return cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  );
}

// ====== 7. Оновлення інтерфейсу (UI) ======
function updateUI() {
  // Лічильник у Header
  const cartCounter = document.querySelector(".cart-counter");
  // .reduce() для загальної кількості товарів (враховуючи кількість > 1 одного типу)
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  if (cartCounter) {
    cartCounter.textContent = totalItems;
  }

  // Візуальний список товарів у кошику
  const cartItemsBox = document.querySelector("#cart-items");
  const cartTotalBox = document.querySelector("#cart-total");

  if (cartItemsBox) {
    if (cart.length === 0) {
      cartItemsBox.innerHTML =
        '<p class="cart-empty">Кошик порожній. Натисніть «Купити» на товарах вище.</p>';
    } else {
      cartItemsBox.innerHTML = cart
        .map(
          (item) => `
                <div class="cart-item">
                    <img src="${item.image}" alt="${item.title}">
                    <span class="cart-item-title">${item.title}</span>
                    <span class="cart-item-qty">× ${item.quantity}</span>
                    <span class="cart-item-price">${item.price * item.quantity} грн</span>
                </div>
            `,
        )
        .join("");
    }
  }

  if (cartTotalBox) {
    cartTotalBox.textContent = `${calculateTotal()} грн`;
  }

  // Зберігаємо стан кошика в локальній пам'яті браузера
  localStorage.setItem("techshop-cart", JSON.stringify(cart));

  console.log("Поточний кошик:", cart);
  console.log("Загальна сума:", calculateTotal(), "грн");
}

// Викликаємо оновлення при завантаженні, щоб відновити лічильник з localStorage
updateUI();