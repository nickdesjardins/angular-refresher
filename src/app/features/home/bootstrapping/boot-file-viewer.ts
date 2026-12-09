import { Component, computed, signal } from '@angular/core';
import { CodeBlock } from '../../../shared/ui/code-block';
import { uniqueId } from '../../../shared/utils/unique-id';
import { RichText } from '../../../shared/ui/rich-text';
import { BOOT_FILES, BootSide } from './boot-files';

/**
 * Shows one of the real boot files at a time. Two groups of toggle buttons (browser / server)
 * select the file; the panel shows what it does, when it runs, and its code.
 */
@Component({
  selector: 'app-boot-file-viewer',
  imports: [CodeBlock, RichText],
  template: `
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
      @for (group of groups; track group.side) {
        <div role="group" [attr.aria-labelledby]="group.labelId">
          <p [id]="group.labelId" class="text-sm font-semibold text-slate-800">{{ group.label }}</p>
          <div class="mt-2 flex flex-wrap gap-2">
            @for (file of group.files; track file.id) {
              @let isSelected = file.id === selectedId();
              <button
                type="button"
                class="btn font-mono text-xs"
                [class.btn-primary]="isSelected"
                [class.btn-secondary]="!isSelected"
                [attr.aria-pressed]="isSelected"
                [attr.aria-controls]="panelId"
                (click)="selectedId.set(file.id)"
              >
                {{ file.path }}
              </button>
            }
          </div>
        </div>
      }
    </div>

    <div [id]="panelId" class="mt-5 space-y-3">
      <h4 class="font-mono text-base font-semibold break-all text-slate-900">{{ selected().path }}</h4>
      <dl class="grid grid-cols-1 gap-x-4 gap-y-1 text-sm sm:grid-cols-[8rem_minmax(0,1fr)]">
        <dt class="font-semibold text-slate-800">When it runs</dt>
        <dd class="text-slate-700">{{ selected().when }}</dd>
        <dt class="font-semibold text-slate-800">What it does</dt>
        <dd class="text-slate-700"><app-rich-text [text]="selected().role" /></dd>
      </dl>
      <app-code-block [code]="selected().code" [caption]="selected().path" language="ts" />
    </div>
  `,
  host: { class: 'block' },
})
export class BootFileViewer {
  protected readonly selectedId = signal(BOOT_FILES[0].id);
  protected readonly selected = computed(
    () => BOOT_FILES.find((file) => file.id === this.selectedId()) ?? BOOT_FILES[0],
  );

  protected readonly panelId = uniqueId('boot-file-panel');
  protected readonly groups: readonly {
    side: BootSide;
    label: string;
    labelId: string;
    files: typeof BOOT_FILES;
  }[] = [
    {
      side: 'browser',
      label: 'Browser entry and shared config',
      labelId: uniqueId('boot-files-browser'),
      files: BOOT_FILES.filter((file) => file.side === 'browser'),
    },
    {
      side: 'server',
      label: 'Server entry (prerender and SSR)',
      labelId: uniqueId('boot-files-server'),
      files: BOOT_FILES.filter((file) => file.side === 'server'),
    },
  ];
}
