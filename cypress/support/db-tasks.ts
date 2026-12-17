/// <reference types="cypress" />

/**
 * Database tasks for Cypress integration tests (used with cy.task).
 *
 * These run in Node, outside the browser, and talk to the same SQLite database as the API
 * (the DATABASE_URL in packages/api/.env), so a test can check what actually ended up in the User table
 * and can move a lockout time into the past without waiting 10 minutes.
 *
 * Prisma is loaded the first time a task is used, so Cypress still starts for the other tests
 * even if the Prisma client has not been generated.
 *
 * Author: (generated with AI)
 */

import path from 'path'
import type {PrismaClient} from '../../packages/api/src/prisma/client'

let client: PrismaClient | undefined

async function prisma() {
  if (!client) {
    const {config} = await import('dotenv')
    config({path: path.resolve(__dirname, '../../packages/api/.env')})

    const {PrismaClient} = await import('../../packages/api/src/prisma/client')
    client = new PrismaClient()
  }
  return client
}

export function registerDbTasks(on: Cypress.PluginEvents) {
  on('task', {
    // number of rows in the User table
    'db:countUsers': async () => (await prisma()).user.count(),

    // the whole User row (including the password hash) or null if there is no such user
    'db:findUser': async (username: string) => (await prisma()).user.findUnique({where: {username}}),

    // pretends the account's last failed login was this many minutes ago
    'db:setLastFail': async ({username, minutesAgo}: {username: string; minutesAgo: number}) => {
      await (await prisma()).user.update({
        where: {username},
        data: {loginLastFail: new Date(Date.now() - minutesAgo * 60 * 1000)}
      })
      return true
    }
  })
}
