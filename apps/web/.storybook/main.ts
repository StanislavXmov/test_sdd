import type { StorybookConfig } from '@storybook/react-vite'

export default {
  framework: '@storybook/react-vite',
  viteFinal(config) {
    config.plugins = config.plugins?.filter(plugin =>
      !(plugin && 'name' in plugin && plugin.name === 'production-isolation'))
    return config
  },
  stories: ['../src/catalog/*.stories.tsx'],
  core: { disableTelemetry: true },
} satisfies StorybookConfig
