/// <reference types="cypress" />

/**
 * Component Test #2, (CH-MT-2 which was unnamed prior) 
 * 
 * Author: Caleb Halverson (AI Assisted)
 * 
 * This test sees whether the goat island game shows up correctly.
 * 
 * Comments on AI:
 * Originally had it test each of the files inside separately, but since I changed
 * it for the work match test, I changed this one to match.
 * From the AI:
 * "One limitation worth noting: The animal answers are randomly generated, 
 * so I haven't included an unreliable assertion that assumes a particular animal 
 * is the correct answer. Testing the correct-answer, second-wrong-answer, and victory paths
 * properly would require controlling the randomizer or using a deterministic test fixture."
 * 
 */


import React from 'react'
import { mount } from 'cypress/react'
import { MantineProvider } from '@mantine/core'

import { IslandGamePage } from '../../packages/front-end/src/pages/island-discover-game/island-game.page'

describe('Island Discover Game Page', () => {

  const mountGame = () => {
    return mount(
      <MantineProvider>
        <IslandGamePage />
      </MantineProvider>
    )
  }

  beforeEach(() => {
    cy.clearLocalStorage('island_game_character')
    mountGame()
  })

  describe('Character Selection', () => {

    it('should display the character selection screen', () => {
      cy.contains('Choose Your Character')
        .should('be.visible')
    })

    it('should display both character selection buttons', () => {
      cy.get('button')
        .filter(':contains("Mila\'si")')
        .should('have.length', 2)
    })

    it('should allow the user to select a character', () => {
      cy.get('button')
        .filter(':contains("Mila\'si")')
        .first()
        .click()

      cy.contains("Te'puljwe'kati Waisisk")
        .should('be.visible')
    })

    it('should save the selected character', () => {
      cy.get('button')
        .filter(':contains("Mila\'si")')
        .first()
        .click()

      cy.window().then((win) => {
        expect(
          win.localStorage.getItem('island_game_character')
        ).to.equal('boy')
      })
    })

  })

  describe('Main Game Interface', () => {

    beforeEach(() => {
      cy.get('button')
        .filter(':contains("Mila\'si")')
        .first()
        .click()
    })

    it('should display the main game title', () => {
      cy.contains("Te'puljwe'kati Waisisk")
        .should('be.visible')
    })

    it('should display the current game level', () => {
      cy.contains('Level 1')
        .should('be.visible')
    })

    it('should display the island map', () => {
      cy.get('img')
        .should('have.length.at.least', 2)
    })

    it('should display the change character button', () => {
      cy.contains('Change Character')
        .should('be.visible')
    })

    it('should return to character selection when change character is clicked', () => {
      cy.contains('Change Character')
        .click()

      cy.contains('Choose Your Character')
        .should('be.visible')
    })

  })

  describe('Animal Quiz', () => {

    beforeEach(() => {
      cy.get('button')
        .filter(':contains("Mila\'si")')
        .first()
        .click()
    })

    it('should open the animal quiz when the island character is clicked', () => {
      cy.get('img')
        .last()
        .click({ force: true })

      cy.contains('Taluisit wla waisis:')
        .should('be.visible')
    })

    it('should display animal quiz options', () => {
      cy.get('img')
        .last()
        .click({ force: true })

      cy.get('[role="dialog"] img')
        .should('have.length.greaterThan', 0)
    })

    it('should close the quiz when Escape is pressed', () => {
      cy.get('img')
        .last()
        .click({ force: true })

      cy.contains('Taluisit wla waisis:')
        .should('be.visible')

      cy.get('body').type('{esc}')

      cy.contains('Taluisit wla waisis:')
        .should('not.exist')
    })

  })

  describe('Game Progression', () => {

    beforeEach(() => {
      cy.get('button')
        .filter(':contains("Mila\'si")')
        .first()
        .click()

      cy.get('img[src*="boy"]')
        .should('exist')
    })

    it('should allow the user to reopen the animal quiz', () => {
      // Open the quiz
      cy.get('img[src*="boy"]')
        .click({ force: true })

      cy.contains('Taluisit wla waisis:')
        .should('be.visible')

      // Close the quiz using its Exit button
      cy.get('body').type('{esc}')

      cy.contains('Taluisit wla waisis:')
        .should('not.exist')

      // Reopen the quiz using the character
      cy.get('img[src*="boy"]')
        .click({ force: true })

      cy.contains('Taluisit wla waisis:')
        .should('be.visible')
  })

  it('should maintain the current level when the quiz is closed', () => {
    cy.get('img[src*="boy"]')
      .click({ force: true })

    cy.contains('Taluisit wla waisis:')
      .should('be.visible')

    cy.get('body').type('{esc}')

    cy.contains('Level 1')
      .should('be.visible')
  })

  })

  describe('Character Changes', () => {

    it('should allow the user to select the other character', () => {
      cy.get('button')
        .filter(':contains("Mila\'si")')
        .last()
        .click()

      cy.contains("Te'puljwe'kati Waisisk")
        .should('be.visible')

      cy.window().then((win) => {
        expect(
          win.localStorage.getItem('island_game_character')
        ).to.equal('girl')
      })
    })

    it('should allow the user to change characters during the game', () => {
      cy.get('button')
        .filter(':contains("Mila\'si")')
        .first()
        .click()

      cy.contains('Change Character')
        .click()

      cy.contains('Choose Your Character')
        .should('be.visible')

      cy.get('button')
        .filter(':contains("Mila\'si")')
        .last()
        .click()

      cy.contains('Level 1')
        .should('be.visible')
    })

  })

})
