/// <reference types="cypress" />

/**
 * Component Tests for CreateWordModal (manual test, MT-A)
 *
 * These tests verify the isolated behavior of the Add words popup:
 * - The Count prompt is shown with a default of 1
 * - The Word table shows exactly N rows after N is submitted
 * - Empty required cells get a red border and no words are sent
 * - Valid rows send one request per word and close the popup
 *
 * The API is stubbed with cy.intercept, so no server is needed.
 *
 * Author:
 * Nam Anh Nguyen
 */

import {MantineProvider} from '@mantine/core'
import {createMemoryRouter, RouterProvider} from 'react-router'

import {CreateWordModal} from '@/pages/admin/CreateWord.modal'

// "Red border" as defined in the requirements: red channel >= 150, green and blue channels <= 100
const isRed = (color: string) => {
  const [r, g, b] = color.match(/\d+/g)!.map(Number)
  return r >= 150 && g <= 100 && b <= 100
}

type Label = 'starting month' | "Mi'kmaq word" | 'English word' | 'image' | 'audio'
const allLabels: Label[] = ['starting month', "Mi'kmaq word", 'English word', 'image', 'audio']

const cell = (row: number, label: Label) => cy.get(`[aria-label="Row ${row} ${label}"]`)

const expectRedBorder = (row: number, label: Label, red: boolean) =>
  cell(row, label).should($el => {
    expect(isRed($el.css('border-top-color')), `row ${row} ${label} red border`).to.equal(red)
  })

const countInput = () =>
  cy
    .contains('label', 'How many words')
    .invoke('attr', 'for')
    .then(id => cy.get(`[id="${id}"]`))

const popupRows = () => cy.get('[role="dialog"] tbody tr')

const chooseFile = (row: number, index: 0 | 1, fileName: string, mimeType: string) =>
  popupRows()
    .eq(row - 1)
    .find('input[type="file"]')
    .eq(index)
    .selectFile({contents: Cypress.Buffer.from('test'), fileName, mimeType}, {force: true})

const fillRow = (row: number, word: {month: string; mikmaq: string; english: string}) => {
  cell(row, 'starting month').click()
  cy.contains('[role="option"]', word.month).click()
  cell(row, "Mi'kmaq word").type(word.mikmaq)
  cell(row, 'English word').type(word.english)
  chooseFile(row, 0, 'word.png', 'image/png')
  chooseFile(row, 1, 'word.mp3', 'audio/mpeg')
}

// open the popup, submit the count and show the Word table
const openWordTable = (count: number) => {
  countInput().clear().type(String(count))
  cy.contains('button', 'Continue').click()
  popupRows().should('have.length', count)
}

describe('<CreateWordModal />', () => {
  beforeEach(() => {
    cy.intercept('POST', '**/api/words', {statusCode: 201, body: {}}).as('createWord')

    const router = createMemoryRouter(
      [
        {
          path: '/',
          element: <CreateWordModal opened onClose={cy.stub().as('onClose')} />,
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

  it('shows the Count prompt with a default of 1', () => {
    cy.contains('How many words do you want to add?').should('be.visible')
    countInput().should('have.value', '1')
    cy.contains('button', 'Continue').should('be.enabled')
  })

  it('shows exactly N rows in the Word table after N is submitted', () => {
    openWordTable(3)

    // the five fields are the columns of the table
    for (const heading of ['Starts in', "Mi'kmaq", 'English', 'Image', 'Audio']) {
      cy.contains('[role="dialog"] th', heading).should('exist')
    }
    // the Count prompt is replaced by the table
    cy.contains('How many words do you want to add?').should('not.exist')
  })

  it('gives empty required cells a red border and sends no words', () => {
    openWordTable(2)
    fillRow(1, {month: 'September', mikmaq: "Ni'n", english: 'I'})
    cell(2, "Mi'kmaq word").type('Aqq')

    // nothing is highlighted before Create words is selected
    expectRedBorder(2, 'English word', false)

    cy.contains('button', 'Create words').click()

    // row 2: only the Mi'kmaq cell is filled in, the other four cells are red
    expectRedBorder(2, "Mi'kmaq word", false)
    for (const label of ['starting month', 'English word', 'image', 'audio'] as Label[]) {
      expectRedBorder(2, label, true)
    }
    // row 1 is complete, so none of its cells are red
    for (const label of allLabels) {
      expectRedBorder(1, label, false)
    }

    cy.contains('1 word has missing fields').should('be.visible')
    cy.get('@createWord.all').should('have.length', 0)
    cy.get('@onClose').should('not.have.been.called')
    // the popup stays open
    popupRows().should('have.length', 2)
  })

  it('sends one request per word and closes the popup when every row is valid', () => {
    openWordTable(2)
    fillRow(1, {month: 'September', mikmaq: "Ni'n", english: 'I'})
    fillRow(2, {month: 'October', mikmaq: 'Aqq', english: 'And'})

    cy.contains('button', 'Create words').click()

    cy.wait('@createWord').then(({request}) => {
      expect(request.headers['content-type']).to.include('multipart/form-data')
    })
    cy.wait('@createWord')
    cy.get('@createWord.all').should('have.length', 2)
    cy.get('@onClose').should('have.been.calledOnce')
  })
})
