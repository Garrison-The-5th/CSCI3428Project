/**
 * E2E Validation Tests (AI-generated)
 *
 * REQ-GI-001: When a player starts a new Goat Island game, the system shall assign
 *   each of the 7 levels a target animal such that no animal is the target of more
 *   than 1 level.
 * REQ-GI-002: For each level of the Goat Island game, the system shall display
 *   exactly 3 answer options, exactly 1 of which is that level's target animal.
 * REQ-HP-001: The system shall display the header, including its Home button, on
 *   every page of the app, including the 3 game pages.
 * REQ-HP-002: When a user selects the Home button in the header, the system shall
 *   display the home page at path "/".
 *
 * Requires the app to be running (npm run dev) at http://localhost:5173.
 *
 * Author: Jacob Matthews (generated with AI)
 */

const BASE = 'http://localhost:5173'
const LEVEL_COUNT = 7
const QUIZ_TITLE = 'Taluisit wla waisis:'

// Pages that should show the header (the 3 games plus non-game pages)
const PAGES = ['/', '/matching-game', '/eskasoni-island-game', '/sentence-builder-game', '/faq', '/privacypolicy']

// "Apli'kmuj" -> "aplikmuj" (the animal's image file name)
const toImageName = mikmaq => mikmaq.toLowerCase().replace(/'/g, '')

/**
 * Plays one level: opens the quiz, records the target animal, checks the
 * options, picks the correct answer and moves on. Calls itself for the next
 * level until all levels are done.
 */
const playLevel = (level, targets) => {
  cy.contains(`Level ${level}`).should('be.visible')

  // Click the character on the map to open the quiz
  cy.get('img[src*="boy"]').filter(':visible').first().click({force: true})

  cy.contains('.mantine-Modal-content', QUIZ_TITLE)
    .should('be.visible')
    .within(() => {
      cy.contains(QUIZ_TITLE)
        .invoke('text')
        .then(text => {
          const target = text.replace(QUIZ_TITLE, '').replace('?', '').trim()
          const imageName = toImageName(target)
          targets.push(target)

          // REQ-GI-002: exactly 3 options, exactly 1 is the target animal
          cy.get('img').should('have.length', 3)
          cy.get(`img[src*="/${imageName}."]`).should('have.length', 1).click()
        })
    })

  // Success modal, then next level
  cy.contains("Tetpaqa'q").should('be.visible')
  cy.contains('button', "Si'owa'si").click()

  if (level < LEVEL_COUNT) {
    playLevel(level + 1, targets)
  }
}

describe('Goat Island randomization (REQ-GI-001, REQ-GI-002)', () => {
  beforeEach(() => {
    cy.clearAllLocalStorage()
    cy.visit(`${BASE}/eskasoni-island-game`)
    cy.contains('Choose Your Character').should('be.visible')
    cy.get('img[src*="boy"]').click()
  })

  it('REQ-GI-002: every level shows exactly 3 options with exactly 1 target animal', () => {
    playLevel(1, [])
    cy.contains("Kisu'lkw!").should('be.visible')
  })

  it('REQ-GI-001: no animal is the target of more than 1 level', () => {
    const targets = []
    playLevel(1, targets)

    cy.contains("Kisu'lkw!").should('be.visible')
    cy.then(() => {
      expect(targets).to.have.length(LEVEL_COUNT)
      expect(new Set(targets).size, `targets: ${targets.join(', ')}`).to.equal(LEVEL_COUNT)
    })
  })
})

describe('Header and Home button (REQ-HP-001, REQ-HP-002)', () => {
  PAGES.forEach(page => {
    it(`REQ-HP-001: shows the header and Home button on ${page}`, () => {
      cy.visit(`${BASE}${page}`)
      // The page has 2 nested <header> elements (Mantine's AppShell wrapper and
      // the Header component), so pick the innermost one that holds the title
      cy.contains('header', "Ekina'masimk L'nui'simk")
        .should('be.visible')
        .within(() => {
          cy.contains('a', 'Home').should('be.visible').and('have.attr', 'href', '/')
        })
    })
  })

  PAGES.filter(page => page !== '/').forEach(page => {
    it(`REQ-HP-002: Home button on ${page} returns to the home page`, () => {
      cy.visit(`${BASE}${page}`)
      cy.contains('header', "Ekina'masimk L'nui'simk").contains('a', 'Home').click()

      cy.location('pathname').should('eq', '/')
      cy.get('[data-cy="play-button-words"]').should('be.visible')
    })
  })
})
