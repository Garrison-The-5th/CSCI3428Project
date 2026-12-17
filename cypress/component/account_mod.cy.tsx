/// <reference types="cypress" />

/**
 * [MT-B] Component test: user accounts (api/controllers/users.ts)
 *
 * Requirements covered: REQ-UA-001 to REQ-UA-006
 *
 * Driver: sends account requests as the admin straight to the running API and checks the saved accounts
 * by reading the account list back from the database through the API. Covers creating, logging in with,
 * modifying and deleting accounts, plus rejecting invalid usernames and passwords that are too long.
 *
 * Needs: the API running (npm run dev) on a database seeded with the default admin account.
 * Every test creates its own throwaway accounts and they are deleted afterwards.
 *
 * Run alone:
 *   npx cypress run --component --spec cypress/component/account_mod.cy.tsx
 *
 * Optional settings: CYPRESS_API_URL, CYPRESS_ADMIN_USERNAME, CYPRESS_ADMIN_PASSWORD
 *
 * Author: Hunter Turner, AI assisted
 */

// makes this file a module so its constants don't clash with other spec files
export {}

const API = Cypress.env('API_URL') ?? 'http://localhost:5050'
const ADMIN_USERNAME = Cypress.env('ADMIN_USERNAME') ?? 'admin'
const ADMIN_PASSWORD = Cypress.env('ADMIN_PASSWORD') ?? 'admin'

const PASSWORD = 'CorrectHorse1'
const MAX_PASSWORD_LENGTH = 72 // the <max length> in REQ-UA-003
const SAVE_TIME_LIMIT_MS = 5000 // REQ-UA-005

type ListedUser = {id: string; username: string; name: string; role: string}

let adminToken = ''
const createdIds: string[] = []

const adminHeaders = () => ({Authorization: `Bearer ${adminToken}`})
const uniqueName = (prefix: string) => `${prefix}_${Date.now()}_${Math.floor(Math.random() * 1e6)}`

const login = (username: string, password: string) =>
  cy.request({method: 'POST', url: `${API}/api/auth`, body: {username, password}, failOnStatusCode: false})

// every account currently in the database
const listUsers = () =>
  cy
    .request({url: `${API}/api/users`, headers: adminHeaders()})
    .then(res => res.body.users as ListedUser[])

// creates an account, remembering it so it is cleaned up after the test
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

describe('[MT-B] User accounts', () => {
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

  describe('[Create] REQ-UA-001', () => {
    it('adds exactly one account to the database and saves its details', () => {
      const username = uniqueName('acct')

      listUsers().then(before => {
        createUser({username, name: 'Created User', password: PASSWORD}).then(res => {
          expect(res.status).to.equal(201)
          expect(res.body.user).to.include({username, name: 'Created User', role: 'TRUSTED'})
          expect(res.body.user).not.to.have.property('password')
        })

        listUsers().then(after => {
          expect(after).to.have.length(before.length + 1)
          const saved = after.find(user => user.username === username)
          expect(saved, 'saved account').to.exist
          expect(saved).to.include({name: 'Created User', role: 'TRUSTED'})
        })
      })
    })

    it('accepts a password of exactly the maximum length', () => {
      const username = uniqueName('maxpw')
      const password = 'a'.repeat(MAX_PASSWORD_LENGTH)

      createUser({username, name: 'Max Password', password}).its('status').should('equal', 201)
      login(username, password).its('status').should('equal', 200)
    })
  })

  describe('[Login] a newly created account', () => {
    it('can log in with its password and the token works', () => {
      const username = uniqueName('login')

      createUser({username, name: 'Login User', password: PASSWORD})
      login(username, PASSWORD).then(res => {
        expect(res.status).to.equal(200)
        expect(res.body).to.have.property('token')

        cy.request({url: `${API}/api/users/me`, headers: {Authorization: `Bearer ${res.body.token}`}}).then(me => {
          expect(me.body.user.username).to.equal(username)
        })
      })
    })

    it('cannot log in with a different password', () => {
      const username = uniqueName('login')

      createUser({username, name: 'Login User', password: PASSWORD})
      login(username, 'not-the-password').its('status').should('equal', 401)
    })
  })

  describe('[Modify] REQ-UA-005', () => {
    it('saves a new name and username within 5 seconds', () => {
      const oldUsername = uniqueName('before')
      const newUsername = uniqueName('after')

      createUser({username: oldUsername, name: 'Before', password: PASSWORD}).then(created => {
        const id = created.body.user.id as string
        const started = Date.now()

        updateUser(id, {username: newUsername, name: 'After'}).its('status').should('equal', 200)

        listUsers().then(users => {
          expect(Date.now() - started, 'milliseconds until the change could be read back').to.be.lessThan(
            SAVE_TIME_LIMIT_MS
          )
          const saved = users.find(user => user.id === id)
          expect(saved).to.include({username: newUsername, name: 'After'})
          expect(users.some(user => user.username === oldUsername)).to.equal(false)
        })

        // the account now signs in under its new username only
        login(oldUsername, PASSWORD).its('status').should('equal', 401)
        login(newUsername, PASSWORD).its('status').should('equal', 200)
      })
    })

    it('saves a new password: the old one stops working and the new one works', () => {
      const username = uniqueName('newpw')
      const newPassword = 'AnotherPassword2'

      createUser({username, name: 'New Password', password: PASSWORD}).then(created => {
        updateUser(created.body.user.id, {password: newPassword}).its('status').should('equal', 200)

        login(username, PASSWORD).its('status').should('equal', 401)
        login(username, newPassword).its('status').should('equal', 200)
      })
    })
  })

  describe('[Delete] REQ-UA-006', () => {
    it('removes the account from the database and rejects any later login', () => {
      const username = uniqueName('delete')

      createUser({username, name: 'Delete Me', password: PASSWORD}).then(created => {
        const id = created.body.user.id as string

        login(username, PASSWORD).then(res => {
          expect(res.status, 'login before delete').to.equal(200)
          const token = res.body.token as string

          cy.request({method: 'DELETE', url: `${API}/api/users/${id}`, headers: adminHeaders()})
            .its('status')
            .should('equal', 204)

          listUsers().then(users => {
            expect(users.some(user => user.id === id)).to.equal(false)
          })

          // a new login is rejected, and so is the token the account already had
          login(username, PASSWORD).its('status').should('equal', 401)
          cy.request({url: `${API}/api/users/me`, headers: {Authorization: `Bearer ${token}`}, failOnStatusCode: false})
            .its('status')
            .should('equal', 401)
        })
      })
    })
  })

  describe('[Username] REQ-UA-002: invalid characters', () => {
    const invalidUsernames = ['bad user', 'bad/user', 'bad\\user', 'bad"user', "bad'user", 'bad<user>', 'bad!user', 'usér']

    invalidUsernames.forEach(username => {
      it(`rejects ${JSON.stringify(username)} and adds 0 accounts`, () => {
        listUsers().then(before => {
          createUser({username, name: 'Invalid Username', password: PASSWORD}).then(res => {
            expect(res.status).to.equal(400)
            expect(res.body.error).to.be.a('string').and.not.be.empty
          })

          listUsers().then(after => {
            expect(after).to.have.length(before.length)
            expect(after.some(user => user.username === username)).to.equal(false)
          })
        })
      })
    })
  })

  describe('[Password] REQ-UA-003: longer than the maximum', () => {
    it(`rejects a ${MAX_PASSWORD_LENGTH + 1} character password and adds 0 accounts`, () => {
      const username = uniqueName('longpw')

      listUsers().then(before => {
        createUser({username, name: 'Long Password', password: 'a'.repeat(MAX_PASSWORD_LENGTH + 1)}).then(res => {
          expect(res.status).to.equal(400)
          expect(res.body.error).to.be.a('string').and.not.be.empty
        })

        listUsers().then(after => {
          expect(after).to.have.length(before.length)
          expect(after.some(user => user.username === username)).to.equal(false)
        })
      })
    })
  })

  describe('[Duplicate] REQ-UA-004: username already exists', () => {
    it('adds 0 accounts and says the username already exists', () => {
      const username = uniqueName('dupe')

      createUser({username, name: 'First', password: PASSWORD})

      listUsers().then(before => {
        createUser({username, name: 'Second', password: PASSWORD}).then(res => {
          expect(res.status).to.equal(409)
          expect(res.body.error).to.equal(`The username "${username}" already exists`)
        })

        listUsers().then(after => {
          expect(after).to.have.length(before.length)
          expect(after.filter(user => user.username === username)).to.have.length(1)
        })
      })
    })
  })
})
