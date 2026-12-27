import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { App } from '../src/interface/App'

test('het startscherm toont de applicatienaam en ontwikkelstatus', () => {
  const page = renderToStaticMarkup(<App />)
  expect(page).toContain('<h1>Unintended</h1>')
  expect(page).toContain('Ontwikkelversie')
})
