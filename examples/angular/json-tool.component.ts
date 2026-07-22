import { Component, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { format, safeParse } from '@devnexus/json-formatter';

@Component({
  selector: 'app-json-tool',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="grid">
      <textarea [(ngModel)]="text" rows="12"></textarea>
      @if (result().ok) {
        <pre>{{ result().output }}</pre>
      } @else {
        <div class="error">
          <strong>{{ result().error?.code }} at {{ result().error?.line }}:{{ result().error?.column }}</strong>
          <pre>{{ result().error?.codeFrame }}</pre>
          <em>{{ result().error?.suggestion }}</em>
        </div>
      }
    </div>
  `,
  styles: [`.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; } .error { color: crimson; }`],
})
export class JsonToolComponent {
  text = signal('{ "b": 1, "a": [2,3] }');

  result = computed(() => {
    const parsed = safeParse(this.text());
    return parsed.ok
      ? { ok: true, output: format(parsed.value, { indent: 2, sortKeys: true }), error: null }
      : { ok: false, output: '', error: parsed.error };
  });
}
