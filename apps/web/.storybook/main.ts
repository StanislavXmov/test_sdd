import type { StorybookConfig } from '@storybook/react-vite'

export default {
  framework: '@storybook/react-vite',
  viteFinal(config) {
    // The catalog uses GRID controls without building the API contracts.
    if (config.optimizeDeps?.include) {
      config.optimizeDeps.include = config.optimizeDeps.include.filter(name => name !== '@rooms/contracts')
    }
    config.plugins = config.plugins?.filter(plugin =>
      !(plugin && 'name' in plugin && [
        'production-isolation', 'rooms-local-https', 'tanstack:router-generator',
      ].includes(plugin.name)))
    return config
  },
  stories: ['../src/catalog/*.stories.tsx'],
  core: { disableTelemetry: true },
} satisfies StorybookConfig
