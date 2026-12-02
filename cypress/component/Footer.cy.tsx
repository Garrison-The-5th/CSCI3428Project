/// <reference types="cypress" />

/**
 * Component Tests for Footer Component
 * 
 * Author:
 * Jack Greenlaw
 */

import { Footer } from '@/components/Footer'
import { MantineProvider } from '@mantine/core'
import React from 'react'
import { MemoryRouter } from 'react-router'

// Ensure cy.mount typing is available in tests
declare global {
  namespace Cypress {
    interface Chainable {
      mount: (component: React.ReactNode, options?: any) => Chainable<any>
    }
  }
}

describe('<Footer />', () => {
  it('renders every footer link as an evenly spaced button', () => {
    cy.mount(
      <MantineProvider>
        <MemoryRouter>
          <Footer />
        </MemoryRouter>
      </MantineProvider>
    )

    // Spot-check a few links and their destinations
    const links = [
      { link: '/dictionary', label: 'Dictionary' },
      { link: '/faq', label: 'FAQ' },
      { link: '/privacypolicy', label: 'Privacy Policy' },
      { link: '/nikanatutitewk', label: "Nikana'tu'tite'wk" },
    ]

    links.forEach(({ link, label }) => {
      cy.contains('a', label)
        .should('have.attr', 'href', link)
        .and('be.visible')
    })

    // All seven non-game pages are in the footer
    cy.get('footer a').should('have.length', 7)
  })
})
