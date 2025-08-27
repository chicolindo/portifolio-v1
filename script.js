// Preferências salvas
const STORAGE_KEYS = {
  theme: "vw_theme",
  motion: "vw_motion" // "on" | "off"
};

// Utilidades
const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
const prefersReduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function applyTheme(theme) {
  document.body.classList.remove("theme-light");
  if (theme === "light") {
    document.body.classList.add("theme-light");
  }
  localStorage.setItem(STORAGE_KEYS.theme, theme);
}
function initTheme() {
  const saved = localStorage.getItem(STORAGE_KEYS.theme);
  if (saved) applyTheme(saved);
  else applyTheme(prefersDark ? "dark" : "dark"); // padrão: escuro
}
function setMotion(on) {
  if (!on) document.body.classList.add("reduce-motion");
  else document.body.classList.remove("reduce-motion");
  localStorage.setItem(STORAGE_KEYS.motion, on ? "on" : "off");
}
function initMotion() {
  const saved = localStorage.getItem(STORAGE_KEYS.motion);
  if (saved) setMotion(saved === "on");
  else setMotion(!prefersReduce); // se usuário prefere reduzir, respeita
}

// Cria painel flutuante (sem mexer no HTML original)
function createUXPanel() {
  const panel = document.createElement("div");
  panel.id = "ux-panel";

  const themeBtn = document.createElement("button");
  themeBtn.className = "ux-btn";
  themeBtn.id = "themeToggle";
  themeBtn.type = "button";
  themeBtn.setAttribute("aria-pressed", "false");
  themeBtn.setAttribute("aria-label", "Alternar tema claro/escuro");
  themeBtn.title = "Tema";

  const motionBtn = document.createElement("button");
  motionBtn.className = "ux-btn";
  motionBtn.id = "motionToggle";
  motionBtn.type = "button";
  motionBtn.setAttribute("aria-pressed", "false");
  motionBtn.setAttribute("aria-label", "Alternar animações");
  motionBtn.title = "Animações";

  // ícones simples com unicode (sem libs externas)
  themeBtn.textContent = "🌙 / ☀️";
  motionBtn.textContent = "🎞️ on/off";

  panel.append(themeBtn, motionBtn);
  document.body.appendChild(panel);

  // Estado inicial dos botões
  const currentTheme = localStorage.getItem(STORAGE_KEYS.theme) || (prefersDark ? "dark" : "dark");
  themeBtn.setAttribute("aria-pressed", currentTheme === "light" ? "true" : "false");

  const motionOn = (localStorage.getItem(STORAGE_KEYS.motion) || (!prefersReduce ? "on" : "off")) === "on";
  motionBtn.setAttribute("aria-pressed", motionOn ? "true" : "false");

  // Listeners
  themeBtn.addEventListener("click", () => {
    const now = document.body.classList.contains("theme-light") ? "dark" : "light";
    applyTheme(now);
    themeBtn.setAttribute("aria-pressed", now === "light" ? "true" : "false");
  });

  motionBtn.addEventListener("click", () => {
    const isOn = !document.body.classList.contains("reduce-motion");
    setMotion(!isOn); // alterna
    motionBtn.setAttribute("aria-pressed", (!isOn) ? "true" : "false");
  });
}

// Scroll suave via JS quando permitido (fallback/controle fino)
function smoothAnchorNavigation() {
  if (document.body.classList.contains("reduce-motion")) return;
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      const top = target.getBoundingClientRect().top + window.pageYOffset - 10;
      window.scrollTo({ top, behavior: "smooth" });
    });
  });
}

// Reveal on scroll (IntersectionObserver) para .card e sections
function initReveal() {
  const nodes = [
    ...document.querySelectorAll(".card"),
    ...document.querySelectorAll("section")
  ];
  nodes.forEach(n => n.classList.add("reveal"));

  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        // desliga observação para performance
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  nodes.forEach(n => io.observe(n));
}

// Parallax / “120 fps” no hero (leve e desacoplado, com rAF)
function initHeroParallax() {
  const hero = document.querySelector(".hero");
  if (!hero) return;

  let targetX = 0, targetY = 0;
  let curX = 0, curY = 0;
  let rafId = null;

  function onMove(e) {
    if (document.body.classList.contains("reduce-motion")) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const x = (e.clientX / w - 0.5) * 2; // -1..1
    const y = (e.clientY / h - 0.5) * 2;
    targetX = x * 6; // graus
    targetY = y * 6;
    if (!rafId) rafId = requestAnimationFrame(tick);
  }

  function tick() {
    // easing suave para “fps alto”
    curX += (targetX - curX) * 0.08;
    curY += (targetY - curY) * 0.08;

    hero.style.transform = `perspective(900px) rotateY(${curX}deg) rotateX(${-(curY)}deg)`;
    hero.style.willChange = "transform";

    if (Math.abs(curX - targetX) > 0.01 || Math.abs(curY - targetY) > 0.01) {
      rafId = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  window.addEventListener("mousemove", onMove, { passive: true });
}

// Pequeno polimento: hover responsivo no header (subtle underline)
function headerHoverPolish() {
  document.querySelectorAll("header a").forEach(a => {
    a.style.position = "relative";
    a.addEventListener("mouseenter", () => {
      if (document.body.classList.contains("reduce-motion")) return;
      a.style.textDecoration = "none";
      a.style.setProperty("--u", "1");
      a.style.backgroundImage = `linear-gradient(currentColor, currentColor)`;
      a.style.backgroundPosition = "0 100%";
      a.style.backgroundRepeat = "no-repeat";
      a.style.backgroundSize = "100% 2px";
    });
    a.addEventListener("mouseleave", () => {
      a.style.backgroundSize = "0% 2px";
      a.style.backgroundImage = "none";
    });
  });
}

// Init tudo
document.addEventListener("DOMContentLoaded", () => {
  console.log("Portfólio do Vinícius William carregado!");

  initTheme();
  initMotion();
  createUXPanel();
  smoothAnchorNavigation();
  initReveal();
  initHeroParallax();
  headerHoverPolish();

  // alerta de envio (mantém seu comportamento)
  const form = document.querySelector("form");
  if (form) {
    form.addEventListener("submit", function(e) {
      e.preventDefault();
      alert("Mensagem enviada! (Aqui você pode integrar com backend ou emailjs)");
    });
  }
});
