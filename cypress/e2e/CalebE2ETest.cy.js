/// <reference types="cypress" />

/**
 * Validation test for the following requirements:
 * CH-WM-01: Users can access and view the Word Match game interface.
 * (RENAMED FROM PICT-01)
 * CH-WM-02: Users can select an image as an answer and receive feedback.
 * (RENAMED FROM PICT-02)
 * CH-GI-01: Users can select a character and access the Goat Island game map.
 * (RENAMED FROM GoIs-03)
 * CH-GI-02: Users can interact with the island character to display animal quiz options.
 * (RENAMED FROM GoIs-04)
 * 
 * Author: Caleb Halverson (AI assisted)
 */

describe('Game UI Requirements - E2E Validation', () => {

  // Reusable function to visit a game and stub audio playback.
  const visitGame = (path, clearStorage = false) => {
    cy.visit(`http://localhost:5173${path}`, {
      onBeforeLoad(win) {
        if (clearStorage) {
          win.localStorage.clear()
        }

        cy.stub(win.HTMLMediaElement.prototype, 'play')
          .resolves()
      }
    })
  }

  const mockWordsAPI = () => {
    const words = [
      {
        id: '1',
        mikmaq: 'Klusuwaqnminal',
        english: 'Month',
        startMonth: 'September',
        imagePath: 'test-image-1.png',
        audioPath: 'test-audio-1.mp3',
        createdAt: '2025-01-01T00:00:00.000Z',
        userId: 'test-user'
      },
      {
        id: '2',
        mikmaq: "Tepknusetewe'l",
        english: 'January',
        startMonth: 'September',
        imagePath: 'test-image-2.png',
        audioPath: 'test-audio-2.mp3',
        createdAt: '2025-01-01T00:00:00.000Z',
        userId: 'test-user'
      },
      {
        id: '3',
        mikmaq: 'TestWord3',
        english: 'February',
        startMonth: 'September',
        imagePath: 'test-image-3.png',
        audioPath: 'test-audio-3.mp3',
        createdAt: '2025-01-01T00:00:00.000Z',
        userId: 'test-user'
      }
    ]

    cy.intercept('GET', '**/api/words', {
      statusCode: 200,
      body: { words }
    }).as('getWords')
  }

  // CH-WM-01: Users can access and view the Word Match game interface.
  describe('CH-WM-01: Word Match Game Interface', () => {

    beforeEach(() => {
      mockWordsAPI()
      visitGame('/matching-game')
      cy.wait('@getWords')
    })

    it('should allow users to access the Word Match game', () => {
      cy.contains('Klusuwaqnminal')
        .should('be.visible')

      cy.contains('Word Match')
        .should('be.visible')
    })

    it('should display the game controls and image grid', () => {
      cy.contains("Tepknusetewe'l (Month)")
        .should('be.visible')

      cy.contains('Play Audio')
        .should('be.visible')

      cy.get('img[data-image-path]')
        .should('have.length.greaterThan', 0)
    })

  })


  // CH-WM-02: Users can select an image and receive answer feedback.
  describe('CH-WM-02: Image Selection and Answer Feedback', () => {

    beforeEach(() => {
      mockWordsAPI()
      visitGame('/matching-game')
      cy.wait('@getWords')
    })


    it('should allow users to select the correct image and receive feedback', () => {

      cy.get('img[data-image-path]')
        .should('have.length', 3)
        .should('be.visible')

      // Get the actual target word displayed by the game.
      cy.get('body').then(($body) => {

        const images = [...$body.find('img[data-image-path]')]

        const imageWords = images.map(img => img.alt)

        // Find the target word from the WordControls component.
        const targetImage = images.find(img =>
          $body.text().includes(img.alt)
        )

        expect(targetImage).to.exist

        cy.wrap(targetImage)
          .click({force: true})
      })

      cy.contains('Correct!')
        .should('be.visible')

      cy.contains("Tetpaqa'q")
        .should('be.visible')
    })
    
    it('should display feedback after an incorrect image selection', () => {

      cy.get('img[data-image-path]')
        .should('have.length', 3)

      cy.get('body').then(($body) => {

        const images = [...$body.find('img[data-image-path]')]

        // Identify the target word shown in the game.
        const targetImage = images.find(img =>
          $body.text().includes(img.alt)
        )

        expect(targetImage).to.exist

        // Deliberately select an image that isn't the target.
        const incorrectImage = images.find(img =>
          img !== targetImage
        )

        expect(incorrectImage).to.exist

        cy.wrap(incorrectImage)
          .click({force: true})
      })

      cy.contains('Not quite')
        .should('be.visible')

      cy.contains("Me' mna'q")
        .should('be.visible')
    })
  })

  // CH-GI-01: Users can select a character and access the Goat Island map.
  describe('CH-GI-01: Character Selection and Island Map', () => {

    beforeEach(() => {
      mockWordsAPI()
      visitGame('/eskasoni-island-game', true)
      cy.wait('@getWords')
    })

    it('should display the character selection screen', () => {
      cy.contains('Choose Your Character')
        .should('be.visible')
    })

    it('should allow users to select a character and access the island map', () => {

      cy.contains('button', "Mila'si")
        .first()
        .click()

      cy.contains("Te'puljwe'kati Waisisk")
        .should('be.visible')

      cy.contains('Level 1')
        .should('be.visible')

      cy.contains('Change Character')
        .should('be.visible')

      cy.get('img')
        .should('have.length.at.least', 2)
    })

    it('should save the selected character in local storage', () => {

      cy.contains('button', "Mila'si")
        .first()
        .click()

      cy.window().then((win) => {
        expect(
          win.localStorage.getItem('island_game_character')
        ).to.equal('boy')
      })
    })

  })

  // CH-GI-02: Users can interact with the island character to display animal quiz options.
  describe('CH-GI-02: Island Character and Animal Quiz', () => {

    beforeEach(() => {
      mockWordsAPI()
      visitGame('/eskasoni-island-game', true)
      cy.wait('@getWords')

      cy.contains('button', "Mila'si")
        .first()
        .click()

      cy.contains("Te'puljwe'kati Waisisk")
        .should('be.visible')
    })

    it('should allow users to interact with the island character', () => {

      cy.get('img')
        .should('have.length.at.least', 2)
        .then(($images) => {

          // The character image is either boy.png or girl.png.
          const characterImage = [...$images].find(img =>
            img.src.includes('boy.png')
          )

          expect(characterImage).to.exist

          cy.wrap(characterImage).click({ force: true })
        })

      cy.contains('Taluisit wla waisis:')
        .should('be.visible')
    })

    it('should display animal quiz answer options', () => {

      cy.get('img')
        .then(($images) => {

          const characterImage = [...$images].find(img =>
            img.src.includes('boy.png')
          )

          expect(characterImage).to.exist

          cy.wrap(characterImage).click({ force: true })
        })

      cy.contains('Taluisit wla waisis:')
        .should('be.visible')

      cy.get('[role="dialog"] img')
        .should('have.length.greaterThan', 0)
    })

  })

})
