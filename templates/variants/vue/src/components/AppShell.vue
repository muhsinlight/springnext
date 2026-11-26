<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { drawSpring } from '../lib/draw-spring';

defineProps<{ wide?: boolean }>();
const canvas = ref<HTMLCanvasElement | null>(null);

onMounted(() => {
  if (canvas.value) drawSpring(canvas.value);
});
</script>

<template>
  <main :class="wide ? 'shell shell-wide' : 'shell'">
    <aside class="poster" aria-label="SpringNext">
      <div class="brand"><i aria-hidden="true">↗</i> SpringNext</div>
      <canvas ref="canvas" width="1000" height="840" aria-hidden="true" class="sculpture" />
      <div class="stack">Spring Boot <em>×</em> Vue</div>
    </aside>
    <section class="workspace">
      <div :class="wide ? 'panel panel-wide' : 'panel'">
        <slot />
      </div>
    </section>
  </main>
</template>
