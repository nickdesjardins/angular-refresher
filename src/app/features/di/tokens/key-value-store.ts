import { isPlatformBrowser } from '@angular/common';
import { DOCUMENT, inject, PLATFORM_ID, Service } from '@angular/core';

/**
 * A root service whose implementation is chosen when it is first injected.
 *
 * `@Service({ factory })` replaces the NgModule-era `{ provide, useFactory, deps }` provider: the
 * factory runs in an injection context, so it can `inject()` whatever it needs to decide.
 * Here: prerendering on the server gets this in-memory base class, the browser gets the
 * sessionStorage subclass. Consumers just `inject(KeyValueStore)` and never know which one it is.
 */
@Service({
  factory: () =>
    isPlatformBrowser(inject(PLATFORM_ID)) ? new SessionStorageStore() : new KeyValueStore(),
})
export class KeyValueStore {
  readonly implementation: string = 'KeyValueStore (in memory)';
  private readonly values = new Map<string, string>();

  read(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  write(key: string, value: string): void {
    this.values.set(key, value);
  }
}

/**
 * Browser implementation. sessionStorage is only touched inside read()/write(), which the demo
 * calls from click handlers. If storage is unavailable (blocked by privacy settings, quota full)
 * it quietly falls back to the in-memory behaviour of the base class.
 */
export class SessionStorageStore extends KeyValueStore {
  override readonly implementation = 'SessionStorageStore (sessionStorage)';
  // Created inside the factory above, so inject() is allowed in this field initializer.
  private readonly window = inject(DOCUMENT).defaultView;

  override read(key: string): string | null {
    try {
      return this.storage()?.getItem(key) ?? super.read(key);
    } catch {
      return super.read(key);
    }
  }

  override write(key: string, value: string): void {
    const storage = this.storage();
    try {
      if (storage) {
        storage.setItem(key, value);
        return;
      }
    } catch {
      // Fall through to memory.
    }
    super.write(key, value);
  }

  /** Even reading `window.sessionStorage` can throw when storage is blocked. */
  private storage(): Storage | null {
    try {
      return this.window?.sessionStorage ?? null;
    } catch {
      return null;
    }
  }
}
