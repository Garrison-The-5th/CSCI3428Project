/// <reference types="cypress" />

/**
 * Component Tests for UpdateWordModal (AI-generated test, MT-B)
 *
 * These tests verify the isolated behavior of the Update word popup:
 * - The fields hold the existing word's values (prefill)
 * - An empty Mi'kmaq field shows an error and sends nothing (validation)
 * - A valid update sends one request and closes the popup (save)
 *
 * The API is stubbed with cy.intercept, so no server is needed.
 *
 * Generated with AI (Claude) from the component source and the test plan.
 *
 * Comment on the quality of this AI-generated test (to be completed by the team
 * member when the test is written and performed):
 * Nam Anh Nguyen: It is well written
 */

import {MantineProvider} from '@mantine/core'
import {createMemoryRouter, RouterProvider} from 'react-router'

import type {Word} from '@/types'

import {UpdateWordModal} from '@/pages/admin/UpdateWord.modal'

const word: Word = {
  id: 'word-1',
  mikmaq: "Ni'n",
  english: 'I',
  startMonth: 'September',
  imagePath: 'nin.png',
  audioPath: 'nin.mp3',
  createdAt: '2025-09-01T00:00:00.000Z',
  userId: 'user-1'
}

// find an input through the label shown next to it
const inputByLabel = (label: string) =>
  cy
    .contains('label', label)
    .invoke('attr', 'for')
    .then(id => cy.get(`[id="${id}"]`))

describe('<UpdateWordModal />', () => {
  beforeEach(() => {
    cy.intercept('PATCH', '**/api/words/word-1', {statusCode: 200, body: {word}}).as('updateWord')

    const router = createMemoryRouter(
      [
        {
          path: '/',
          element: <UpdateWordModal opened onClose={cy.stub().as('onClose')} word={word} />,
          loader: () => null
        }
      ],
      {initialEntries: ['/']}
    )

    cy.mount(
      <MantineProvider env="test">
        <RouterProvider router={router} />
      </MantineProvider>
    )
  })

  it('fills the fields with the existing word values', () => {
    cy.contains('Update word').should('be.visible')
    inputByLabel("Mi'kmaq").should('have.value', "Ni'n")
    inputByLabel('English').should('have.value', 'I')
    inputByLabel('Starts in').should('have.value', 'September')
  })

  it("shows an error when the Mi'kmaq field is empty", () => {
    inputByLabel("Mi'kmaq").clear()
    cy.contains('button', 'Update word').click()

    cy.contains("Mi'kmaq word is required").should('be.visible')
    cy.get('@updateWord.all').should('have.length', 0)
    cy.get('@onClose').should('not.have.been.called')
  })

  it('sends one request and closes the popup when the update is valid', () => {
    inputByLabel('English').clear().type('Me')
    cy.contains('button', 'Update word').click()

    cy.wait('@updateWord').then(({request}) => {
      expect(request.method).to.equal('PATCH')
      expect(request.url).to.match(/\/api\/words\/word-1$/)
    })
    cy.get('@updateWord.all').should('have.length', 1)
    cy.get('@onClose').should('have.been.calledOnce')
  })
})
