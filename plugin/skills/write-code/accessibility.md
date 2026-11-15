# Accessibility

Target: WCAG 2.2 Level AA. EU rules apply only where a project is in scope: the European Accessibility Act for in-scope consumer products and services, the Web Accessibility Directive for public bodies. Whether a project is in scope is the lead developer's call. Where they apply, their legal baseline is the WCAG version of the EN 301 549 edition in force, and 2.2 AA covers the earlier 2.1 AA baseline (2.2 only removed SC 4.1.1 Parsing). No linter checks accessibility: this file is the checklist.

Never claim compliance. Report what was checked and what is left. Some checks need a human: whether alt text is meaningful, contrast in the designs, focus order.

## Markup

- Native HTML first, ARIA only when no native element does the job.
- No redundant roles or `tabindex` (`<button role="button">`, `<a tabindex="0">`).
- Use `<button>` for actions and `<a href>` for navigation.

## Keyboard and focus

- Everything that can be clicked or hovered can also be reached and used with the keyboard.
- Every focusable element has a visible focus style. Never `outline: none` without a replacement.
- On a route change, move focus to the new page (its `<h1>` or the `<main>`), so keyboard and screen reader users don't stay on the old link. The element script focuses still shows a focus ring: an inset one for the `<main>` (`fx.focus-ring(-2px)`, so the viewport doesn't clip it).
- Nuxt's `<NuxtRouteAnnouncer>` announces the new page title to screen readers on a route change; its docs describe no focus move. Use both: the announcer says the page changed, the focus move sets where keyboard users continue. Check with a screen reader that the change isn't announced twice.
- A dialog traps focus while open and returns focus to the element that opened it.
- A sticky header must not hide the focused element (2.4.11 Focus Not Obscured). Use `scroll-padding-top`.
- A carousel or anything draggable also works with single taps or clicks, such as prev/next buttons (2.5.7 Dragging Movements).

## Forms

- Every control has a label: a `<label for>` or a wrapping `<label>`. A placeholder is not a label.
- An error is tied to its field with `aria-describedby`, set only while the error exists.
- Messages are announced with a live region that is always in the DOM: only its text changes (a `v-if` on it can make screen readers miss the message). Errors use `role="alert"`; status messages (success, loading) use `role="status"`. Focus may also move to the first invalid field.
- Ids come from `useId()`, never hard-coded.
- Use the input `type` and `autocomplete` that match the data (`type="email"`, `autocomplete="email"`).

```vue
<script lang="ts" setup>
const emailId = useId();
const errorId = useId();
const email = ref('');
const hasError = ref(false);
</script>


<template>
<div class="c-form-email">
  <label :for="emailId">
    {{ $t('form.email') }}
  </label>
  <input
    type="email"
    :id="emailId"
    v-model="email"
    autocomplete="email"
    :aria-invalid="hasError"
    :aria-describedby="hasError ? errorId : undefined"
  />
  <p :id="errorId" role="alert">
    {{ hasError ? $t('form.email-error') : '' }}
  </p>
</div>
</template>
```

## Images and text

- Images get meaningful `alt` text. Decorative ones get `alt=""`.
- Text split into pieces for animation (per letter or word) has a visually hidden element with the full text, and the split spans are `aria-hidden`. Keep real spaces between the pieces. Don't rely on `aria-label` on a heading; real text is more robust.
- When the split text holds links, the hidden copy is the one for screen readers and the keyboard, and the split copy stays clickable for the mouse: don't make it `inert`. Give every focusable element in the split copy `tabindex="-1"`, so nothing focusable sits inside `aria-hidden` and no link is a tab stop twice. When a link in the hidden copy gets keyboard focus, show the focus ring on its twin in the split copy, so the keyboard user sees where they are. The boilerplate's `useSplitCopy` does this for the text reveal components.

```vue
<h2 v-if="title?.length">
  <span class="visually-hidden">
    {{ title }}
  </span>
  <template v-for="(word, i) in title.split(' ')" :key="i">
    <template v-if="i">
      {{ ' ' }}
    </template>
    <span aria-hidden="true">
      {{ word }}
    </span>
  </template>
</h2>
```

`.visually-hidden` is the global utility class (the boilerplate's `index.scss` applies `fx.visually-hidden` to it); add it where the project lacks it.

- Text contrast is at least 4.5:1; 3:1 for large text and for UI parts such as borders and icons.
- Never rely on color alone: an error or a state also has text, an icon or a shape.
- Touch and click targets are at least 24×24 CSS px, or have enough spacing around them (2.5.8 Target Size). Inline text links are exempt.
- Never block zoom: no `user-scalable=no`, no `maximum-scale` in the viewport meta.

## Motion

- Content that moves or auto-plays for more than 5 seconds can be paused, stopped or hidden.
- Reduced motion (`prefers-reduced-motion`): SKILL.md, Always.
