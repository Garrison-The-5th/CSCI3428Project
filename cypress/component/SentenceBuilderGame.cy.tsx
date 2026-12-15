/// <reference types="cypress" />

/**
 * Author: Liam Jay
 */

import {MantineProvider} from '@mantine/core'
import React from 'react'
import {SentenceBuilderGame} from '@/pages/sentence-builder-game/sentence-builder-game.page'
import {SENTENCES} from '@/pages/sentence-builder-game/sentence-data'
const WRONG_MESSAGE = "Me' mna'q!"
const CORRECT_MESSAGE = "Kelu'lk tela'teken!"

const findAnswer = ($tiles: JQuery<HTMLElement>) => {
  const shown = [...$tiles].map(el => el.textContent?.trim()).filter(t => t !== '?')
  const match = SENTENCES.find(s => {
    const remaining = s.tiles.map(t => t.mikmaq)
    shown.forEach(t => {
      const i = remaining.indexOf(t as string)
      if (i >= 0) remaining.splice(i, 1)
    })
    return s.tiles.length === shown.length + 1 && remaining.length === 1
  })
  const answer = match!.tiles.map(t => t.mikmaq).find(
    t => ![...shown].includes(t) || shown.filter(s => s === t).length < match!.tiles.filter(x => x.mikmaq === t).length
  )
  return answer as string
}

const choices = () => cy.get('[data-cy="sentence-bank"] button')

describe('<SentenceBuilderGame />', () => {
  beforeEach(() => {
    cy.window().then(win => {
      cy.stub(win.HTMLMediaElement.prototype, 'play').resolves()
    })
    cy.mount(
      <MantineProvider>
        <SentenceBuilderGame />
      </MantineProvider>
    )
  })

  it('renders title, progress, sentence with a blank then three choices', () => {
    cy.contains('Sentence Builder').should('be.visible')
    cy.get('[aria-label="Progress"]').should('exist')
    cy.contains(`1 / ${SENTENCES.length}`).should('be.visible')
    cy.get('[data-cy="sentence-answer"]').should('be.visible')
    cy.get('[data-cy="sentence-blank"]').should('have.length', 1).and('contain.text', '?')
    choices().should('have.length', 3).and('be.enabled')
    cy.contains('button', 'Next').should('not.exist')
  })

  it('shows the wrong message and disables wrong word button', () => {
    cy.get('[data-cy="sentence-answer"] button').then($tiles => {
      const answer = findAnswer($tiles)
      choices().filter((_, el) => el.textContent?.trim() !== answer).first().as('wrong')
    })
    cy.get('@wrong').click()
    cy.contains(WRONG_MESSAGE).should('be.visible')
    cy.get('@wrong').should('be.disabled')
    cy.get('[data-cy="sentence-blank"]').should('contain.text', '?')
    cy.contains('button', 'Next').should('not.exist')
  })

  it('shows the correct message, reveals the word and shows Next', () => {
    cy.get('[data-cy="sentence-answer"] button').then($tiles => {
      const answer = findAnswer($tiles)
      cy.wrap(answer).as('answer')
      choices().filter((_, el) => el.textContent?.trim() === answer).first().as('right')
    })
    cy.get('@right').click()
    cy.contains(CORRECT_MESSAGE).should('be.visible')
    cy.get<string>('@answer').then(answer => {
      cy.get('[data-cy="sentence-blank"]').should('contain.text', answer)
    })
    cy.contains('button', 'Next').should('be.visible')
  })
})
