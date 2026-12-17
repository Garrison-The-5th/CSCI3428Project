/// <reference types="cypress" />

/**
 * Component test #1 (STPP -> CH-MT-1 which was unnamed prior)
 * 
 * Tests the Word match game's UI to see if everything pops up correctly
 * when viewing the page.
 * 
 * Author: Caleb Halverson
 */

import React from 'react'
import { mount } from 'cypress/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { MantineProvider } from '@mantine/core'

import { WordMatchGame } from '../../packages/front-end/src/pages/matching-game/matching-game.page'

const fixImageLayout = () => {
  cy.document().then((doc) => {
    const style = doc.createElement('style')

    style.innerHTML = `
      img[data-image-path] {
        width: 100% !important;
        height: 150px !important;
        min-height: 150px !important;
        object-fit: contain !important;
        display: block !important;
        visibility: visible !important;
        cursor: pointer !important;
      }

      .mantine-Modal-content,
      .mantine-Modal-overlay {
        transition: none !important;
        animation: none !important;
      }
    `

    doc.head.appendChild(style)
  })
}

const testWords = [
  {
    mikmaq: 'Ni\'n',
    english: 'Me',
    imagePath: 'packages/front-end/src/assets/images/words/ni\'n.jpeg',
    startMonth: 'September'
  },
  {
    mikmaq: 'Teluisi',
    english: 'My Name Is',
    imagePath: 'packages/front-end/src/assets/images/words/teluisi.png',
    startMonth: 'September'
  },
  {
    mikmaq: 'Ki\'l',
    english: 'You',
    imagePath: 'packages/front-end/src/assets/images/words/ki\'l.jpeg',
    startMonth: 'September'
  }
]

const selectWord = (word: string) => {
  cy.get(`img[alt="${word}"]`)
    .should('exist')
    .trigger('click', { force: true })
}

const selectCurrentAnswer = () => {
  cy.contains('Play Audio')
    .closest('.mantine-Group-root')
    .find('p')
    .first()
    .invoke('text')
    .then((word) => {
      cy.get(`img[alt="${word.trim()}"]`)
        .should('exist')
        .click({ force: true })
    })
}

const mountGame = () => {
  const router = createMemoryRouter(
    [
      {
        path: '/',
        loader: () => ({ words: testWords }),
        element: <WordMatchGame />
      }
    ],
    { initialEntries: ['/'] }
  )

  return mount(
    <MantineProvider>
      <RouterProvider router={router} />
    </MantineProvider>
  )
}

describe('Matching Game Page', () => {

  beforeEach(() => {
    mountGame()
    fixImageLayout()
  })

  it('should display the matching game page', () => {
    cy.contains('Klusuwaqnminal').should('be.visible')
    cy.contains('Word Match').should('be.visible')
  })

  it('should display the word grid', () => {
    cy.get('img')
      .should('have.length.at.least', 9)
  })

  it('should display the available game words', () => {
    cy.get('img[alt="Ni\'n"]')
      .should('exist')
      .and('be.visible')

    cy.get('img[alt="Teluisi"]')
      .should('exist')
      .and('be.visible')

    cy.get('img[alt="Ki\'l"]')
      .should('exist')
      .and('be.visible')
  })

  it('should display the audio controls', () => {
    cy.contains('Play Audio').should('be.visible')
  })

  it('should display the current round', () => {
    cy.contains('0/3').should('be.visible')
  })

  it('should show correct answer feedback when the correct word is selected', () => {
    selectCurrentAnswer()

    cy.contains('Correct!', { timeout: 10000 })
      .should('be.visible')

    cy.contains("Tetpaqa'q")
      .should('be.visible')
  })

  it('should show incorrect answer feedback when the wrong word is selected', () => {
    cy.contains('Play Audio')
      .closest('.mantine-Group-root')
      .find('p')
      .first()
      .invoke('text')
      .then((correctWord) => {
        const target = correctWord.trim()

        cy.get('img[data-image-path]')
          .filter((_, img) => img.alt !== target)
          .first()
          .click({ force: true })
      })

    cy.contains("Me' mna'q")
      .should('be.visible')

    cy.contains('Not quite')
      .should('be.visible')

    cy.contains("Si'awi Mila'si")
      .should('be.visible')
  })

  it('should advance to the next round after a correct answer', () => {
    selectCurrentAnswer()

    cy.contains('Piluey - Next Word')
      .should('be.visible')
      .click()

    cy.contains('1/3').should('be.visible')
  })

  it('should display the game completion popup after all words are matched', () => {

    selectCurrentAnswer()

    cy.contains('Piluey - Next Word')
      .should('be.visible')
      .click()

    cy.contains('1/3').should('be.visible')

    selectCurrentAnswer()

    cy.contains('Piluey - Next Word')
      .should('be.visible')
      .click()

    cy.contains('2/3').should('be.visible')

    selectCurrentAnswer()

    cy.contains('Piluey - Next Word')
      .should('be.visible')
      .click()

    cy.contains("Kelu'lk tela'teken")
      .should('be.visible')

    cy.contains('You got 3 out of 3 correct.')
      .should('be.visible')
  })
})
