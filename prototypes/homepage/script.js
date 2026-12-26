const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

document.documentElement.classList.add("js");

/* Navbar */
function initNav() {
  const nav = document.getElementById("nav");
  const menu = document.getElementById("nav-menu");
  const update = () => nav.classList.toggle("is-scrolled", window.scrollY > 16);

  update();
  window.addEventListener("scroll", update, { passive: true });

  document.addEventListener("click", (event) => {
    const isMenuLink = event.target.closest("#nav-menu a");
    if (isMenuLink || !menu.contains(event.target)) menu.open = false;
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !menu.open) return;
    menu.open = false;
    menu.querySelector("summary").focus();
  });
}

/* Fade sections in once, when they first scroll into view */
function initReveal() {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    },
    { threshold: 0.12 },
  );
  document.querySelectorAll(".reveal").forEach((element) => observer.observe(element));
}

/* Chaos icons: drift, bounce off the walls and move away from the mouse */
const ICON_SIZE = 56;
const REPEL_RADIUS = 120;
const REPEL_FORCE = 1400; // px/s² right at the cursor
const MAX_SPEED = 320; // px/s
const GRID_COLUMNS = 3;

function createIcon(element, index, bounds) {
  // Start in separate grid cells so the icons don't begin in one pile.
  const rows = 3;
  const cellWidth = bounds.width / GRID_COLUMNS;
  const cellHeight = bounds.height / rows;
  const angle = Math.random() * Math.PI * 2;
  const cruiseSpeed = 26 + Math.random() * 26;

  return {
    element,
    x: (index % GRID_COLUMNS) * cellWidth + Math.random() * Math.max(0, cellWidth - ICON_SIZE),
    y: Math.floor(index / GRID_COLUMNS) * cellHeight + Math.random() * Math.max(0, cellHeight - ICON_SIZE),
    velocityX: Math.cos(angle) * cruiseSpeed,
    velocityY: Math.sin(angle) * cruiseSpeed,
    cruiseSpeed,
    phase: Math.random() * Math.PI * 2,
  };
}

function repelFromPointer(icon, pointer, seconds) {
  const deltaX = icon.x + ICON_SIZE / 2 - pointer.x;
  const deltaY = icon.y + ICON_SIZE / 2 - pointer.y;
  const distance = Math.hypot(deltaX, deltaY) || 1;
  if (distance > REPEL_RADIUS) return;

  const push = REPEL_FORCE * (1 - distance / REPEL_RADIUS) * seconds;
  icon.velocityX += (deltaX / distance) * push;
  icon.velocityY += (deltaY / distance) * push;
}

function moveIcon(icon, bounds, seconds) {
  // Ease back to the icon's normal speed after a push.
  const speed = Math.hypot(icon.velocityX, icon.velocityY) || 1;
  const eased = speed + (icon.cruiseSpeed - speed) * Math.min(1, seconds * 1.5);
  const scale = Math.min(eased, MAX_SPEED) / speed;
  icon.velocityX *= scale;
  icon.velocityY *= scale;
  icon.x += icon.velocityX * seconds;
  icon.y += icon.velocityY * seconds;

  const maxX = bounds.width - ICON_SIZE;
  const maxY = bounds.height - ICON_SIZE;
  if (icon.x < 0) icon.velocityX = Math.abs(icon.velocityX);
  if (icon.x > maxX) icon.velocityX = -Math.abs(icon.velocityX);
  if (icon.y < 0) icon.velocityY = Math.abs(icon.velocityY);
  if (icon.y > maxY) icon.velocityY = -Math.abs(icon.velocityY);
  icon.x = Math.min(Math.max(icon.x, 0), maxX);
  icon.y = Math.min(Math.max(icon.y, 0), maxY);
}

function drawIcon(icon, time) {
  const rotation = Math.sin(time * 0.7 + icon.phase) * 12;
  const scale = 1 + Math.sin(time * 1.3 + icon.phase) * 0.06;
  icon.element.style.transform =
    `translate(${icon.x}px, ${icon.y}px) rotate(${rotation}deg) scale(${scale})`;
}

function initChaos() {
  const area = document.getElementById("chaos");
  const bounds = { width: area.clientWidth, height: area.clientHeight };
  const icons = [...area.children].map((element, index) => createIcon(element, index, bounds));
  let pointer = null;
  let frameId = null;
  let lastTime = 0;
  let isOnScreen = false;

  const frame = (now) => {
    // Cap the step so a slow frame can't throw icons across the box.
    const seconds = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    for (const icon of icons) {
      if (pointer) repelFromPointer(icon, pointer, seconds);
      moveIcon(icon, bounds, seconds);
      drawIcon(icon, now / 1000);
    }
    frameId = requestAnimationFrame(frame);
  };

  const updateRunning = () => {
    const shouldRun = isOnScreen && !reducedMotion.matches;
    if (shouldRun && frameId === null) {
      lastTime = performance.now();
      frameId = requestAnimationFrame(frame);
    } else if (!shouldRun && frameId !== null) {
      cancelAnimationFrame(frameId);
      frameId = null;
    }
  };

  area.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    const rect = area.getBoundingClientRect();
    pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  });
  area.addEventListener("pointerleave", () => (pointer = null));
  reducedMotion.addEventListener("change", updateRunning);

  new ResizeObserver(() => {
    bounds.width = area.clientWidth;
    bounds.height = area.clientHeight;
    for (const icon of icons) {
      moveIcon(icon, bounds, 0);
      drawIcon(icon, performance.now() / 1000);
    }
  }).observe(area);

  new IntersectionObserver(([entry]) => {
    isOnScreen = entry.isIntersecting;
    updateRunning();
  }).observe(area);
}

/* Monthly / yearly pricing */
const PRO_PRICES = {
  monthly: { price: "$8", period: "/ month", note: "Billed monthly" },
  yearly: { price: "$72", period: "/ year", note: "Works out to $6 a month" },
};

function initPricing() {
  const show = (billing) => {
    const { price, period, note } = PRO_PRICES[billing];
    document.getElementById("pro-price").textContent = price;
    document.getElementById("pro-period").textContent = period;
    document.getElementById("pro-note").textContent = note;
  };

  for (const input of document.querySelectorAll('input[name="billing"]')) {
    if (input.checked) show(input.value); // browsers can restore the choice on reload
    input.addEventListener("change", () => show(input.value));
  }
}

initNav();
initReveal();
initChaos();
initPricing();
document.getElementById("year").textContent = new Date().getFullYear();
