/// <reference types="cypress" />

/**
 * [IT-2] Integration test: user account routes (api/controllers/users.ts) + User table in the database
 *
 * Requirements covered: REQ-UA-001 to REQ-UA-006
 *
 * Driver: sends account requests as the admin to the running API, then reads the User table directly
 * through cy.task (see cypress/support/db-tasks.ts) to check what was really saved.
 * Not included: the front-end, a production database and the word routes.
 *
 * Needs: the API running (npm run dev) on a database seeded with the default admin account, and the API and
 * Cypress using the same database file (the DATABASE_URL in packages/api/.env).
 * Every test creates its own throwaway accounts and they are deleted afterwards.
 *
 * Run alone:
 *   npx cypress run --e2e --spec cypress/e2e/UserAccountIntegration.cy.ts
 *
 * Optional settings: CYPRESS_API_URL, CYPRESS_ADMIN_USERNAME, CYPRESS_ADMIN_PASSWORD
 *
 * Author: (generated with AI)
 */

// makes this file a module so its constants don't clash with other spec files
export {}

const API = Cypress.env('API_URL') ?? 'http://localhost:5050'
const ADMIN_USERNAME = Cypress.env('ADMIN_USERNAME') ?? 'admin'
const ADMIN_PASSWORD = Cypress.env('ADMIN_PASSWORD') ?? 'admin'

const PASSWORD = 'CorrectHorse1'
const MAX_PASSWORD_LENGTH = 72

type DbUser = {
  id: string
  username: string
  name: string
  password: string
  role: string
  tokenVersion: number
}

let adminToken = ''
const createdIds: string[] = []

const adminHeaders = () => ({Authorization: `Bearer ${adminToken}`})
const uniqueName = (prefix: string) => `${prefix}_${Date.now()}_${Math.floor(Math.random() * 1e6)}`

const login = (username: string, password: string) =>
  cy.request({method: 'POST', url: `${API}/api/auth`, body: {username, password}, failOnStatusCode: false})

const createUser = (body: Record<string, unknown>) =>
  cy
    .request({method: 'POST', url: `${API}/api/users`, headers: adminHeaders(), body, failOnStatusCode: false})
    .then(res => {
      if (res.status === 201) {
        createdIds.push(res.body.user.id)
      }
      return res
    })

const updateUser = (id: string, body: Record<string, unknown>) =>
  cy.request({method: 'PATCH', url: `${API}/api/users/${id}`, headers: adminHeaders(), body, failOnStatusCode: false})

// straight from the database
const dbUser = (username: string) => cy.task<DbUser | null>('db:findUser', username)
const dbUserCount = () => cy.task<number>('db:countUsers')

describe('[IT-2] User account routes + User table', () => {
  before(() => {
    login(ADMIN_USERNAME, ADMIN_PASSWORD).then(res => {
      expect(res.status, 'admin login (is the API running and seeded?)').to.equal(200)
      adminToken = res.body.token
    })
  })

  afterEach(() => {
    createdIds.splice(0).forEach(id =>
      cy.request({method: 'DELETE', url: `${API}/api/users/${id}`, headers: adminHeaders(), failOnStatusCode: false})
    )
  })

  it('[Create] a valid new account adds one row to the User table', () => {
    const username = uniqueName('create')

    dbUserCount().then(before => {
      createUser({username, name: 'Created User', password: PASSWORD}).its('status').should('equal', 201)

      dbUserCount().then(after => expect(after).to.equal(before + 1))
      dbUser(username).then(row => {
        expect(row, 'new User row').not.to.equal(null)
        expect(row).to.include({username, name: 'Created User', role: 'TRUSTED'})
        // the password is stored as a bcrypt hash, never as the text that was typed
        expect(row!.password).not.to.equal(PASSWORD)
        expect(row!.password).to.match(/^\$2[aby]\$\d{2}\$/)
      })
    })
  })

  it('[Modify] a modified account is updated in the database and the old password stops working', () => {
    const oldUsername = uniqueName('before')
    const newUsername = uniqueName('after')
    const newPassword = 'AnotherPassword2'

    createUser({username: oldUsername, name: 'Before', password: PASSWORD}).then(created => {
      const id = created.body.user.id as string

      dbUser(oldUsername).then(before => {
        dbUserCount().then(countBefore => {
          updateUser(id, {username: newUsername, name: 'After', password: newPassword})
            .its('status')
            .should('equal', 200)

          // the same row was updated (same id), no new row was added
          dbUserCount().then(countAfter => expect(countAfter).to.equal(countBefore))
          dbUser(oldUsername).then(row => expect(row, 'row under the old username').to.equal(null))
          dbUser(newUsername).then(after => {
            expect(after, 'row under the new username').not.to.equal(null)
            expect(after).to.include({id, name: 'After'})
            expect(after!.password, 'password hash').not.to.equal(before!.password)
            expect(after!.password).to.match(/^\$2[aby]\$\d{2}\$/)
            expect(after!.tokenVersion, 'old sessions are signed out').to.equal(before!.tokenVersion + 1)
          })
        })
      })

      login(newUsername, PASSWORD).its('status').should('equal', 401) // old password
      login(newUsername, newPassword).its('status').should('equal', 200) // new password
    })
  })

  it('[Delete] a deleted account is removed from the database and can no longer log in', () => {
    const username = uniqueName('delete')

    createUser({username, name: 'Delete Me', password: PASSWORD}).then(created => {
      const id = created.body.user.id as string

      dbUser(username).then(row => expect(row, 'row before delete').not.to.equal(null))
      dbUserCount().then(before => {
        cy.request({method: 'DELETE', url: `${API}/api/users/${id}`, headers: adminHeaders()})
          .its('status')
          .should('equal', 204)

        dbUserCount().then(after => expect(after).to.equal(before - 1))
        dbUser(username).then(row => expect(row, 'row after delete').to.equal(null))
      })

      login(username, PASSWORD).its('status').should('equal', 401)
    })
  })

  describe('[Invalid] invalid input is rejected and adds nothing to the database', () => {
    const invalidRequests: {title: string; body: Record<string, unknown>}[] = [
      {title: 'a username with an invalid character', body: {username: 'bad user!', name: 'X', password: PASSWORD}},
      {title: 'a username that is too short', body: {username: 'ab', name: 'X', password: PASSWORD}},
      {
        title: `a password longer than ${MAX_PASSWORD_LENGTH} characters`,
        body: {username: 'valid_name', name: 'X', password: 'a'.repeat(MAX_PASSWORD_LENGTH + 1)}
      },
      {title: 'a password that is too short', body: {username: 'valid_name', name: 'X', password: 'short'}},
      {title: 'an empty name', body: {username: 'valid_name', name: '', password: PASSWORD}}
    ]

    invalidRequests.forEach(({title, body}) => {
      it(`rejects ${title}`, () => {
        // use a unique username so a leftover account can never hide a failure
        const username = body.username === 'valid_name' ? uniqueName('invalid') : (body.username as string)

        dbUserCount().then(before => {
          createUser({...body, username}).then(res => {
            expect(res.status).to.equal(400)
            expect(res.body.error).to.be.a('string').and.not.be.empty
          })

          dbUserCount().then(after => expect(after, 'User rows').to.equal(before))
          dbUser(username).then(row => expect(row, 'row for the rejected account').to.equal(null))
        })
      })
    })

    it('rejects a username that already exists and leaves the existing account alone', () => {
      const username = uniqueName('dupe')

      createUser({username, name: 'First', password: PASSWORD})

      dbUser(username).then(original => {
        dbUserCount().then(before => {
          createUser({username, name: 'Second', password: 'DifferentPassword3'}).then(res => {
            expect(res.status).to.equal(409)
            expect(res.body.error).to.equal(`The username "${username}" already exists`)
          })

          dbUserCount().then(after => expect(after).to.equal(before))
          dbUser(username).then(row => expect(row).to.deep.equal(original))
        })
      })
    })
  })
})
