/// <reference types="cypress" />

/**
 * Integration Test, (CH-IT-1 which was unnamed prior) 
 * 
 * Author: Caleb Halverson (AI Assisted)
 * 
 * Test driver: cypress/component/GridControlsIntegration.cy.tsx and controls
 * WordGrid.tsx and WordControls.tsx files,
 * which imports both components, creates the test data and callback studs,
 * mounts the components together, simulates user interactions and checks the results.
 * It checks if the components work when used in tandem and not just by themselves.
 * 
 */

import React from 'react'
import { mount } from 'cypress/react'
import { MantineProvider } from '@mantine/core'

import { WordGrid } from '../../packages/front-end/src/pages/matching-game/WordGrid'
import { WordControls } from '../../packages/front-end/src/pages/matching-game/WordControls'

describe('WordGrid and WordControls Integration Test', () => {

  const testWords = [
    {
      mikmaq: "Ni'n",
      english: 'Me',
      imagePath: "packages/front-end/src/assets/images/words/ni'n.jpeg",
      startMonth: 'September'
    },
    {
      mikmaq: "Teluisi",
      english: 'My name is',
      imagePath: "packages/front-end/src/assets/images/words/teluisi.png",
      startMonth: 'September'
    },
    null,
    null,
    null,
    null,
    null,
    null,
    null
  ]

  let handleSelection: any
  let playAudio: any

  beforeEach(() => {
    handleSelection = cy.stub().as('handleSelection')
    playAudio = cy.stub().as('playAudio')

    mount(
      <MantineProvider>
        <>
          <WordControls
            displayText="Test Word One"
            roundDisplay="Round 1 / 3"
            playAudio={playAudio}
          />

          <WordGrid
            words={testWords}
            handleSelection={handleSelection}
          />
        </>
      </MantineProvider>
    )
    cy.get('@handleSelection').should('exist')
    cy.get('@playAudio').should('exist')
  })

  describe('Component Rendering', () => {

    it('should render WordGrid and WordControls together', () => {
      cy.contains('Test Word One').should('be.visible')
      cy.contains('Round 1 / 3').should('be.visible')
      cy.contains('Play Audio').should('be.visible')
    })

    it('should display the available image in WordGrid', () => {
      cy.get('img[data-image-path]')
        .should('have.length', 2)
    })

    it('should display placeholder images for empty grid spaces', () => {
      cy.get('img[alt="Placeholder"]')
        .should('have.length', 7)
    })

  })

  describe('WordGrid Interaction', () => {

    it('should trigger the selection callback when the first image is clicked', () => {
      cy.get('img[data-image-path]')
        .eq(0)
        .click({ force: true })

      cy.get('@handleSelection')
        .should('have.been.calledOnceWith',
          "packages/front-end/src/assets/images/words/ni'n.jpeg"
        )
    })

    it('should trigger the selection callback when the second image is clicked', () => {
      cy.get('img[data-image-path]')
        .eq(1)
        .click({ force: true })

      cy.get('@handleSelection')
        .should('have.been.calledOnceWith',
          'packages/front-end/src/assets/images/words/teluisi.png'
        )
    })

    it('should not trigger selection when a placeholder is clicked', () => {
      cy.get('img[alt="Placeholder"]')
        .first()
        .click({ force: true })

      cy.get('@handleSelection')
        .should('not.have.been.called')
    })

  })

  describe('WordControls Interaction', () => {

    it('should display the current word and round information', () => {
      cy.contains('Test Word One').should('be.visible')
      cy.contains('Round 1 / 3').should('be.visible')
    })

    it('should trigger the audio callback when the button is clicked', () => {
      cy.contains('button', "Mila'si")
        .click()

      cy.get('@playAudio')
        .should('have.been.calledOnce')
    })

  })

  describe('Combined Component Functionality', () => {

    it('should allow image selection while keeping WordControls visible', () => {
      cy.get('img[data-image-path]')
        .eq(0)
        .click({ force: true })

      cy.get('@handleSelection')
        .should('have.been.calledOnce')

      cy.contains('Test Word One').should('be.visible')
      cy.contains('Round 1 / 3').should('be.visible')
      cy.contains('Play Audio').should('be.visible')
    })

    it('should allow audio playback while keeping WordGrid visible', () => {
      cy.contains('button', "Mila'si").click()

      cy.get('@playAudio')
        .should('have.been.calledOnce')

      cy.get('img[data-image-path]')
        .should('have.length', 2)
    })

    it('should allow both components to be interacted with independently', () => {
      cy.get('img[data-image-path]')
        .eq(0)
        .click({ force: true })

      cy.contains('button', "Mila'si").click()

      cy.get('@handleSelection')
        .should('have.been.calledOnce')

      cy.get('@playAudio')
        .should('have.been.calledOnce')
    })

  })
})
