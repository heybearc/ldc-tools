export function currentScrollY() {
  return window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;
}

export function keepScroll(y: number) {
  if (y < 40) return;
  const apply = () => {
    if (currentScrollY() < 40) window.scrollTo(0, y);
  };
  requestAnimationFrame(() => {
    apply();
    requestAnimationFrame(apply);
  });
}
