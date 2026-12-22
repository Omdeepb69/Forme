<script lang="ts">
  let { value = $bindable(), hint, label, type = 'text' }: { value: string; hint: string; label: string; type?: 'text' | 'time' } = $props();
</script>

<label class="blank" class:filled={!!value}>
  <span aria-hidden="true">{type === 'time' ? value || hint : value || hint}</span>
  <input {type} bind:value aria-label={label} placeholder={type === 'text' ? hint : undefined} maxlength={type === 'text' ? 70 : undefined} autocomplete="off" enterkeyhint="done" onkeydown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} onclick={(e) => { if (type === 'time') try { e.currentTarget.showPicker(); } catch { /* the field still opens by itself */ } }} />
</label>

<style>
  .blank { position: relative; display: inline-block; max-width: 100%; min-width: 2.2em; vertical-align: baseline; box-shadow: inset 0 -1.5px 0 var(--faint); padding: 3px 2px 0; margin: 0 1px; line-height: 1.35; }
  .blank:focus-within { box-shadow: inset 0 -2px 0 currentColor; }
  span { display: block; white-space: pre-wrap; overflow-wrap: anywhere; opacity: .56; }
  .filled span { opacity: 1; }
  input { position: absolute; inset: 0; width: 100%; height: 100%; padding: 3px 2px 0; opacity: 0; }
  .blank:focus-within input[type=text] { opacity: 1; }
  .blank:focus-within input[type=text] ~ span, .blank:focus-within:has(input[type=text]) span { opacity: 0; }
</style>
