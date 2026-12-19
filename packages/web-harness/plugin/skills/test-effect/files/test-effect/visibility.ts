// TEMPORARY (test-effect: runtime): tells when the effect's element is in view.

/**
 * Watches an element's visibility in the viewport.
 * @param target The element the effect runs on.
 * @param onChange Called with whether any of it is in view, first when the browser reports it.
 * @returns The function that stops watching.
 */
export const watchVisibility = (target: Element, onChange: (isInView: boolean) => void) =>
{
  const observer = new IntersectionObserver((entries) =>
  {
    const latest = entries[entries.length - 1];
    if (latest) onChange(latest.isIntersecting);
  });
  observer.observe(target);

  return () => observer.disconnect();
};
