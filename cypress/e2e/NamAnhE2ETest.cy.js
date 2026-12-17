/**
 * E2E Tests for Word Creation (Add words) on the Admin Page
 *
 * Requirements tested:
 * - REQ-WC-001: submitting N (1 to 50) in the Count prompt shows a Word table with exactly N rows
 * - REQ-WC-002: selecting "Create words" gives every Empty Required cell a Red border
 * - REQ-WC-003: selecting "Create words" with an Empty Required cell adds 0 Words
 * - REQ-WC-004: selecting "Create words" with no Empty Required cell adds N Words within 5 seconds
 * - REQ-WC-005: creating a Word whose Mi'kmaq text already exists shows
 *   The word "<text>" already exists. within 5 seconds
 *
 * Preconditions:
 * - The API and front-end are running (front-end at http://localhost:5173)
 * - The default seeded admin user exists (username: admin, password: admin)
 *
 * Every Mi'kmaq text created by these tests starts with a prefix that is unique to the run, and
 * all Words with that prefix are deleted through the Admin page after each test.
 *
 * Generated with AI (Claude) from the requirements and the Admin page source.
 *
 * Comment on the quality of this AI-generated E2E test (to be completed when the tests are
 * written and performed):
 * Nam Anh: ...
 *
 * Author:
 * Nam Anh
 */

const BASE_URL = 'http://localhost:5173'
const PREFIX = `E2E${Date.now()}`
const wordText = n => `${PREFIX}-${n}`

// "Red border" as defined in the requirements: red channel >= 150, green and blue channels <= 100
const isRed = color => {
  const [r, g, b] = color.match(/\d+/g).map(Number)
  return r >= 150 && g <= 100 && b <= 100
}

const LABELS = ['starting month', "Mi'kmaq word", 'English word', 'image', 'audio']

// ---- helpers ----

const signIn = () => {
  cy.visit(`${BASE_URL}/admin/signin`)
  cy.get('input[placeholder="Enter your username"]').type('admin')
  cy.get('input[placeholder="Enter your password"]').type('admin')
  cy.contains('button', 'Sign in').click()
  cy.location('pathname').should('eq', '/admin')
  cy.contains('button', 'Add words').should('be.visible')
}

// rows of the Admin table (the table that is not inside the popup)
const adminRows = () =>
  cy
    .get('table')
    .filter((_, el) => !el.closest('[role="dialog"]'))
    .find('tbody tr')

const countAdminRows = () => adminRows().its('length')

const popupRows = () => cy.get('[role="dialog"] tbody tr')

const cell = (row, label) => cy.get(`[aria-label="Row ${row} ${label}"]`)

const expectRedBorder = (row, label, red) =>
  cell(row, label).should($el => {
    expect(isRed($el.css('border-top-color')), `row ${row} ${label} has a red border`).to.equal(red)
  })

const countInput = () =>
  cy
    .contains('label', 'How many words')
    .invoke('attr', 'for')
    .then(id => cy.get(`[id="${id}"]`))

// select Add words, submit the count in the Count prompt and wait for the Word table
const openWordTable = n => {
  cy.contains('button', 'Add words').click()
  countInput().clear().type(String(n))
  cy.contains('button', 'Continue').click()
  popupRows().should('have.length', n)
}

const attachFile = (row, index, fileName, mimeType) =>
  popupRows()
    .eq(row - 1)
    .find('input[type="file"]')
    .eq(index)
    .selectFile({contents: Cypress.Buffer.from('e2e test file'), fileName, mimeType}, {force: true})

const fillMonth = (row, month) => {
  cell(row, 'starting month').click()
  cy.contains('[role="option"]', month).click()
}

const fillRow = (row, {month = 'September', mikmaq, english}) => {
  fillMonth(row, month)
  cell(row, "Mi'kmaq word").type(mikmaq)
  cell(row, 'English word').type(english)
  attachFile(row, 0, 'e2e.png', 'image/png')
  attachFile(row, 1, 'e2e.mp3', 'audio/mpeg')
}

// create one Word through the popup and wait until it is listed
const createWord = (mikmaq, english) => {
  openWordTable(1)
  fillRow(1, {mikmaq, english})
  cy.contains('button', 'Create words').click()
  cy.contains('td', mikmaq).should('exist')
  cy.get('[role="dialog"]').should('not.exist')
}

// ---- cleanup: delete every Word created by this run, through the Admin page ----

const closePopupIfOpen = () => {
  cy.get('body').then($body => {
    if ($body.find('[role="dialog"]').length) {
      cy.contains('[role="dialog"] button', 'Cancel').click()
      cy.get('[role="dialog"]').should('not.exist')
    }
  })
}

const deleteTestWords = () => {
  cy.get('body').then($body => {
    const $row = $body
      .find('table tbody tr')
      .filter((_, tr) => tr.innerText.includes(PREFIX))
      .first()
    if (!$row.length) return

    // the action menu (three dots) is the last button in the row
    cy.wrap($row).find('button').last().click()
    cy.contains('[role="menuitem"]', 'Delete word').click()
    cy.get('[role="dialog"] input[type="checkbox"]').check({force: true})
    cy.contains('[role="dialog"] button', 'Delete word').should('be.enabled').click()
    cy.get('[role="dialog"]').should('not.exist')
    deleteTestWords()
  })
}

// 5000 ms matches the 5 second limit in REQ-WC-004 and REQ-WC-005
describe('Word Creation E2E (REQ-WC-001 to REQ-WC-005)', {defaultCommandTimeout: 5000}, () => {
  beforeEach(() => {
    signIn()
  })

  afterEach(() => {
    closePopupIfOpen()
    deleteTestWords()
  })

  // ---- REQ-WC-001 ----
  describe('REQ-WC-001: Word table has exactly N rows', () => {
    for (const n of [1, 3, 50]) {
      it(`shows ${n} row${n === 1 ? '' : 's'} after submitting ${n}`, () => {
        openWordTable(n)
        popupRows().should('have.length', n)
      })
    }
  })

  // ---- REQ-WC-002 ----
  describe('REQ-WC-002: Empty Required cells get a Red border', () => {
    it('gives all 5 Required cells a Red border when every cell is Empty', () => {
      openWordTable(1)

      // nothing is highlighted before "Create words" is selected
      for (const label of LABELS) expectRedBorder(1, label, false)

      cy.contains('button', 'Create words').click()

      for (const label of LABELS) expectRedBorder(1, label, true)
    })

    it('gives only the Empty Required cell a Red border when 1 cell is Empty', () => {
      openWordTable(1)
      fillMonth(1, 'September')
      cell(1, "Mi'kmaq word").type(wordText('red'))
      attachFile(1, 0, 'e2e.png', 'image/png')
      attachFile(1, 1, 'e2e.mp3', 'audio/mpeg')
      // the English cell is left Empty

      cy.contains('button', 'Create words').click()

      expectRedBorder(1, 'English word', true)
      for (const label of LABELS.filter(l => l !== 'English word')) expectRedBorder(1, label, false)
    })
  })

  // ---- REQ-WC-003 ----
  describe('REQ-WC-003: no Words are added when a Required cell is Empty', () => {
    it('adds 0 Words when 1 of 2 rows has Empty Required cells', () => {
      countAdminRows().then(before => {
        openWordTable(2)
        fillRow(1, {mikmaq: wordText('empty-1'), english: 'e2e complete row'})
        // row 2 is left Empty

        cy.contains('button', 'Create words').click()

        // the Word table reports the missing fields
        expectRedBorder(2, "Mi'kmaq word", true)

        // wait for the 5 second window of the requirement, then count again
        cy.wait(5000)
        cy.get('[role="dialog"]').should('be.visible')
        cy.contains('td', wordText('empty-1')).should('not.exist')
        countAdminRows().should('eq', before)
      })
    })
  })

  // ---- REQ-WC-004 ----
  describe('REQ-WC-004: Words are added when no Required cell is Empty', () => {
    it('increases the number of Words on the Admin page by 2 within 5 seconds', () => {
      countAdminRows().then(before => {
        openWordTable(2)
        fillRow(1, {month: 'September', mikmaq: wordText('add-1'), english: 'e2e first word'})
        fillRow(2, {month: 'October', mikmaq: wordText('add-2'), english: 'e2e second word'})

        cy.contains('button', 'Create words').click()

        countAdminRows().should('eq', before + 2)
        cy.contains('td', wordText('add-1')).should('exist')
        cy.contains('td', wordText('add-2')).should('exist')
      })
    })
  })

  // ---- REQ-WC-005 ----
  describe('REQ-WC-005: message when the Mi\'kmaq text already exists', () => {
    it('shows The word "<text>" already exists. within 5 seconds', () => {
      const duplicate = wordText('duplicate')
      createWord(duplicate, 'e2e original word')

      countAdminRows().then(before => {
        openWordTable(1)
        fillRow(1, {month: 'October', mikmaq: duplicate, english: 'e2e second copy'})

        cy.contains('button', 'Create words').click()

        cy.contains(`The word "${duplicate}" already exists.`).should('be.visible')
        // the duplicate is not added
        cy.contains('button', 'Cancel').click()
        countAdminRows().should('eq', before)
      })
    })
  })
})
