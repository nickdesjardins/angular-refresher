import { TestBed } from '@angular/core/testing';
import { BootFileViewer } from './boot-file-viewer';
import { BOOT_FILES } from './boot-files';

describe('BootFileViewer', () => {
  it('shows one boot file at a time, following the pressed toggle button', async () => {
    const fixture = TestBed.createComponent(BootFileViewer);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const buttons = Array.from(el.querySelectorAll<HTMLButtonElement>('button[aria-pressed]'));
    const pressed = () => buttons.filter((button) => button.getAttribute('aria-pressed') === 'true');
    const heading = () => el.querySelector('h4')?.textContent?.trim();
    const code = () => el.querySelector('pre code')?.textContent ?? '';

    // Two labelled groups (browser / server) holding one button per file.
    expect(el.querySelectorAll('[role="group"][aria-labelledby]').length).toBe(2);
    expect(buttons.map((button) => button.textContent?.trim())).toEqual(BOOT_FILES.map((file) => file.path));
    expect(pressed().map((button) => button.textContent?.trim())).toEqual(['src/main.ts']);
    expect(heading()).toBe('src/main.ts');
    expect(code()).toContain('bootstrapApplication(App, appConfig)');

    const serverConfig = buttons.find((button) => button.textContent?.trim() === 'src/app/app.config.server.ts');
    serverConfig?.click();
    await fixture.whenStable();

    expect(pressed()).toEqual([serverConfig]);
    expect(heading()).toBe('src/app/app.config.server.ts');
    expect(code()).toContain('mergeApplicationConfig(appConfig, serverConfig)');
  });
});
