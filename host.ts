import type { HostRegistration } from '../application';

export const registration = {
  methods: {
    greeting: {
      async call(context) {
        const kept = await context.store.getString('greeting');
        if (!kept.ok) return kept;
        return { text: kept.value ?? context.translate('greeting.first') };
      },
    },
  },
  setupCheck: {
    async check() {
      return { ready: true };
    },
  },
} satisfies HostRegistration;
