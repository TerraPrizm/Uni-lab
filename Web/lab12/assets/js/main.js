/**
 * TechShop — Лабораторна робота №12
 * Модальне вікно кошика (DOM): overlay, позиціонування по центру,
 * відкриття/закриття через classList, рендеринг товарів у вікні.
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

// ====== 2. Симуляція сервера (Promise) ======
// Повертає Promise і штучно затримує віддачу масиву на 1,5 секунди
function fetchProducts() {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      // Штучно симулюємо успішну відповідь від сервера
      resolve(products);

      // Можна також симулювати помилку, розкоментувавши рядок нижче:
      // reject(new Error("Не вдалося підключитися до бази даних"));
    }, 1500); // 1.5 секунди затримки
  });
}

// ====== 3. Кошик (з ПР №10) ======
let cart = [];

// Відновлюємо кошик з локальної пам'яті браузера (якщо він зберігався)
const savedCart = localStorage.getItem("techshop-cart");
if (savedCart) {
  cart = JSON.parse(savedCart);
}

// ====== 4. Асинхронний рендеринг товарів (з ПР №11) ======
async function initShop() {
  const loader = document.getElementById("loader");
  const container = document.querySelector(".products-grid");

  // 1. Показуємо спінер (він і так видимий по замовчуванню, але переконаємось)
  loader.classList.remove("hidden");
  container.innerHTML = ""; // Очищаємо сітку

  try {
    // 2. ЧЕКАЄМО 1.5 секунди на "відповідь сервера"
    const data = await fetchProducts();

    // 3. Сервер відповів (успіх)! Ховаємо спінер
    loader.classList.add("hidden");

    // 4. Малюємо карточки товарів (як у ПР №9)
    const htmlString = data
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
  } catch (error) {
    // Якщо сталася помилка сервера (reject)
    loader.classList.add("hidden");
    container.innerHTML = `<p class="error">Помилка: ${error.message}</p>`;
  }
}

// ====== 5. Обробка кліків на товарах — Делегування подій (з ПР №10) ======
const container = document.querySelector(".products-grid");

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

// ====== 6. Функція додавання до кошика ======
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

// Зміна кількості товару в кошику (кнопки «+»/«−» у модалці)
function changeQuantity(productId, delta) {
  const item = cart.find((el) => el.id === productId);
  if (!item) return;

  item.quantity += delta;

  // Якщо кількість стала меншою за 1 — видаляємо товар із кошика
  if (item.quantity <= 0) {
    cart = cart.filter((el) => el.id !== productId);
  }

  updateUI();
}

// ====== 7. Бізнес-логіка — підрахунок суми (з ПР №10) ======
function calculateTotal() {
  return cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  );
}

// ====== 8. Рендеринг товарів у модальному вікні ======
function renderCartItems() {
  const cartItemsContainer = document.getElementById("cartItemsContainer");
  const cartTotalSum = document.getElementById("cartTotalSum");

  if (!cartItemsContainer) return;

  if (cart.length === 0) {
    cartItemsContainer.innerHTML = "<p>Кошик порожній.</p>";
  } else {
    // Картинка, назва, кнопки «−»/«+», кількість та ціна для КОЖНОГО товару
    cartItemsContainer.innerHTML = cart
      .map(
        (item) => `
            <div class="cart-item">
                <img src="${item.image}" alt="${item.title}">
                <span class="cart-item-title">${item.title}</span>
                <button class="qty-btn" data-id="${item.id}" data-delta="-1">−</button>
                <span class="cart-item-qty">${item.quantity}</span>
                <button class="qty-btn" data-id="${item.id}" data-delta="1">+</button>
                <span class="cart-item-price">${item.price * item.quantity} грн</span>
            </div>
        `,
      )
      .join("");
  }

  // Оновлюємо цифру загальної суми
  if (cartTotalSum) {
    cartTotalSum.textContent = calculateTotal();
  }
}

// ====== 9. Логіка модального вікна ======
const cartButton = document.querySelector(".btn-cart"); // Кнопка в Header
const cartOverlay = document.getElementById("cartOverlay");
const closeBtn = document.getElementById("closeCartBtn");

// Функція відкриття
function openCartModal() {
  cartOverlay.classList.remove("hidden");
  renderCartItems(); // Оновлюємо список перед тим як показати
}

// Функція закриття
function closeCartModal() {
  cartOverlay.classList.add("hidden");
}

// Вішаємо слухачі
cartButton.addEventListener("click", openCartModal);
closeBtn.addEventListener("click", closeCartModal);

// Закриття кліком по темному фону (оверлею) повз вікно
cartOverlay.addEventListener("click", (event) => {
  if (event.target === cartOverlay) {
    closeCartModal();
  }
});

// Кліки по кнопках «+»/«−» всередині модалки (делегування подій)
const cartItemsContainer = document.getElementById("cartItemsContainer");
cartItemsContainer.addEventListener("click", (event) => {
  const btn = event.target.closest(".qty-btn");
  if (btn) {
    const productId = Number(btn.dataset.id);
    const delta = Number(btn.dataset.delta);
    changeQuantity(productId, delta);
  }
});

// ====== 10. Оновлення інтерфейсу (UI) ======
function updateUI() {
  // Лічильник у Header
  const cartCounter = document.querySelector(".cart-counter");
  // .reduce() для загальної кількості товарів (враховуючи кількість > 1 одного типу)
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  if (cartCounter) {
    cartCounter.textContent = totalItems;
  }

  // Оновлюємо вміст модалки, якщо вона відкрита
  renderCartItems();

  // Зберігаємо стан кошика в локальній пам'яті браузера
  localStorage.setItem("techshop-cart", JSON.stringify(cart));

  console.log("Поточний кошик:", cart);
  console.log("Загальна сума:", calculateTotal(), "грн");
}

// ====== 11. Запускаємо наш "двигун" ======
initShop();
updateUI(); // Відновлюємо лічильник кошика з localStorage