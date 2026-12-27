import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './interface/App'
import './interface/style.css'

const root = document.getElementById('root')
if (!root) throw new Error('Het startelement ontbreekt.')
createRoot(root).render(<StrictMode><App /></StrictMode>)
