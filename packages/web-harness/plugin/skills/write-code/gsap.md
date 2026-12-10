# GSAP and animation

- Register plugins once in a Nuxt client-only plugin (the boilerplate's is `plugins/gsap.client.ts`) and only the ones needed; components import `gsap` and plugins themselves.
- Create tweens, timelines and ScrollTriggers only inside a `gsap.context` scoped to the component root and reverted on unmount. The boilerplate's `useGsap({ scope, onMount, onReady, sources })` does it: one context per callback, scoped to the root. `onMount` runs after mount and `onReady` on the first reveal (`isRevealed`, SKILL.md, Composables); both re-run when a `sources` entry changes (`onReady` also when `scope` changes, and on every later reveal only with `isRecreatedOnReveal: true`), are reverted before re-running and on unmount, so callbacks don't kill their own triggers. It returns `{ revert }`, which reverts both contexts. A project without it builds the same from `gsap.context`, `onMounted`/`onUnmounted` and a watcher on the reveal flag.
- An element's default (hidden and animated values) state is set in both places, with the same values: in CSS, so it doesn't flash before hydration, and in `useGsap`'s `onMount`, so GSAP never reads state from CSS. CSS desktop values are `rem` and GSAP works in px: convert with `remToPx()` (SKILL.md, Composables).
- Scroll distances (pin `end`, `+=` offsets, `scrub` lengths) are px, never converted with `remToPx`: scroll doesn't scale with the viewport. Measured DOM values (`offsetHeight`, `clientHeight`) are fine.
- In `onMount`, set the default state and build a `paused: true` timeline; create the trigger in `onReady`.
- An animation's values sit in a constant object named `ANIM_PROPS`, declared next to where they're used, not in constants at the top of the file. It holds every value you tune by eye: duration, ease, delay, stagger, distances and offsets, from and to values, and the scroll `end` distance. Declare it inside the `useGsap` callback (`onMount` or `onReady`), or the function that builds the animation, right above the tween or timeline that uses it. A callback with several animations has one `ANIM_PROPS`, grouped by animation (`ANIM_PROPS.title`, `ANIM_PROPS.media`). Values that several callbacks share (a hidden state set in `onMount` and reused in `onReady`) go in one `ANIM_PROPS` in the enclosing function, just above `useGsap`. Structural constants stay UPPER_SNAKE at module level: image size presets, selectors, counts, breakpoints, values that mirror SCSS layout. The name is fixed, although it's a local constant.
- Reveal triggers run once in production and replay in development, or when the project turns replaying on (the boilerplate's `NUXT_REPLAY_ANIMATIONS=true`, read as `isReplayingAnimations` in `nuxt.config.ts`; the `NUXT_` prefix is required so the flag reaches build tasks): spread `ONCE_UNLESS_REPLAYING` into the ScrollTrigger config, together with `animation`. `once` only ends the trigger when it reaches its end, so a callback that hides the reveal again (`onLeaveBack`) is wrapped in `getIfReplaying(...)`, to not exist when it must stay revealed. The boilerplate has both in `utils/gsap.ts`; write them where missing.
- ScrollTrigger measures positions once, so whenever the page layout changes vertically (content shown, hidden or loaded, images without a fixed size loading, accordions), triggers must be refreshed. Don't call `ScrollTrigger.refresh()` on each change: debounce it (~200ms). For images, refresh once every pending image in the block has loaded or failed, only in blocks whose images change the layout (no fixed size, in flow): it's decided per component. Images never trigger a refresh on their own, not even a lazy one that loads later: only the component that owns them refreshes, and only when they take layout space, because every refresh pauses scrolling for its delay (`isRefreshingGsap` feeds `hasScroll`). Use the project's helper when it has one; otherwise write one that works this way. The boilerplate's are `useRefreshTriggers(delay = 200, callback?)` and `useRefreshTriggersOnImageLoad(root)`, which doesn't wait for lazy images the browser hasn't requested yet and adds no listener for them: a component whose lazy images take space when they load calls `useRefreshTriggers` itself.
- A pinned animation runs inside a container that already has its final size, so the layout outside it never changes while it plays: the animated part may overflow the container, but nothing animates the container's own size, and the pin spacer isn't patched.
- Every pin sets `pinType` from `useViewport()`: `transform` while ScrollSmoother smooths the scroll, `fixed` when it doesn't (touch, with `smoothTouch: false`). Write it where missing.
- Don't animate layout properties (`top`, `left`, `right`, `bottom`, `width`, `height`, `margin`, `padding`, `font-size`, grid or flex sizing) unless it's proven necessary: the proof is a code comment next to the animation that says why a property that doesn't affect layout can't do it (`transform`, like GSAP `x`, `y`, `xPercent`, `yPercent`, `scale` and `rotation`, or `clip-path`, `opacity`, `filter`, etc.). It applies to GSAP tweens and to CSS transitions and keyframes (scss.md).
- An animation of a layout property that changes the size of something in the flow (height, width, margin, padding, flex or grid sizing), allowed only with that comment, refreshes the ScrollTriggers when it ends, in the completion callback (`useRefreshTriggers()` in `onComplete`, or after `await waitForTransitions(el)` for a CSS transition: it needs no mirrored duration and resolves at once with reduced motion), not when it starts. A change that isn't animated refreshes right after the DOM update.
- SplitText splits once, after `document.fonts.ready` (`addAfterFonts(context, callback)` in `utils/gsap.ts` does it inside the context). No `autoSplit`: it re-splits on resize with a `ResizeObserver`, and effects don't respond to resizing.
- Reduced motion: GSAP code reads `useReducedMotion()` and skips the motion, leaving the end state; CSS transitions use `fx.reduced-motion` (scss.md).
- The boilerplate's reveal components are `reveal/chars`, `reveal/text-lines`, `reveal/text-mask` (words or lines, via `by`) and `reveal/underline`. Each can be driven by a `state` ref instead of scrolling. Use one before writing a new reveal.
- A text reveal renders its content (`text` or the slot) twice: a visually hidden copy for screen readers and the keyboard, and an `aria-hidden` split copy that SplitText animates. The split copy is not `inert`, so its links stay clickable (accessibility.md, Images and text).
- Slots of text reveal components hold plain markup (text, inline elements, links), never stateful components: each copy would have its own state. A link's underline breaks when split (per word, line or character), so don't rely on `text-decoration` there.
- A text reveal splits once and doesn't re-split when `text` changes. To show new text, the parent keys the component (`:key`) so it mounts again: reverting SplitText restores the HTML it saved, over Vue's update.
- Don't put `<TextBreaker>` inside `reveal/text-lines`: its `.char` default state hides TextBreaker's `.char` spans when no split runs.
- Reveal components warn in dev when they have nothing to split.
- No `matchMedia`. Responsive animation uses flow control on the viewport width and height (`useViewport()`: `select`, `isThin()`, `isShort(height)`, `width`, `height`; SKILL.md, Composables), read when the callback runs.
- A full page reload is acceptable when tearing down and rebuilding a scroll or animation library (e.g. smooth scroll) would be too complex, e.g. leaving the error page or switching locale. It is a deliberate trade-off: comment it in the code.

```scss
.c-hero-intro
{
  >.title
  {
    opacity: 0;
    translate: 0 80rem;
    @include fx.breakpoint {
      translate: 0 8px;
    }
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
    const ANIM_PROPS = {
      title: {
        from: {
          opacity: 0,
          y: select(remToPx(80), 8),
        },
        to: {
          opacity: 1,
          y: 0,
        },
      },
    };
    // Default state:
    gsap.set('.title', ANIM_PROPS.title.from);
    timeline = gsap.timeline({ paused: true });
    timeline.to('.title', ANIM_PROPS.title.to);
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
      ...ONCE_UNLESS_REPLAYING,
    });
  },
});
```


## Loader and page transitions

A site covers the page with a loader on first load and with a transition between pages.

The boilerplate's reference implementation: `components/layout/loader.vue`, `layouts/default.vue`, `middleware/01.page-transition.global.ts` and `composables/site-state.ts`.

- First load: the loader covers the page until hydration has ended and ScrollTrigger is refreshed, with scroll locked meanwhile (`hasScroll`). Then it hides and `isRevealed` becomes true.
- Navigation: the page-transition middleware shows the loader, swaps the route under it, hides it and sets `isRevealed` to true again, which runs the new page's `onReady` callbacks. Nuxt's `pageTransition` isn't used: the loader is the transition.
- Animating the loader or the transition is optional. Keep each wait at least as long as the matching CSS transition, plus a short rest.
