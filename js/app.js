// =========================================================
// Nalu's Korean Food — app.js
// Catálogo + carrito + flujo de pedido por Instagram DM
// =========================================================

// CONFIGURACIÓN — edita estos valores según lo necesites
const CONFIG = {
  instagramUsername: "nalus.korean.food.gt",
  // Instagram no permite pre-llenar el texto de un DM vía URL (a diferencia de WhatsApp),
  // así que copiamos el pedido al portapapeles y abrimos el chat directo para que se pegue.
  instagramDirectUrl: "https://ig.me/m/nalus.korean.food.gt",
  currencySymbol: "Q",
};

// Small illustrations used on the category divider headers in the grouped catalog view
const CATEGORY_ILLUSTRATIONS = {
  FIDEO: "assets/deco/coreano-1.gif",
  DULCE: "assets/deco/coreano-2.gif",
};

// Ambient page-background colors for the scroll "mood" effect (see page-morph.js)
// Softened / pastel versions so the shift is noticeable but gentle, not jarring.
const CATEGORY_BG_COLORS = {
  FIDEO: "255,255,255",
  TTEOKBOKKI: "146,119,149",
  DULCE: "253,220,223",
  POSTRE: "242,229,207",
  SNACKS: "223,154,116",
  BEBIDA: "157,220,220",
};
const SPICY_BG_COLOR = "118,115,109";

// Fixed display order for grouped ("Todo") catalog view
const CATEGORY_ORDER = ["FIDEO", "TTEOKBOKKI", "DULCE", "POSTRE", "SNACKS", "BEBIDA"];

const CATEGORY_HANGUL = {
  FIDEO: "라면",
  DULCE: "사탕",
  POSTRE: "디저트",
  BEBIDA: "음료",
  SNACKS: "과자",
  TTEOKBOKKI: "떡볶이",
};

const CATEGORY_COLORS = {
  FIDEO: "#F6D9CE",
  DULCE: "#F0C9D8",
  POSTRE: "#EFE1B8",
  BEBIDA: "#D6E7EC",
  SNACKS: "#E3E0C9",
  TTEOKBOKKI: "#F3C6BE",
};

// ---------- State ----------
let cart = {}; // { productId: quantity }
let activeCategory = "ALL";
let searchTerm = "";

// ---------- DOM refs ----------
const productGrid = document.getElementById("productGrid");
const resultsCount = document.getElementById("resultsCount");
const emptyState = document.getElementById("emptyState");
const searchInput = document.getElementById("searchInput");
const filterPills = document.getElementById("filterPills");

const cartToggle = document.getElementById("cartToggle");
const cartOverlay = document.getElementById("cartOverlay");
const cartDrawer = document.getElementById("cartDrawer");
const cartClose = document.getElementById("cartClose");
const cartItemsEl = document.getElementById("cartItems");
const cartEmptyMsg = document.getElementById("cartEmptyMsg");
const cartFooter = document.getElementById("cartFooter");
const cartTotalEl = document.getElementById("cartTotal");
const cartCountEl = document.getElementById("cartCount");
const sendOrderBtn = document.getElementById("sendOrderBtn");
const clearCartBtn = document.getElementById("clearCartBtn");

const menuToggle = document.getElementById("menuToggle");
const mainNav = document.getElementById("mainNav");

const toastEl = document.getElementById("toast");

// ---------- Helpers ----------
function money(n) {
  return `${CONFIG.currencySymbol} ${n.toFixed(2)}`;
}

function findProduct(id) {
  return PRODUCTS.find((p) => p.id === id);
}

function showToast(msg, duration = 2600) {
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toastEl.classList.remove("show"), duration);
}

function slightTilt(seed) {
  // deterministic pseudo-random tilt between -2.2deg and 2.2deg based on string seed
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) % 1000;
  return ((hash / 1000) * 4.4 - 2.2).toFixed(2) + "deg";
}

// ---------- Quick view modal ----------
const PREP_TIPS = {
  FIDEO_VASO: "Agrega agua caliente hasta la línea, tapa 4–5 minutos, escurre si aplica y mezcla bien con la salsa.",
  FIDEO_SOBRE: "Hierve 2 minutos, escurre casi toda el agua y mezcla con la salsa incluida.",
  TTEOKBOKKI: "Calienta en microondas 2–3 minutos o en sartén con un poco de agua hasta que la salsa espese.",
  DULCE: "Ideal para disfrutar solo o compartido con tu snack favorito.",
  POSTRE: "Perfecto para acompañar un café o té.",
  BEBIDA: "Sirve bien frío para disfrutar su sabor original.",
  SNACKS: "Perfecto para picar en cualquier momento del día.",
};

function getPrepTip(p) {
  if (p.category === "FIDEO") {
    return p.name.toLowerCase().includes("vaso") ? PREP_TIPS.FIDEO_VASO : PREP_TIPS.FIDEO_SOBRE;
  }
  return PREP_TIPS[p.category] || "";
}

const quickViewOverlay = document.getElementById("quickViewOverlay");
const quickViewModal = document.getElementById("quickViewModal");
const quickViewClose = document.getElementById("quickViewClose");
const quickViewBody = document.getElementById("quickViewBody");

function openQuickView(p) {
  const bg = CATEGORY_COLORS[p.category] || "var(--teal-pale)";
  const hangul = CATEGORY_HANGUL[p.category] || "";
  const mediaClasses = ["qv-media"];
  if (p.spicy) mediaClasses.push("is-spicy");
  if (p.cheesy) mediaClasses.push("is-cheesy");

  const mediaContent = p.image
    ? `<img src="${p.image}" alt="${p.name}">`
    : `<img src="assets/deco/no-foto.gif" alt="Foto próximamente" class="no-foto-img">`;

  let stockLine = "";
  if (p.stock === 0) {
    stockLine = `<span class="qv-stock out">Agotado</span>`;
  } else if (p.stock <= 2) {
    stockLine = `<span class="qv-stock low">¡Quedan ${p.stock} disponibles!</span>`;
  } else {
    stockLine = `<span class="qv-stock">En stock (${p.stock})</span>`;
  }

  const prepTip = getPrepTip(p);
  const spicyNote = p.spicy ? `<p class="qv-note qv-note-spicy">Nivel picante alto — ¡ten algo de beber cerca!</p>` : "";

  const inCart = cart[p.id] || 0;
  const actionHtml =
    p.stock > 0
      ? `
      <div class="qv-actions">
        <div class="qty-stepper" id="qvStepper">
          <button type="button" data-action="dec" aria-label="Restar">–</button>
          <span data-role="qty">${inCart || 1}</span>
          <button type="button" data-action="inc" aria-label="Sumar">+</button>
        </div>
        <button type="button" class="add-btn" id="qvAddBtn">${inCart > 0 ? "Actualizar" : "Agregar a la canasta"}</button>
      </div>
    `
      : `<button type="button" class="ask-btn btn-block" id="qvAskBtn">Preguntar disponibilidad</button>`;

  quickViewBody.innerHTML = `
    <div class="${mediaClasses.join(" ")}" style="--card-bg:${bg}">
      ${mediaContent}
      <div class="card-fx" aria-hidden="true"></div>
    </div>
    <div class="qv-info">
      <div class="qv-cat">${p.category} <small>${hangul}</small></div>
      <h3>${p.name}</h3>
      <div class="qv-sku">SKU: ${p.sku}</div>
      ${stockLine}
      <div class="qv-price-row">
        <div class="qv-price">${money(p.price)}</div>
        ${p.cheesy ? `<img class="price-mascot cheese-mascot qv-cheese-mascot" src="assets/deco/queso-mascota-tight.gif" alt="">` : ""}
        ${p.spicy ? `<img class="price-mascot spicy-mascot qv-spicy-mascot" src="assets/deco/fire-hochi-tight.gif" alt="">` : ""}
      </div>
      ${prepTip ? `<p class="qv-note">${prepTip}</p>` : ""}
      ${spicyNote}
      ${actionHtml}
    </div>
  `;

  if (p.stock > 0) {
    let qty = inCart || 1;
    const qtyLabel = quickViewBody.querySelector('[data-role="qty"]');
    quickViewBody.querySelector('[data-action="dec"]').addEventListener("click", () => {
      qty = Math.max(1, qty - 1);
      qtyLabel.textContent = qty;
    });
    quickViewBody.querySelector('[data-action="inc"]').addEventListener("click", () => {
      qty = Math.min(p.stock, qty + 1);
      qtyLabel.textContent = qty;
    });
    document.getElementById("qvAddBtn").addEventListener("click", () => {
      setCartQty(p.id, qty);
      showToast(`${p.name} agregado a tu canasta`);
      renderGrid();
      closeQuickView();
    });
  } else {
    document.getElementById("qvAskBtn").addEventListener("click", () => {
      askAvailability(p);
    });
  }

  quickViewOverlay.classList.add("open");
  quickViewModal.classList.add("open");
}

function closeQuickView() {
  quickViewOverlay.classList.remove("open");
  quickViewModal.classList.remove("open");
}

quickViewClose.addEventListener("click", closeQuickView);
quickViewOverlay.addEventListener("click", closeQuickView);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeQuickView();
});

// ---------- Rendering: product grid ----------
function matchesFilters(p) {
  const inCategory = activeCategory === "ALL" || p.category === activeCategory;
  const term = searchTerm.trim().toLowerCase();
  const inSearch =
    term === "" ||
    p.name.toLowerCase().includes(term) ||
    p.sku.toLowerCase().includes(term);
  return inCategory && inSearch;
}

function renderGrid() {
  const filtered = PRODUCTS.filter(matchesFilters);
  productGrid.innerHTML = "";

  if (filtered.length === 0) {
    emptyState.hidden = false;
  } else {
    emptyState.hidden = true;
  }

  resultsCount.textContent = `${filtered.length} producto${filtered.length === 1 ? "" : "s"}`;

  const grouped = activeCategory === "ALL" && searchTerm.trim() === "";

  // In-stock items first, "preguntar disponibilidad" (out of stock) items last —
  // within each section/category, not a global reshuffle.
  const byStock = (a, b) => (a.stock === 0 ? 1 : 0) - (b.stock === 0 ? 1 : 0);

  if (!grouped) {
    filtered
      .slice()
      .sort(byStock)
      .forEach((p) => {
        productGrid.appendChild(renderCard(p));
      });
    return;
  }

  CATEGORY_ORDER.forEach((cat) => {
    const items = filtered.filter((p) => p.category === cat).sort(byStock);
    if (items.length === 0) return;
    productGrid.appendChild(renderCategoryDivider(cat));
    let spicyMarkerInserted = false;
    items.forEach((p) => {
      if (cat === "FIDEO" && p.spicy && !spicyMarkerInserted) {
        const marker = document.createElement("div");
        marker.className = "bg-waypoint";
        marker.dataset.bgColor = SPICY_BG_COLOR;
        productGrid.appendChild(marker);
        spicyMarkerInserted = true;
      }
      productGrid.appendChild(renderCard(p));
    });
  });
}

function renderCategoryDivider(cat) {
  const divider = document.createElement("div");
  divider.className = "category-divider";
  const hangul = CATEGORY_HANGUL[cat] || "";
  const illustration = CATEGORY_ILLUSTRATIONS[cat];
  const label = cat.charAt(0) + cat.slice(1).toLowerCase();
  if (CATEGORY_BG_COLORS[cat]) {
    divider.dataset.bgColor = CATEGORY_BG_COLORS[cat];
  }
  divider.innerHTML = `
    <div class="divider-line"></div>
    <div class="category-divider-title">
      ${illustration ? `<img src="${illustration}" alt="">` : ""}
      <h3>${label}<small>${hangul}</small></h3>
    </div>
    <div class="divider-line"></div>
  `;
  return divider;
}

function renderCard(p) {
  const card = document.createElement("article");
  card.className = "product-card";
  card.style.setProperty("--tilt", slightTilt(p.id));

  const bg = CATEGORY_COLORS[p.category] || "var(--teal-pale)";

  let stockBadge = "";
  if (p.stock === 0) {
    stockBadge = `<span class="stock-badge out">Agotado</span>`;
  } else if (p.stock <= 2) {
    stockBadge = `<span class="stock-badge low">¡Quedan ${p.stock}!</span>`;
  } else {
    stockBadge = `<span class="stock-badge">En stock</span>`;
  }

  const innerClasses = ["card-inner"];
  if (p.spicy) innerClasses.push("is-spicy");
  if (p.cheesy) innerClasses.push("is-cheesy");

  const mediaClasses = ["card-media"];
  if (p.spicy) mediaClasses.push("is-spicy");
  if (p.cheesy) mediaClasses.push("is-cheesy");

  const mediaContent = p.image
    ? `<img src="${p.image}" alt="${p.name}" loading="lazy">`
    : `<img src="assets/deco/no-foto.gif" alt="Foto próximamente" class="no-foto-img">`;

  const cheeseDrip = p.cheesy
    ? `<div class="cheese-drip"><span></span><span></span><span></span><span></span><span></span></div>`
    : "";

  const priceMascot = p.cheesy
    ? `<img class="price-mascot cheese-mascot" src="assets/deco/queso-mascota-tight.gif" alt="">`
    : p.spicy
      ? `<img class="price-mascot spicy-mascot" src="assets/deco/fire-hochi-tight.gif" alt="">`
      : "";

  const inCart = cart[p.id] || 0;

  const actions =
    p.stock > 0
      ? `
        <div class="qty-stepper" data-role="stepper">
          <button type="button" data-action="dec" aria-label="Restar">–</button>
          <span data-role="qty">${inCart}</span>
          <button type="button" data-action="inc" aria-label="Sumar">+</button>
        </div>
        <button type="button" class="add-btn" data-action="add">
          ${inCart > 0 ? "Actualizar" : "Agregar"}
        </button>
      `
      : `
        <button type="button" class="ask-btn" data-action="ask">Preguntar disponibilidad</button>
      `;

  card.innerHTML = `
    <div class="${innerClasses.join(" ")}">
      <div class="card-fx" aria-hidden="true"></div>
      <div class="${mediaClasses.join(" ")}" style="--card-bg:${bg}">
        ${mediaContent}
        ${cheeseDrip}
        ${stockBadge}
      </div>
      <div class="card-cat">${p.category} <small>${CATEGORY_HANGUL[p.category] || ""}</small></div>
      <div class="card-name">${p.name}</div>
      <div class="card-sku">SKU: ${p.sku}</div>
      <div class="price-row">
        <div class="card-price">${money(p.price)}</div>
        ${priceMascot}
      </div>
      <div class="card-actions">${actions}</div>
    </div>
  `;

  if (p.stock > 0) {
    let qty = inCart || 1;
    const qtyLabel = card.querySelector('[data-role="qty"]');
    qtyLabel.textContent = qty;

    card.querySelector('[data-action="dec"]').addEventListener("click", (e) => {
      e.stopPropagation();
      qty = Math.max(1, qty - 1);
      qtyLabel.textContent = qty;
    });
    card.querySelector('[data-action="inc"]').addEventListener("click", (e) => {
      e.stopPropagation();
      qty = Math.min(p.stock, qty + 1);
      qtyLabel.textContent = qty;
    });
    card.querySelector('[data-action="add"]').addEventListener("click", (e) => {
      e.stopPropagation();
      setCartQty(p.id, qty);
      showToast(`${p.name} agregado a tu canasta`);
      updateCartUI();
      const addBtn = card.querySelector('[data-action="add"]');
      if (addBtn) addBtn.textContent = "Actualizar";
    });
  } else {
    card.querySelector('[data-action="ask"]').addEventListener("click", (e) => {
      e.stopPropagation();
      askAvailability(p);
    });
  }

  card.addEventListener("click", () => openQuickView(p));

  return card;
}

// ---------- Cart logic ----------
function setCartQty(id, qty) {
  if (qty <= 0) {
    delete cart[id];
  } else {
    cart[id] = qty;
  }
  updateCartUI();
}

function removeFromCart(id) {
  delete cart[id];
  updateCartUI();
}

function clearCart() {
  cart = {};
  updateCartUI();
}

function cartCount() {
  return Object.values(cart).reduce((a, b) => a + b, 0);
}

function cartTotal() {
  return Object.entries(cart).reduce((sum, [id, qty]) => {
    const p = findProduct(id);
    return p ? sum + p.price * qty : sum;
  }, 0);
}

function updateCartUI() {
  cartCountEl.textContent = cartCount();
  cartItemsEl.innerHTML = "";

  const entries = Object.entries(cart);

  if (entries.length === 0) {
    cartEmptyMsg.hidden = false;
    cartFooter.hidden = true;
  } else {
    cartEmptyMsg.hidden = true;
    cartFooter.hidden = false;

    entries.forEach(([id, qty]) => {
      const p = findProduct(id);
      if (!p) return;
      const bg = CATEGORY_COLORS[p.category] || "var(--teal-pale)";
      const mediaInner = p.image
        ? `<img src="${p.image}" alt="" style="width:100%;height:100%;object-fit:contain;">`
        : `<img src="assets/deco/no-foto.gif" alt="" style="width:70%;height:70%;object-fit:contain;">`;

      const row = document.createElement("div");
      row.className = "cart-item";
      row.innerHTML = `
        <div class="cart-item-media" style="background:${bg}">${mediaInner}</div>
        <div class="cart-item-info">
          <div class="cart-item-name">${p.name}</div>
          <div class="cart-item-price">${money(p.price)} c/u</div>
          <button type="button" class="cart-item-remove">Quitar</button>
        </div>
        <div class="cart-item-qty">
          <button type="button" data-action="dec">–</button>
          <span>${qty}</span>
          <button type="button" data-action="inc">+</button>
        </div>
      `;
      row.querySelector(".cart-item-remove").addEventListener("click", () => {
        removeFromCart(id);
        renderGrid();
      });
      row.querySelector('[data-action="dec"]').addEventListener("click", () => {
        setCartQty(id, qty - 1);
        renderGrid();
      });
      row.querySelector('[data-action="inc"]').addEventListener("click", () => {
        setCartQty(id, Math.min(p.stock, qty + 1));
        renderGrid();
      });
      cartItemsEl.appendChild(row);
    });
  }

  cartTotalEl.textContent = money(cartTotal());
}

// ---------- Cart drawer open/close ----------
function openCart() {
  cartDrawer.classList.add("open");
  cartOverlay.classList.add("open");
}
function closeCart() {
  cartDrawer.classList.remove("open");
  cartOverlay.classList.remove("open");
}
cartToggle.addEventListener("click", openCart);
cartClose.addEventListener("click", closeCart);
cartOverlay.addEventListener("click", closeCart);

// ---------- Mobile nav ----------
menuToggle.addEventListener("click", () => {
  mainNav.classList.toggle("open");
});
mainNav.querySelectorAll("a").forEach((a) =>
  a.addEventListener("click", () => mainNav.classList.remove("open"))
);

// ---------- Filters & search ----------
filterPills.addEventListener("click", (e) => {
  const btn = e.target.closest(".pill");
  if (!btn) return;
  activeCategory = btn.dataset.cat;
  filterPills.querySelectorAll(".pill").forEach((p) => p.classList.remove("active"));
  btn.classList.add("active");
  renderGrid();
});

searchInput.addEventListener("input", (e) => {
  searchTerm = e.target.value;
  renderGrid();
});

// On mobile the search box starts collapsed to just the icon; tapping it
// expands the input, and it collapses again once it's empty and unfocused.
const searchBox = document.getElementById("searchBox");
const searchToggle = document.getElementById("searchToggle");
if (searchBox && searchToggle) {
  searchToggle.addEventListener("click", () => {
    searchBox.classList.add("expanded");
    searchInput.focus();
  });
  searchInput.addEventListener("blur", () => {
    if (searchInput.value.trim() === "") {
      searchBox.classList.remove("expanded");
    }
  });
}

// ---------- Instagram order flow ----------
function buildOrderText() {
  const lines = [];
  lines.push("¡Hola Nalu's! Quiero hacer este pedido:");
  lines.push("");
  Object.entries(cart).forEach(([id, qty]) => {
    const p = findProduct(id);
    if (!p) return;
    lines.push(`• ${p.name} (SKU ${p.sku}) x${qty} — ${money(p.price * qty)}`);
  });
  lines.push("");
  lines.push(`Total: ${money(cartTotal())}`);
  lines.push("");
  lines.push("Mi nombre:");
  lines.push("Mi dirección para Cargo Expreso:");
  lines.push("Mi teléfono:");
  return lines.join("\n");
}

async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (err) {
    // Fallback for older browsers / non-secure contexts
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      return true;
    } catch (err2) {
      return false;
    }
  }
}

sendOrderBtn.addEventListener("click", async () => {
  if (cartCount() === 0) return;
  const text = buildOrderText();
  const copied = await copyToClipboard(text);
  window.open(CONFIG.instagramDirectUrl, "_blank", "noopener");
  if (copied) {
    showToast("¡Pedido copiado! Instagram no permite autocompletar el mensaje — pégalo con Ctrl/Cmd+V (o mantén presionado y \"Pegar\" en el celular) en el chat que se abrió.", 6500);
  } else {
    showToast("Abrimos Instagram — copia tu pedido manualmente desde el carrito y pégalo en el chat.", 6000);
  }
});

clearCartBtn.addEventListener("click", () => {
  clearCart();
  renderGrid();
});

function askAvailability(p) {
  const text = `¡Hola Nalu's! Quería preguntar si tienen disponible: ${p.name} (SKU ${p.sku}).`;
  copyToClipboard(text).then((copied) => {
    window.open(CONFIG.instagramDirectUrl, "_blank", "noopener");
    if (copied) {
      showToast("¡Pregunta copiada! Pégala en el chat de Instagram que se abrió.", 4500);
    } else {
      showToast("Abrimos Instagram para que preguntes por este producto.", 4500);
    }
  });
}

// ---------- Reviews ----------
function renderReviews() {
  const track = document.getElementById("reviewsTrack");
  track.innerHTML = "";
  REVIEWS.forEach((r, i) => {
    const card = document.createElement("div");
    card.className = "review-card";
    card.style.setProperty("--tilt", slightTilt(r.name + i));
    const stars = "★".repeat(r.rating) + "☆".repeat(5 - r.rating);
    card.innerHTML = `
      <div class="review-stars">${stars}</div>
      <p class="review-text">"${r.text}"</p>
      <div class="review-name">${r.name}</div>
    `;
    track.appendChild(card);
  });
}

// ---------- Init ----------
document.getElementById("year").textContent = new Date().getFullYear();
renderGrid();
renderReviews();
updateCartUI();

// ---------- Decorative GA cats: spin as the page is scrolled ----------
const gaCats = document.querySelectorAll(".gato-spin");
if (gaCats.length) {
  let ticking = false;
  window.addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const deg = (window.scrollY * 0.4) % 360;
      gaCats.forEach((cat) => cat.style.setProperty("--scroll-spin", `${deg}deg`));
      ticking = false;
    });
  });
}
