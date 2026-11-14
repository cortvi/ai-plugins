# GSAP and animation

- Register plugins once in `plugins/gsap.client.ts` and only the ones needed; components import `gsap` and plugins themselves.
- Create tweens, timelines and ScrollTriggers only inside a `gsap.context` scoped to the component root and reverted on unmount.
- On mount, set the default state and build a `paused: true` timeline; create the trigger once the page is revealed.
- Reveal triggers run once in production and replay in development.
- A full page reload is acceptable when tearing down and rebuilding a scroll or animation library (e.g. smooth scroll) would be too complex, e.g. leaving the error page or switching locale. It is a deliberate trade-off: comment it in the code.
