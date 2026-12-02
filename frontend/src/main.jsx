import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { ThemeProvider } from './context/ThemeContext'
import { TimeRangeProvider } from './context/TimeRangeContext'
import { ClerkProvider } from '@clerk/react'  // ✅ ye sahi hai

const clerkPublishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || ''

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ClerkProvider publishableKey={clerkPublishableKey}>
      <ThemeProvider>
        <TimeRangeProvider>
          <App />
        </TimeRangeProvider>
      </ThemeProvider>
    </ClerkProvider>
  </StrictMode>,
)