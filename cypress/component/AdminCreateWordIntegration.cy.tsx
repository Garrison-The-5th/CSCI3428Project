/// <reference types="cypress" />

/**
 * Integration Test IT-1: AdminPage + CreateWordModal (top-down)
 *
 * The parent component (AdminPage) is mounted with its real child (CreateWordModal).
 * The driver replaces everything below and around them:
 * - the route loader returns stubbed data (an administrator and an in-memory list of words)
 * - the API is stubbed with cy.intercept; the stub for POST /api/words adds the created word to
 *   the in-memory list, so the refreshed Admin table shows it
 *
 * The real server, the database and the rest of the system are not part of this test.
 *
 * Run alone:
 * npx cypress run --component --spec cypress/component/AdminCreateWordIntegration.cy.tsx
 *
 * Author:
 * Nam Anh Nguyen
 */

import {MantineProvider} from '@mantine/core'
import {createMemoryRouter, RouterProvider} from 'react-router'

import type {Word} from '@/types'

import {AdminPage} from '@/pages/admin/Admin.page'

// ---- driver: stubbed data ----

const existingWord: Word = {
  id: 'word-1',
  mikmaq: "Ni'n",
  english: 'I',
  startMonth: 'September',
  imagePath: 'nin.png',
  audioPath: 'nin.mp3',
  createdAt: '2025-09-01T00:00:00.000Z',
  userId: 'user-1'
}

// words the administrator types in, in row order; the POST stub adds them to the list in this order
const newWords = [
  {month: 'October', mikmaq: 'Aqq', english: 'And'},
  {month: 'November', mikmaq: 'Kesalk', english: 'I love'}
]

let words: Word[] = []
let posted = 0

// ---- helpers ----

const cell = (row: number, label: string) => cy.get(`[aria-label="Row ${row} ${label}"]`)

const countInput = () =>
  cy
    .contains('label', 'How many words')
    .invoke('attr', 'for')
    .then(id => cy.get(`[id="${id}"]`))

const popupRows = () => cy.get('[role="dialog"] tbody tr')

// rows of the Admin table (the table that is not inside the popup)
const adminRows = () =>
  cy
    .get('table')
    .filter((_, el) => !el.closest('[role="dialog"]'))
    .find('tbody tr')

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

const openWordTable = (count: number) => {
  cy.contains('button', 'Add words').click()
  countInput().clear().type(String(count))
  cy.contains('button', 'Continue').click()
  popupRows().should('have.length', count)
}

describe('Integration: <AdminPage /> + <CreateWordModal />', () => {
  beforeEach(() => {
    words = [existingWord]
    posted = 0

    // image and audio files of the listed words
    cy.intercept('GET', '**/public/**', {statusCode: 200, body: ''})

    // stubbed API: creating a word adds it to the in-memory list
    cy.intercept('POST', '**/api/words', req => {
      const {mikmaq, english, month} = newWords[posted++]
      const created: Word = {
        id: `new-${posted}`,
        mikmaq,
        english,
        startMonth: month as Word['startMonth'],
        imagePath: 'new.png',
        audioPath: 'new.mp3',
        createdAt: new Date().toISOString(),
        userId: 'user-1'
      }
      words.push(created)
      req.reply({statusCode: 201, body: created})
    }).as('createWord')

    // stubbed loader: the administrator and the current list of words
    const router = createMemoryRouter(
      [
        {
          path: '/',
          element: <AdminPage />,
          loader: () => ({user: {id: 'user-1', username: 'admin', name: 'Admin'}, words: [...words]})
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

  it('opens the popup when Add words is selected', () => {
    adminRows().should('have.length', 1)
    cy.get('[role="dialog"]').should('not.exist')

    cy.contains('button', 'Add words').click()

    cy.contains('How many words do you want to add?').should('be.visible')
  })

  it('closes the popup and lists the new words in the Admin table when 2 valid words are created', () => {
    openWordTable(2)
    fillRow(1, newWords[0])
    fillRow(2, newWords[1])

    cy.contains('button', 'Create words').click()

    cy.wait('@createWord')
    cy.wait('@createWord')

    cy.get('[role="dialog"]').should('not.exist')
    adminRows().should('have.length', 3)
    adminRows().contains('td', 'Aqq').should('exist')
    adminRows().contains('td', 'Kesalk').should('exist')
  })

  it('keeps the popup open and adds nothing when a required cell is empty', () => {
    openWordTable(1)

    cy.contains('button', 'Create words').click()

    cy.contains('1 word has missing fields').should('be.visible')
    cy.get('[role="dialog"]').should('be.visible')
    cy.get('@createWord.all').should('have.length', 0)
    adminRows().should('have.length', 1)
  })
})
