/**
 * TechShop — Лабораторна робота №13
 * Fetch API: отримання реальних товарів з FakeStoreAPI.
 * Заміна локального масиву-заглушки на справжній HTTP GET-запит
 * та обробку JSON-відповіді.
 */

// ====== 1. Глобальний стан магазину ======
// Старий локальний масив `const products = [...]` БІЛЬШЕ НЕ ВИКОРИСТОВУЄТЬСЯ.
// Натомість товари приходять із сервера. Зберігаємо їх у глобальній змінній,
// щоб до них міг звертатися обробник кліку «Купити».
let globalStoreProducts = [];

// ====== 2. Завантаження товарів із сервера (Fetch API) ======
// Справжній мережевий GET-запит замість симуляції через setTimeout з ПР №11
async function fetchProducts() {
  try {
    // 1. Надсилаємо мережевий GET-запит
    const response = await fetch(
      "https://fakestoreapi.com/products?limit=8",
    );

    // 2. Перевіряємо чи статус відповіді ОК (200-299)
    if (!response.ok) {
      throw new Error(`HTTP помилка: ${response.status}`);
    }

    // 3. Розпаковуємо тіло відповіді з JSON у звичайний масив JavaScript
    const realProducts = await response.json();

    // Розкоментуйте, щоб побачити масив у консолі:
    // console.log("Дані з сервера:", realProducts);

    // Повертаємо масив, щоб ним міг скористатися initShop()
    return realProducts;
  } catch (error) {
    console.error("Помилка завантаження товарів:", error.message);
    // Прокидаємо помилку далі, щоб спінер зник і користувач побачив "Помилка мережі"
    throw error;
  }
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
    // 2. ЧЕКАЄМО відповіді від сервера
    const data = await fetchProducts();

    // Зберігаємо завантажені товари у глобальну змінну для кліків «Купити»
    globalStoreProducts = data;

    // 3. Сервер відповів (успіх)! Ховаємо спінер
    loader.classList.add("hidden");

    // 4. Малюємо карточки товарів (як у ПР №9), але з реальними даними:
    //    ціна з FakeStoreAPI приходить у доларах
    const htmlString = data
      .map((product) => {
        return `
            <article class="product-card">
                <img src="${product.image}" alt="${product.title}">
                <h3>${product.title}</h3>
                <p class="price">$${product.price}</p>
                <button class="btn btn-buy" data-id="${product.id}">Купити</button>
            </article>
        `;
      })
      .join("");

    container.innerHTML = htmlString;
  } catch (error) {
    // Якщо сталася помилка мережі або сервер впав
    loader.classList.add("hidden");
    container.innerHTML = `<p class="error">Помилка мережі: ${error.message}</p>`;
  }
}

// ====== 5. Обробка кліків на товарах — Делегування подій (з ПР №10) ======
const container = document.querySelector(".products-grid");

container.addEventListener("click", (event) => {
  // Якщо клік був на елементі з класом 'btn-buy'
  if (event.target.classList.contains("btn-buy")) {
    // 1. Отримуємо ID товару з data-атрибута кнопки (рядок конвертуємо в число)
    const productId = Number(event.target.dataset.id);

    // 2. Шукаємо весь об'єкт товару у завантажених даних
    const selectedProduct = globalStoreProducts.find((p) => p.id === productId);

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

// Форматування ціни: уникаємо "хвостів" плаваючої коми (0.1 + 0.2 !== 0.3)
function formatPrice(value) {
  return `$${value.toFixed(2)}`;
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
                <span class="cart-item-price">${formatPrice(item.price * item.quantity)}</span>
            </div>
        `,
      )
      .join("");
  }

  // Оновлюємо цифру загальної суми
  if (cartTotalSum) {
    cartTotalSum.textContent = formatPrice(calculateTotal());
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
  console.log("Загальна сума:", calculateTotal(), "$");
}

// ====== 11. Запускаємо наш "двигун" ======
initShop();
updateUI(); // Відновлюємо лічильник кошика з localStorage