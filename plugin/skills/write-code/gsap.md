# GSAP and animation

- Register plugins once in `plugins/gsap.client.ts` and only the ones needed; components import `gsap` and plugins themselves.
- Create tweens, timelines and ScrollTriggers only inside a `gsap.context` scoped to the component root and reverted on unmount: `useGsap` does both.
- `useGsap` reverts a callback's previous run before re-running it (when its sources or the reveal state change) and reverts everything on unmount, so callbacks don't kill their own triggers.
- An element's default (hidden and animated values) state is set in both places, with the same values: in CSS, so it doesn't flash before hydration, and in `useGsap`'s `onMount`, so GSAP never reads state from CSS. CSS desktop values are `rem` and GSAP works in px: convert with `remToPx()` from `useViewport()`.
- In `onMount`, set the default state and build a `paused: true` timeline; create the trigger in `onReady`, which runs when the site allows the page to reveal.
- Reveal triggers run once in production and replay in development: spread `ONCE_UNLESS_DEV` (auto-imported from `utils/gsap.ts`) into the ScrollTrigger config, together with `animation`. In development the trigger isn't `once` and resets when scrolled back above it, so the reveal plays again and can be checked without reloading.
- No `matchMedia`. Responsive animation uses flow control on the viewport width and height from `useViewport()` (`select(desktop, mobile)`, `isThin()`, `isShort(height)`, `width`, `height`), read when the callback runs. Effects don't respond to resizing (SKILL.md, Always).
- Read shared state through composables, never `window` or other globals (SKILL.md, Composables).
- A full page reload is acceptable when tearing down and rebuilding a scroll or animation library (e.g. smooth scroll) would be too complex, e.g. leaving the error page or switching locale. It is a deliberate trade-off: comment it in the code.

```scss
.c-hero-intro
{
  >.title
  {
    opacity: 0;
    translate: 0 80rem;
  }
  @include fx.breakpoint {
    >.title { translate: 0 8px; }
  }
}
```

```ts
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';


const root = useTemplateRef<HTMLElement>('root');
const { select, isShort, remToPx } = useViewport();
let timeline: gsap.core.Timeline | undefined;


useGsap({
  scope: root,
  onMount: () =>
  {
    // Default state:
    const y = select(remToPx(80), 8);
    gsap.set('.title', {
      opacity: 0,
      y,
    });
    timeline = gsap.timeline({ paused: true });
    timeline.to('.title', {
      opacity: 1,
      y: 0,
    });
  },
  onReady: () =>
  {
    // Start earlier on short screens:
    let start = 'top 70%';
    if (isShort(700)) start = 'top 90%';
    ScrollTrigger.create({
      trigger: root.value,
      start,
      animation: timeline,
      ...ONCE_UNLESS_DEV,
    });
  },
});
```
