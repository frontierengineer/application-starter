import type { SurfaceRegistration } from '../application';

export const registration = {
  panels: {
    main: {
      async mount(context) {
        const heading = document.createElement('h1');
        document.body.style.padding = 'var(--frontier-space-4)';
        document.body.append(heading);
        const show = async (): Promise<void> => {
          const greeting = await context.methods.call<{ text: string }>(context.applicationId, 'greeting', {});
          heading.textContent = greeting.ok ? greeting.value.text : greeting.message;
          // Just after a reload the host part may still be starting, so it is asked again.
          if (!greeting.ok && greeting.unavailable) setTimeout(show, 1_000);
        };
        // What is kept while a connection is down is not told, so a watch lost that way is opened and read again.
        const watch = (): void => context.store.watch('greeting', show).onLost?.((lost) => {
          if (lost.retriable) setTimeout(() => { watch(); void show(); }, 2_000);
        });
        watch();
        await show();
      },
    },
  },
  actions: {
    'say-hello': {
      async run(context) {
        const kept = await context.store.putString({ key: 'greeting', value: context.translate('greeting.again') });
        if (!kept.ok) return kept;
        const opened = await context.panels.open('main', { key: 'greeting' });
        if (!opened.ok && !opened.unavailable) return opened;
      },
    },
  },
} satisfies SurfaceRegistration;
