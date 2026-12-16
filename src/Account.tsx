import { Component } from 'react'
import { ClerkProvider, Show, SignInButton, UserButton } from '@clerk/react'
import { CircleUserRound } from 'lucide-react'
import './account.css'

// Keep account errors local. Joining, hosting and reconnecting use room seats
// and must work even when the identity provider is unavailable.
export default class Account extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }

  render() {
    if (this.state.failed) return null
    return <ClerkProvider publishableKey={import.meta.env.VITE_CLERK_PUBLISHABLE_KEY}
      afterSignOutUrl="/"
      appearance={{
        options:{ logoImageUrl:location.origin+'/taptrum.svg' },
        variables:{
          colorPrimary:'#d2ff54',colorPrimaryForeground:'#16190d',
          colorBackground:'#1b1b1e',colorForeground:'#fafafd',
          colorInput:'#262629',colorInputForeground:'#fafafd',
          colorMutedForeground:'#a9a9b3',fontFamily:'Inter, sans-serif',borderRadius:'0.75rem',
        },
      }}>
      <Show when="signed-out">
        <SignInButton mode="modal">
          <button type="button" className="icon account-control" aria-label="Sign in" title="Sign in" aria-haspopup="dialog">
            <CircleUserRound/><span>Sign in</span>
          </button>
        </SignInButton>
      </Show>
      <Show when="signed-in">
        <div className="account-control"><UserButton/></div>
      </Show>
    </ClerkProvider>
  }
}
