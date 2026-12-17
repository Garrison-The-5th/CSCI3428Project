import path from 'path'
import react from '@vitejs/plugin-react'
import {defineConfig} from 'cypress'
import {registerDbTasks} from './cypress/support/db-tasks'

export default defineConfig({
  e2e: {
    setupNodeEvents(on, config) {
      // database tasks for the integration tests (cy.task)
      registerDbTasks(on)
    }
  },

  component: {
    setupNodeEvents(on) {
      registerDbTasks(on)
    },
    devServer: {
      framework: 'react',
      bundler: 'vite',
      viteConfig: {
        root: path.resolve(__dirname, 'packages/front-end'),
        resolve: {
          alias: {
            '@': path.resolve(__dirname, 'packages/front-end/src')
          }
        },
        plugins: [react({})]
      }
    }
  }
})
