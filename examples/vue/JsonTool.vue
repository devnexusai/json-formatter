<script setup lang="ts">
import { computed, ref } from 'vue';
import { format, safeParse } from '@devnexus/json-formatter';

const text = ref('{ "b": 1, "a": [2,3] }');

const result = computed(() => {
  const parsed = safeParse(text.value);
  if (!parsed.ok) return { ok: false as const, error: parsed.error };
  return { ok: true as const, output: format(parsed.value, { indent: 2, sortKeys: true }) };
});
</script>

<template>
  <div class="grid">
    <textarea v-model="text" rows="12" />
    <div v-if="result.ok"><pre>{{ result.output }}</pre></div>
    <div v-else class="error">
      <strong>{{ result.error.code }} at {{ result.error.line }}:{{ result.error.column }}</strong>
      <pre>{{ result.error.codeFrame }}</pre>
      <em>{{ result.error.suggestion }}</em>
    </div>
  </div>
</template>

<style scoped>
.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.error { color: crimson; }
</style>
