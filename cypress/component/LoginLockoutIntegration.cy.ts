/// <reference types="cypress" />

/**
 * [MT-A] Component test: login lockout (api/controllers/auth.ts)
 * [IT-1] Integration test: login route + User table in the database (second describe block below)
 *
 * Requirements covered: REQ-LL-001 to REQ-LL-005
 *
 * Driver: sends login requests straight to the running API. Every one of the 8 ways to make 3 login
 * attempts (each valid or invalid, written V or I below) is run on its own freshly created account,
 * followed by a 4th valid login. The 4th login must succeed every time except after III (3 invalid attempts).
 *
 * Needs: the API running (npm run dev) on a database seeded with the default admin account.
 * IT-1 also reads the database directly through cy.task (see cypress/support/db-tasks.ts), so the API and Cypress
 * must use the same database file (the DATABASE_URL in packages/api/.env).
 * Every test creates its own throwaway account, so failed logins never touch the admin account.
 * The throwaway accounts are deleted afterwards.
 *
 * Run alone:
 *   npx cypress run --component --spec cypress/component/LoginLockoutIntegration.cy.ts
 *
 * Optional settings: CYPRESS_API_URL, CYPRESS_ADMIN_USERNAME, CYPRESS_ADMIN_PASSWORD
 *
 * Author: Hunter Turner
 */

// makes this file a module so its constants don't clash with other spec files
export {}

const API = Cypress.env('API_URL') ?? 'http://localhost:5050'
const ADMIN_USERNAME = Cypress.env('ADMIN_USERNAME') ?? 'admin'
const ADMIN_PASSWORD = Cypress.env('ADMIN_PASSWORD') ?? 'admin'

const PASSWORD = 'CorrectHorse1'
const WRONG_PASSWORD = 'definitely-wrong-password'
const ATTEMPTS_BEFORE_LOCK = 3

let adminToken = ''
const createdIds: string[] = []

const adminHeaders = () => ({Authorization: `Bearer ${adminToken}`})

const login = (username: string, password: string) =>
  cy.request({method: 'POST', url: `${API}/api/auth`, body: {username, password}, failOnStatusCode: false})

// Creates a throwaway account for one test and returns its username
const createTestUser = () => {
  const username = `lock_${Date.now()}_${Math.floor(Math.random() * 1e6)}`
  return cy
    .request({
      method: 'POST',
      url: `${API}/api/users`,
      headers: adminHeaders(),
      body: {username, name: 'Lockout Test', password: PASSWORD}
    })
    .then(res => {
      expect(res.status, 'create test account').to.equal(201)
      createdIds.push(res.body.user.id)
      return username
    })
}

// Every way to make 3 attempts:
// true = valid password
// false = invalid password
const combinations: boolean[][] = Array.from({length: 2 ** ATTEMPTS_BEFORE_LOCK}, (_, n) =>
  Array.from({length: ATTEMPTS_BEFORE_LOCK}, (_, position) => Boolean((n >> (ATTEMPTS_BEFORE_LOCK - 1 - position)) & 1))
)
const label = (combination: boolean[]) => combination.map(valid => (valid ? 'V' : 'I')).join('')

const expectLoginSucceeded = (res: Cypress.Response<any>) => {
  expect(res.status).to.equal(200)
  expect(res.body).to.have.property('token')
}

const expectLoginRejected = (res: Cypress.Response<any>, status: number) => {
  expect(res.status).to.equal(status)
  expect(res.body).not.to.have.property('token')
  // REQ-LL-004: the response says the login failed
  expect(res.body.error).to.be.a('string').and.match(/invalid|fail/i)
}

describe('[MT-A] Login lockout', () => {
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

  describe('[Combinations] [Final login] 3 attempts, then a valid 4th login', () => {
    combinations.forEach(combination => {
      const locked = combination.every(valid => !valid)

      it(`${label(combination)} then a valid login ${locked ? 'is rejected (locked)' : 'succeeds'}`, () => {
        createTestUser().then(username => {
          // the 3 attempts: valid ones succeed and invalid ones fail, never locked yet
          combination.forEach(valid => {
            login(username, valid ? PASSWORD : WRONG_PASSWORD).then(res => {
              if (valid) {
                expectLoginSucceeded(res)
              } else {
                expectLoginRejected(res, 401)
              }
            })
          })

          // The 4th attempt, always with the valid password
          login(username, PASSWORD).then(res => {
            if (locked) {
              expectLoginRejected(res, 429)
            } else {
              expectLoginSucceeded(res)
            }
          })
        })
      })
    })
  })

  describe('[Lock] after 3 invalid attempts', () => {
    it('rejects a login with valid credentials and says the login failed', () => {
      createTestUser().then(username => {
        for (let i = 0; i < ATTEMPTS_BEFORE_LOCK; i++) {
          login(username, WRONG_PASSWORD).then(res => expectLoginRejected(res, 401))
        }
        login(username, PASSWORD).then(res => expectLoginRejected(res, 429))
      })
    })

    it('does not lock the account after only 2 invalid attempts', () => {
      createTestUser().then(username => {
        login(username, WRONG_PASSWORD).then(res => expectLoginRejected(res, 401))
        login(username, WRONG_PASSWORD).then(res => expectLoginRejected(res, 401))
        login(username, PASSWORD).then(res => expectLoginSucceeded(res))
      })
    })

    it('starts counting again from 0 after a successful login', () => {
      createTestUser().then(username => {
        // 2 invalid + valid + 2 invalid is never 3 invalid in a row, so the account must stay open
        login(username, WRONG_PASSWORD).then(res => expectLoginRejected(res, 401))
        login(username, WRONG_PASSWORD).then(res => expectLoginRejected(res, 401))
        login(username, PASSWORD).then(res => expectLoginSucceeded(res))
        login(username, WRONG_PASSWORD).then(res => expectLoginRejected(res, 401))
        login(username, WRONG_PASSWORD).then(res => expectLoginRejected(res, 401))
        login(username, PASSWORD).then(res => expectLoginSucceeded(res))
      })
    })
  })

  describe('[Brute force] guessing a locked account', () => {
    it('never produces a successful login, even when the right password is among the guesses', () => {
      createTestUser().then(username => {
        for (let i = 0; i < ATTEMPTS_BEFORE_LOCK; i++) {
          login(username, WRONG_PASSWORD).then(res => expectLoginRejected(res, 401))
        }

        // 20 more attempts: wrong guesses with the correct password mixed in every 4th attempt
        for (let i = 0; i < 20; i++) {
          const guess = i % 4 === 3 ? PASSWORD : `guess-${i}`
          login(username, guess).then(res => expectLoginRejected(res, 429))
        }
      })
    })
  })
})

// ---------------------------------------------------------------------------------------------
// [IT-1] Integration test: login route (controllers/auth.ts) + User table (prisma)
//
// Same requests as above, but this time the User row is read straight from the database after each step,
// so it checks that the lockout state is really stored, not just that the responses look right.
// ---------------------------------------------------------------------------------------------

type DbUser = {
  id: string
  username: string
  password: string
  loginFailCount: number
  loginLastFail: string | null
  updatedAt: string
}

const dbUser = (username: string) => cy.task<DbUser | null>('db:findUser', username)
const setLastFail = (username: string, minutesAgo: number) => cy.task('db:setLastFail', {username, minutesAgo})

const expectFailCountInDatabase = (username: string, count: number) =>
  dbUser(username).then(row => {
    expect(row, 'User row').not.to.equal(null)
    expect(row!.loginFailCount, 'failed login count in the database').to.equal(count)
  })

describe('[IT-1] Login route + User table', () => {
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

  it('[Count] each invalid login adds 1 to the failed login count in the database', () => {
    createTestUser().then(username => {
      expectFailCountInDatabase(username, 0)

      for (let attempt = 1; attempt <= ATTEMPTS_BEFORE_LOCK; attempt++) {
        login(username, WRONG_PASSWORD).its('status').should('equal', 401)
        expectFailCountInDatabase(username, attempt)
      }
    })
  })

  it('[Lock] a valid 4th login after 3 invalid logins is rejected and the database is unchanged', () => {
    createTestUser().then(username => {
      for (let i = 0; i < ATTEMPTS_BEFORE_LOCK; i++) {
        login(username, WRONG_PASSWORD).its('status').should('equal', 401)
      }

      dbUser(username).then(lockedRow => {
        expect(lockedRow!.loginFailCount).to.equal(ATTEMPTS_BEFORE_LOCK)

        login(username, PASSWORD).its('status').should('equal', 429)

        // the whole row is identical: nothing was reset, extended or rewritten by the rejected login
        dbUser(username).then(rowAfter => {
          expect(rowAfter).to.deep.equal(lockedRow)
        })
      })
    })
  })

  it('[Reset] a valid login before 3 invalid logins succeeds and sets the failed login count back to 0', () => {
    createTestUser().then(username => {
      login(username, WRONG_PASSWORD).its('status').should('equal', 401)
      login(username, WRONG_PASSWORD).its('status').should('equal', 401)
      expectFailCountInDatabase(username, 2)

      login(username, PASSWORD).its('status').should('equal', 200)

      expectFailCountInDatabase(username, 0)
      dbUser(username).then(row => expect(row!.loginLastFail).to.equal(null))
    })
  })

  it('[Expiry] after the 10 minute lock time passes, a valid login succeeds', () => {
    createTestUser().then(username => {
      for (let i = 0; i < ATTEMPTS_BEFORE_LOCK; i++) {
        login(username, WRONG_PASSWORD).its('status').should('equal', 401)
      }
      login(username, PASSWORD).its('status').should('equal', 429)

      // 9 minutes after the last failure the account is still locked
      setLastFail(username, 9)
      login(username, PASSWORD).its('status').should('equal', 429)

      // 11 minutes after the last failure the lock has expired
      setLastFail(username, 11)
      login(username, PASSWORD).then(res => expectLoginSucceeded(res))
      expectFailCountInDatabase(username, 0)
    })
  })
})
