/// <reference types="cypress" />

/**
 * [MT-2] AI-generated component test for the HomePage component
 * (packages/front-end/src/pages/home/home.page.tsx)
 *
 * Checks that:
 * - exactly 3 game buttons render
 * - each game button links to its game's route
 * - the character image displays
 *
 * Author: Jacob Matthews (generated with AI)
 */

import {MantineProvider} from '@mantine/core'
import React from 'react'
import {MemoryRouter} from 'react-router'

import {HomePage} from '@/pages/home/home.page'

// Ensure cy.mount typing is available in tests
declare global {
  namespace Cypress {
    interface Chainable {
      mount: (component: React.ReactNode, options?: any) => Chainable<any>
    }
  }
}

const games = [
  {cy: 'play-button-words', link: '/matching-game', title: 'Klusuwaqnminal'},
  {cy: 'play-button-goat-island-animals', link: '/eskasoni-island-game', title: "Te'puljwe'kati Waisisk"},
  {cy: 'play-button-build-sentences', link: '/sentence-builder-game', title: 'Sentence Builder'}
]

describe('<HomePage />', () => {
  beforeEach(() => {
    cy.mount(
      <MantineProvider>
        <MemoryRouter>
          <HomePage />
        </MemoryRouter>
      </MantineProvider>
    )
  })

  it('shows the Play heading', () => {
    cy.contains('h1', "Almila'si").should('be.visible')
    cy.contains('h1', 'Play').should('be.visible')
  })

  it('renders exactly 3 game buttons', () => {
    cy.get('[data-cy^="play-button-"]').should('have.length', 3)
  })

  it('links each game button to its game route', () => {
    games.forEach(({cy: id, link, title}) => {
      cy.get(`[data-cy="${id}"]`)
        .should('be.visible')
        .and('have.attr', 'href', link)
        .and('contain.text', title)
    })
  })

  it('displays the character image', () => {
    cy.get('img[src*="character"]')
      .should('be.visible')
      .and($img => {
        // naturalWidth > 0 means the image file actually loaded
        expect(($img[0] as HTMLImageElement).naturalWidth).to.be.greaterThan(0)
      })
  })
})
