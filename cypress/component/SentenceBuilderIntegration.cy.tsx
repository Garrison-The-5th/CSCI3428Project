/// <reference types="cypress" />

/**
 * Author: Liam Jay, AI assisted
 *
 * [LJ-IT-1] Top-down integration test of 3 modules
 *  - Parent:   SentenceBuilderGame
 *  - Children: sentence-data.ts (SENTENCES, WORDS, audioFor) and ScoreBeads
 *  - Driver:   this component test mounts SentenceBuilderGame in isolation and
 *              stubs HTMLAudioElement.prototype.play
 *  - Not included: router, backend services, other game pages, live audio hardware
 */

import {MantineProvider} from '@mantine/core'
import React from 'react'
import {SentenceBuilderGame} from '@/pages/sentence-builder-game/sentence-builder-game.page'
import {SENTENCES, audioFor} from '@/pages/sentence-builder-game/sentence-data'

// Math.random is stubbed to 0 so the game is deterministic: the blank is always the
// first tile, and the sentence order is the Fisher-Yates shuffle with j = 0.
// (Reading the answer off the screen is ambiguous, e.g. "kesalk kiju" / "kesalul kiju".)
const shuffledOrder = () => {
  const out = [...SENTENCES]
  for (let i = out.length - 1; i > 0; i--) [out[i], out[0]] = [out[0], out[i]]
  return out
}
const answerFor = (round: number) => shuffledOrder()[round].tiles[0].mikmaq

const choices = () => cy.get('[data-cy="sentence-bank"] button')
// ScoreBeads renders one 28px circle per point (no data-cy on it)
const beads = () => cy.get('div[style*="width: 28px"]')

const clickAnswer = (round: number) => {
  const answer = answerFor(round)
  choices().filter((_, el) => el.textContent?.trim() === answer).first().click()
}

/** Answer correctly on the first try, then press Next / Finish, for `n` rounds */
const playRounds = (n: number, round = 0) => {
  if (n === 0) return
  clickAnswer(round)
  cy.contains('button', /Next|Finish/).click()
  playRounds(n - 1, round + 1)
}

describe('<SentenceBuilderGame /> integration with sentence-data and ScoreBeads', () => {
  beforeEach(() => {
    cy.window().then(win => {
      cy.stub(win.HTMLAudioElement.prototype, 'play').resolves().as('play')
      cy.spy(win, 'Audio').as('AudioCtor')
      cy.stub(win.Math, 'random').returns(0)
    })
    cy.mount(
      <MantineProvider>
        <SentenceBuilderGame />
      </MantineProvider>
    )
  })

  it('[Audio] selecting a choice plays the clip returned by audioFor, when one exists', () => {
    choices().first().then($btn => {
      const word = {mikmaq: $btn.text().trim(), english: ''}
      const src = audioFor(word)
      cy.wrap($btn).click()
      if (src) {
        cy.get('@AudioCtor').should('have.been.calledWith', src)
        cy.get('@play').should('have.been.calledOnce')
      } else {
        cy.get('@play').should('not.have.been.called')
      }
    })
  })

  it('[Score] a correct first attempt increments the score and renders one more bead', () => {
    beads().should('not.exist')
    clickAnswer(0)
    beads().should('have.length', 1)
  })

  it('[Score] a correct answer after a wrong attempt does not increment the score', () => {
    const answer = answerFor(0)
    choices().filter((_, el) => el.textContent?.trim() !== answer).first().click()
    clickAnswer(0)
    cy.contains('button', /Next|Finish/).should('be.visible')
    beads().should('not.exist')
  })

  it('[Replay] finishing all rounds shows the completion view and Play again resets it', () => {
    playRounds(SENTENCES.length)
    cy.get('[data-cy="sentence-finished"]').should('be.visible')
    cy.contains(`You built ${SENTENCES.length} of ${SENTENCES.length} sentences!`).should('be.visible')
    beads().should('have.length', SENTENCES.length)

    cy.contains('button', 'Play again').click()
    cy.get('[data-cy="sentence-finished"]').should('not.exist')
    cy.contains(`1 / ${SENTENCES.length}`).should('be.visible')
    choices().should('have.length', 3)
    beads().should('not.exist')
  })
})
