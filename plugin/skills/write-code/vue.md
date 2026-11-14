# Vue SFC

- Block order: `<script lang="ts" setup>`, `<template>`, then an optional `<style>` that only binds CSS variables with `v-bind()` (see scss.md in this skill's folder). Component styles live in `assets/scss/components/` and are imported from the script tag.
- Blank lines in `<script>`: two between script groups, one between blocks within a group.
- Script groups in order: imports; local helper arrows; `defineEmits`, `defineProps`, template refs, state, `computed`; `watch` and lifecycle hooks; `defineExpose` last.
- Type props and emits with generics, never runtime objects: `defineEmits<{ 'on-create': [trigger: ScrollTrigger] }>()`.
- Simple props are an inline literal; complex or discriminated props go to `types/components/<name>.ts` as `<Component>Props`.
- Prop defaults use `withDefaults`: `withDefaults(defineProps<{ autoplay?: boolean }>(), { autoplay: true })`.
- Template refs: `useTemplateRef<HTMLElement>('root')` with `ref="root"` on the main element.
- Non-reactive handles (GSAP timelines, observers) are plain `let`, not `ref`.
- Class bindings use object syntax with `is-*` keys (state classes always carry the `is-` prefix); move non-trivial ones to a `computed`.
- A component's root element carries its `c-` class; a page's root carries its `p-` class.
- Return early with guards.
- Shared state comes from composables (SKILL.md, Composables).
- When attributes don't fit on one line, `class` stays on the tag's opening line and the rest go one per line.
- `v-if`, `v-else-if` and `v-else` are the last attribute, right after the event handlers.

`components/card/project.vue` (`<CardProject>`):

```vue
<script lang="ts" setup>
import '~/assets/scss/components/card/project.scss';


const toYear = (date: string) => new Date(date).getFullYear();


const emit = defineEmits<{
  'on-open': [slug: string]
}>();
withDefaults(defineProps<{
  slug: string
  title: string
  date: string
  cover?: string
  accent?: string
}>(), {
  accent: 'currentColor'
});
const { isMenuOpen } = useSiteState();
const root = useTemplateRef<HTMLElement>('root');
const isInView = ref(false);
const isLoaded = ref(false);
let observer: IntersectionObserver | undefined;

const classes = computed(() => ({
  'is-in-view': isInView.value,
  'is-loaded': isLoaded.value,
  'is-disabled': isMenuOpen.value,
}));


onMounted(() =>
{
  if (!root.value) return;
  observer = new IntersectionObserver(([entry]) =>
  {
    if (!entry?.isIntersecting) return;
    isInView.value = true;
    observer?.disconnect();
  });
  observer.observe(root.value);
});
onUnmounted(() => observer?.disconnect());
</script>


<template>
<article ref="root" class="c-card-project" :class="classes">
  <img class="cover"
    :src="cover"
    alt=""
    @load="isLoaded = true"
    v-if="cover"
  />
  <button class="link"
    type="button"
    @click="emit('on-open', slug)"
  >
    <h3 class="title">
      {{ title }}
    </h3>
    <span class="year">
      {{ toYear(date) }}
    </span>
  </button>
</article>
</template>


<style>
.c-card-project
{
  --accent: v-bind(accent);
}
</style>
```
