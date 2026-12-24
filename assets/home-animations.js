(() => {
  const home = document.querySelector("#home");
  if (!home || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const targets = home.querySelectorAll(
    ".pub-section-head, .pub-journey-head, .pub-journey-card, .pub-card, .pub-method, .pub-school-panel, .pub-step, .pub-offer-card, .pub-offer-note, .pub-faq details, .pub-callout"
  );
  if (!targets.length) return;

  home.classList.add("motion-ready");
  targets.forEach((element, index) => {
    element.classList.add("aps-reveal");
    const siblingIndex = Array.from(element.parentElement.children).indexOf(element);
    element.style.setProperty("--aps-delay", Math.min(siblingIndex * 85, 340) + "ms");
  });

  if (!("IntersectionObserver" in window)) {
    targets.forEach(element => element.classList.add("aps-visible"));
    return;
  }

  const observer = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("aps-visible");
      currentObserver.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });

  targets.forEach(element => observer.observe(element));
})();