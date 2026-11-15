# Vue SFC

- Block order: `<script lang="ts" setup>`, `<template>`, then an optional `<style>` that only binds CSS variables with `v-bind()`. Styles live in `assets/scss/` and the first line of the script imports them (scss.md).
- Blank lines in `<script>`: two between script groups, one between blocks within a group.
- Script groups in order: imports; local helper arrows; `defineEmits`, `defineProps`, template refs, state, `computed`; `watch` and lifecycle hooks; `defineExpose` last.
- Type props and emits with generics, never runtime objects: `defineEmits<{ 'on-create': [trigger: ScrollTrigger] }>()`.
- Simple props are an inline literal; complex or discriminated props go to `types/components/<name>.ts` as `<Component>Props`.
- Prop defaults use `withDefaults`.
- Template refs: `useTemplateRef<HTMLElement>('root')` with `ref="root"` on the main element.
- Non-reactive handles (GSAP timelines, observers) are plain `let`, not `ref`.
- Class bindings use object syntax with `is-*` keys; move non-trivial ones to a `computed`.
- A component's root element carries its `c-` class (named after its path, see scss.md), never `p-`; a page's root carries its `p-` class.
- When attributes don't fit on one line, `class` stays on the tag's opening line and the rest go one per line.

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


## Client-only content

- Icons are always `<AppIcon name="i:…">` (`components/app-icon.vue`), never `<Icon>` (`@nuxt/icon`) directly: server-rendered icons cause hydration mismatches and flashes. `AppIcon` renders `<Icon>` on the client only, through `<ClientOnly fallback-tag="span">`; the server renders an empty `<span>` sized like the icon, with the same attrs.
- To make another component client-only where phrasing content is expected (inside a `<button>`, an `<a>`, text), wrap it in `<ClientOnly fallback-tag="span">` with a placeholder of the same size, not in a `.client.vue` file: on Nuxt 4 a `.client.vue` component renders an empty `<div>` on the server (invalid there) and shifts the layout. `.client.ts` plugins and composables are a different case (SKILL.md, Structure and naming): they render no markup.
- Inline SVG: keep every attribute value, such as a path's `d`, on one line. A multi-line value gets `\r\n` on Windows checkouts with `core.autocrlf`, the browser normalizes it to `\n` when parsing the SSR HTML, and Vue reports a hydration mismatch.


## Page data

- A page's data is fetched in the page's route middleware, declared in `definePageMeta`, never in the page's setup (no `useFetch` or `useAsyncData` there).
- The composable that fetches the data exposes the shared state and an async `fetch(isForced?: boolean)`; the page reads the state from it.
- Data is not fetched again when navigating back to the page, only on a full reload: `fetch` returns early once the state was fetched. `undefined` means not fetched yet and `null` means fetched with no document, so check `!== undefined`, never truthiness, or an empty result is fetched again. Pass `isForced` to force it.

`composables/page-home.ts`:

```ts
/**
 * Home page data, shared by the page's middleware and the page.
 * @returns The `data` state and `fetch`
 */
export const usePageHome = () =>
{
  const data = useState<PageHomeData | null | undefined>('page-home');


  const fetch = async (isForced?: boolean) =>
  {
    if (data.value !== undefined && !isForced) return;
    data.value = await $fetch<PageHomeData>('/api/page-home');
  };


  return {
    data,
    fetch,
  };
};
```

`pages/index.vue`:

```vue
<script lang="ts" setup>
definePageMeta({
  middleware: () => usePageHome().fetch(),
});


const { data } = usePageHome();
</script>
```
