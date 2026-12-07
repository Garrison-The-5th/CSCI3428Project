/// <reference types="cypress" />

/**
 * Component test for Flashcards (STPP LJ-CT-2)
 *
 * Checks the front of the card (image and audio only), flipping to the word and
 * its meaning, and that Review mode keeps the answer buttons disabled until the
 * card is flipped. Audio playback and the image/audio requests are stubbed.
 *
 * Author: Liam Jay
 * AI assisted.
 * 
 * Comment on quality of AI generation: 
 * This test covers all three behaviours planned in the STPP, and the test cases
 * passed on the first run without any changes to the test code. It tests the behaviour
 * by using one sample word with stubbed audio and media request, so it may not verify
 * real media, layout, or a larger deck.
 */

import {MantineProvider} from '@mantine/core'
import React from 'react'

import {Flashcards} from '@/components/Flashcards'
import type {Word} from '@/types'

const word = {
  id: 'word-1',
  mikmaq: "l'mu'j",
  english: 'dog',
  imagePath: 'test-image.png',
  audioPath: 'test-audio.mp3'
} as Word

const CARD = '[aria-label="Flip card"]'

// Click near the top of the card, away from the audio button
const flip = () => cy.get(CARD).click('top')

describe('<Flashcards />', () => {
  beforeEach(() => {
    // Review progress and tags are saved in localStorage
    cy.clearLocalStorage()
    cy.intercept('GET', '**/public/**', {statusCode: 200, body: ''})
    cy.window().then(win => {
      cy.stub(win.HTMLMediaElement.prototype, 'play').resolves().as('play')
    })
    cy.mount(
      <MantineProvider>
        <Flashcards words={[word]} onExit={cy.stub()} />
      </MantineProvider>
    )
  })

  it('shows only the image and audio on the front, and plays audio on demand', () => {
    cy.get(CARD).within(() => {
      cy.get('img').should('have.attr', 'src').and('include', word.imagePath)
      cy.get('audio').should('have.attr', 'src').and('include', word.audioPath)
    })
    cy.get(CARD).should('not.contain.text', word.mikmaq).and('not.contain.text', word.english)

    // Nothing plays until the button is clicked
    cy.get('@play').should('not.have.been.called')
    cy.get('[aria-label="Play audio"]').click()
    cy.get('@play').should('have.been.calledOnce')

    // Playing audio does not flip the card
    cy.get(CARD).find('img').should('exist')
  })

  it("flips to show the Mi'kmaq word and its translation", () => {
    flip()
    cy.get(CARD).should('contain.text', word.mikmaq).and('contain.text', word.english)
    cy.get(CARD).find('img').should('not.exist')

    // Flipping again returns to the front
    flip()
    cy.get(CARD).find('img').should('exist')
    cy.get(CARD).should('not.contain.text', word.english)
  })

  it('disables the Review answer buttons until the card is flipped', () => {
    cy.contains('label', 'Review').click()
    cy.contains('button', 'Knew it').should('be.disabled')
    cy.contains('button', "Didn't know").should('be.disabled')

    flip()
    cy.contains('button', 'Knew it').should('be.enabled')
    cy.contains('button', "Didn't know").should('be.enabled')
  })
})
