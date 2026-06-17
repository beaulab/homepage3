const header = document.querySelector("[data-header]");
const progress = document.querySelector("[data-scroll-progress]");
const menuToggle = document.querySelector("[data-menu-toggle]");
const nav = document.querySelector("[data-nav]");
const navLinks = Array.from(document.querySelectorAll(".site-nav a"));
const video = document.querySelector("[data-video-slot]");
const videoControl = document.querySelector("[data-video-control]");
const filmFrame = document.querySelector(".film-frame");
const filmStatus = document.querySelector("[data-film-status]");
const storyRail = document.querySelector("[data-story-rail]");
const prevButton = document.querySelector("[data-carousel-prev]");
const nextButton = document.querySelector("[data-carousel-next]");
const currentSlide = document.querySelector("[data-current-slide]");

const setHeaderState = () => {
  header?.classList.toggle("is-scrolled", window.scrollY > 18);
};

const setScrollProgress = () => {
  if (!progress) return;

  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const ratio = maxScroll > 0 ? window.scrollY / maxScroll : 0;
  progress.style.transform = `scaleX(${Math.min(Math.max(ratio, 0), 1)})`;
};

const setActiveNav = () => {
  const sections = navLinks
    .map((link) => document.querySelector(link.getAttribute("href") || ""))
    .filter(Boolean);

  const active = sections
    .filter((section) => section.getBoundingClientRect().top <= 140)
    .at(-1);

  navLinks.forEach((link) => {
    link.classList.toggle("is-active", link.getAttribute("href") === `#${active?.id}`);
  });
};

const onScroll = () => {
  setHeaderState();
  setScrollProgress();
  setActiveNav();
};

onScroll();
window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", setScrollProgress);

menuToggle?.addEventListener("click", () => {
  const isOpen = header?.classList.toggle("is-open");
  menuToggle.setAttribute("aria-label", isOpen ? "메뉴 닫기" : "메뉴 열기");
  menuToggle.setAttribute("aria-expanded", String(Boolean(isOpen)));
});

nav?.addEventListener("click", (event) => {
  if (event.target instanceof HTMLAnchorElement) {
    header?.classList.remove("is-open");
    menuToggle?.setAttribute("aria-label", "메뉴 열기");
    menuToggle?.setAttribute("aria-expanded", "false");
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;

  header?.classList.remove("is-open");
  menuToggle?.setAttribute("aria-label", "메뉴 열기");
  menuToggle?.setAttribute("aria-expanded", "false");
});

document.querySelectorAll("[data-tab]").forEach((button) => {
  button.addEventListener("click", () => {
    const tab = button.getAttribute("data-tab");

    document.querySelectorAll("[data-tab]").forEach((item) => {
      const isActive = item === button;
      item.classList.toggle("is-active", isActive);
      item.setAttribute("aria-selected", String(isActive));
    });

    document.querySelectorAll("[data-panel]").forEach((panel) => {
      const isActive = panel.getAttribute("data-panel") === tab;
      panel.classList.toggle("is-active", isActive);
      panel.toggleAttribute("hidden", !isActive);
    });
  });
});

if (video) {
  const videoSrc = video.getAttribute("data-src");

  if (videoSrc && window.location.protocol !== "file:") {
    fetch(videoSrc, { method: "HEAD" })
      .then((response) => {
        if (!response.ok) {
          filmFrame?.classList.add("is-preview");
          return;
        }

        const source = document.createElement("source");
        source.src = videoSrc;
        source.type = "video/mp4";
        video.appendChild(source);
        video.load();
        if (filmStatus) filmStatus.textContent = "Video Ready";
      })
      .catch(() => {
        filmFrame?.classList.add("is-preview");
      });
  } else {
    filmFrame?.classList.add("is-preview");
  }
}

videoControl?.addEventListener("click", async () => {
  if (!video) return;

  if (!video.querySelector("source")) {
    filmFrame?.classList.add("is-nudged");
    window.setTimeout(() => filmFrame?.classList.remove("is-nudged"), 420);
    if (filmStatus) filmStatus.textContent = "영상 파일 준비 필요";
    return;
  }

  try {
    await video.play();
    filmFrame?.classList.add("is-playing");
    video.controls = true;
  } catch {
    filmFrame?.classList.remove("is-playing");
  }
});

video?.addEventListener("pause", () => {
  filmFrame?.classList.remove("is-playing");
});

const updateSlideCount = () => {
  if (!storyRail || !currentSlide) return;

  const card = storyRail.querySelector(".story-card");
  if (!card) return;

  const cards = storyRail.querySelectorAll(".story-card");
  const gap = Number.parseFloat(getComputedStyle(storyRail).columnGap) || 14;
  const cardWidth = card.getBoundingClientRect().width + gap;
  const index = Math.round(storyRail.scrollLeft / cardWidth) + 1;
  currentSlide.textContent = String(Math.max(1, Math.min(index, cards.length))).padStart(2, "0");
};

const moveStories = (direction, shouldLoop = true) => {
  if (!storyRail) return;

  const card = storyRail.querySelector(".story-card");
  const gap = Number.parseFloat(getComputedStyle(storyRail).columnGap) || 14;
  const distance = card ? card.getBoundingClientRect().width + gap : 320;
  const maxScroll = storyRail.scrollWidth - storyRail.clientWidth;
  const currentLeft = storyRail.scrollLeft;
  const isAtEnd = currentLeft >= maxScroll - 4;
  const isAtStart = currentLeft <= 4;

  if (shouldLoop && direction > 0 && isAtEnd) {
    storyRail.scrollTo({ left: 0, behavior: "smooth" });
    return;
  }

  if (shouldLoop && direction < 0 && isAtStart) {
    storyRail.scrollTo({ left: maxScroll, behavior: "smooth" });
    return;
  }

  storyRail.scrollTo({
    left: Math.min(Math.max(currentLeft + direction * distance, 0), maxScroll),
    behavior: "smooth"
  });
};

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let storyAutoplay;

const stopStoryAutoplay = () => {
  if (!storyAutoplay) return;
  window.clearInterval(storyAutoplay);
  storyAutoplay = undefined;
};

const startStoryAutoplay = () => {
  if (!storyRail || prefersReducedMotion || storyRail.querySelectorAll(".story-card").length < 2) {
    return;
  }

  stopStoryAutoplay();
  storyAutoplay = window.setInterval(() => {
    moveStories(1);
  }, 3600);
};

const restartStoryAutoplay = () => {
  stopStoryAutoplay();
  startStoryAutoplay();
};

prevButton?.addEventListener("click", () => {
  moveStories(-1);
  restartStoryAutoplay();
});

nextButton?.addEventListener("click", () => {
  moveStories(1);
  restartStoryAutoplay();
});

storyRail?.addEventListener("focusin", stopStoryAutoplay);
storyRail?.addEventListener("focusout", startStoryAutoplay);
storyRail?.addEventListener("pointerdown", stopStoryAutoplay);
storyRail?.addEventListener("pointerup", restartStoryAutoplay);
storyRail?.addEventListener("scroll", updateSlideCount, { passive: true });
window.addEventListener("resize", updateSlideCount);
updateSlideCount();
startStoryAutoplay();

const revealItems = document.querySelectorAll(".reveal");

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.14 }
  );

  revealItems.forEach((item, index) => {
    item.style.transitionDelay = `${Math.min(index * 22, 180)}ms`;
    observer.observe(item);
  });
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}
