/**
 * E2E validation tests for the Sentence Builder game (STPP LJ-VT-1 to LJ-VT-5)
 *
 * Math.random is stubbed to return 0 so the sentence order, blank and choices
 * are the same on every run. The word list request is intercepted, so no
 * backend is needed. Audio playback is stubbed.
 *
 * Author: Liam Jay
 * AI assisted.
 *
 * Comment on quality of AI generation:
 * This tests LJ-VT-1 to LJ-VT-5 that were specified in the STPP.
 * All 4 test cases pass on the first try. Fixing Math.random makes
 * them repeatable, but only one sentence order and blank position are tested.
 * The answers are hardcoded, so they must be updated if the sentences change.
 * The score is checked by counting beads.
 */

const URL = 'http://localhost:5173/sentence-builder-game'
const BANK = '[data-cy=sentence-bank]'
// The score is shown as one bead per point
const BEAD = 'div[style*="background-color: var(--mantine-color-bead-6)"]'
const CORRECT_TEXT = "Kelu'k tela'tekn!"
const WRONG_TEXT = "Ktnu'kwalsi ap!"

// Correct word for each round, in order, when Math.random returns 0
const ANSWERS = [
  "ni'n", "ki'l", "ni'n", 'mijisi', 'wiktm', 'eliey', "el'tu",
  'nemitu', 'kesatm', 'wejiey', 'kesalk', "ta'ta", 'kesalk', 'nekm',
  "ala'tu", 'ula', 'kesalul', 'wiki', 'wen', "welta'si", "ni'n"
]

// Match the whole word, so "wen" does not also match "wenji'kuom"
const choice = word => cy.contains(`${BANK} button`, new RegExp(`^${word}$`))

const wrongChoices = answer =>
  cy.get(`${BANK} button`).filter((_, button) => button.textContent !== answer)

describe('Sentence Builder validation', () => {
  beforeEach(() => {
    cy.intercept('GET', '**/api/words', {words: []})
    cy.visit(URL, {
      onBeforeLoad(win) {
        cy.stub(win.Math, 'random').returns(0)
        cy.stub(win.HTMLMediaElement.prototype, 'play').resolves()
      }
    })
    cy.get(`${BANK} button`).should('have.length', 3)
  })

  it('LJ-VT-1: shows the try again text after an incorrect word', () => {
    cy.contains(WRONG_TEXT).should('not.exist')
    wrongChoices(ANSWERS[0]).first().click()
    cy.contains(WRONG_TEXT).should('be.visible')
  })

  it('LJ-VT-2: keeps an incorrect word disabled for the rest of the round', () => {
    wrongChoices(ANSWERS[0]).eq(0).click().should('be.disabled')

    // Still disabled after a second wrong word, and after the correct one
    wrongChoices(ANSWERS[0]).eq(1).click()
    wrongChoices(ANSWERS[0]).eq(0).should('be.disabled')
    choice(ANSWERS[0]).click()
    wrongChoices(ANSWERS[0]).eq(0).should('be.disabled')
  })

  it('LJ-VT-3 and LJ-VT-4: first correct answer shows praise, adds 1 point and shows Next', () => {
    cy.get(BEAD).should('not.exist')
    choice(ANSWERS[0]).click()
    cy.contains(CORRECT_TEXT).should('be.visible')
    cy.get(BEAD).should('have.length', 1)
    cy.contains('button', /^Next$/).should('be.visible')
  })

  it('LJ-VT-3 and LJ-VT-5: shows Finish on the last round, and Play again resets the game', () => {
    ANSWERS.forEach((answer, round) => {
      cy.contains(`${round + 1} / ${ANSWERS.length}`).should('be.visible')
      choice(answer).click()
      cy.get(BEAD).should('have.length', round + 1)
      const isLast = round === ANSWERS.length - 1
      cy.contains('button', isLast ? /^Finish$/ : /^Next$/).click()
    })

    cy.get('[data-cy=sentence-finished]').should('be.visible')
    cy.contains('button', 'Play again').click()

    cy.contains(`1 / ${ANSWERS.length}`).should('be.visible')
    cy.get(`${BANK} button`).should('have.length', 3).and('be.enabled')
    cy.get(BEAD).should('not.exist')

    // Scoring still works in the new game (LJ-VT-4)
    choice(ANSWERS[0]).click()
    cy.get(BEAD).should('have.length', 1)
  })
})
