# Vue SFC

- Block order: `<script lang="ts" setup>`, `<template>`. Component styles live in `assets/scss/components/` and are imported from the script tag.
- Blank lines in `<script>`: two between script groups, one between blocks within a group.
- Script groups in order: imports; local helper arrows; `defineEmits`, `defineProps`, template refs, state, `computed`; `watch` and lifecycle hooks; `defineExpose` last.
- Type props and emits with generics, never runtime objects: `defineEmits<{ 'on-create': [trigger: ScrollTrigger] }>()`.
- Simple props are an inline literal; complex or discriminated props go to `types/components/<name>.ts` as `<Component>Props`.
- No `withDefaults`: apply defaults where the prop is read (`props.autoplay ?? true`).
- Template refs: `useTemplateRef<HTMLElement>('root')` with `ref="root"` on the main element.
- Non-reactive handles (GSAP timelines, observers) are plain `let`, not `ref`.
- Class bindings use object syntax with `is-*` keys (state classes always carry the `is-` prefix); move non-trivial ones to a `computed`.
- A component's root element carries its `c-` class; a page's root carries its `p-` class.
- Return early with guards.
- Shared state comes from composables, never module-level refs.
