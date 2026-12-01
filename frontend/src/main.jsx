import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { ThemeProvider } from './context/ThemeContext'
import { TimeRangeProvider } from './context/TimeRangeContext'
import { GoogleOAuthProvider } from '@react-oauth/google'
import { ClerkProvider } from '@clerk/react'

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || ''
const clerkPublishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || ''

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <GoogleOAuthProvider clientId={googleClientId}>
      <ThemeProvider>
        <TimeRangeProvider>
          <ClerkProvider publishableKey={clerkPublishableKey}>
            <App />
          </ClerkProvider>
        </TimeRangeProvider>
      </ThemeProvider>
    </GoogleOAuthProvider>
  </StrictMode>,
)
