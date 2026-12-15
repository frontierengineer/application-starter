import type { SurfaceRegistration } from '../application';

export const registration = {
  panels: {
    main: {
      async mount(context) {
        const heading = document.createElement('h1');
        document.body.append(heading);
        const greeting = await context.methods.call<{ text: string }>(context.applicationId, 'greeting', {});
        heading.textContent = greeting.ok ? greeting.value.text : greeting.message;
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
