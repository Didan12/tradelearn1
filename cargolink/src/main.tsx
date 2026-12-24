import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { I18nProvider } from './lib/i18n'
import { SessionProvider } from './lib/session'
import { ToastProvider } from './components/ui'
import App from './App'
import './index.css'

const qc = new QueryClient({ defaultOptions: { queries: { staleTime: 20000, gcTime: 30 * 60000, retry: 1, refetchOnWindowFocus: false } } })
createRoot(document.getElementById('root')!).render(<StrictMode><QueryClientProvider client={qc}><I18nProvider><ToastProvider><BrowserRouter><SessionProvider><App /></SessionProvider></BrowserRouter></ToastProvider></I18nProvider></QueryClientProvider></StrictMode>)
