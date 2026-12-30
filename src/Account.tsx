import { Component, useEffect } from 'react'
import { Show, SignInButton, useAuth, UserButton } from '@clerk/react'
import { CircleUserRound } from 'lucide-react'
import { ClerkHost } from './ClerkHost'
import { chosenGroup, session } from './groups'
import './account.css'

function ShareSession() {
  const { isSignedIn, getToken } = useAuth()
  useEffect(() => {
    session.set(isSignedIn ? () => getToken() : null)
    if (isSignedIn === false) chosenGroup.set(null)
    return () => session.set(null)
  }, [isSignedIn])
  return null
}

// Keep account errors local. Joining, hosting and reconnecting use room seats
// and must work even when the identity provider is unavailable.
export default class Account extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }

  render() {
    if (this.state.failed) return null
    return <ClerkHost>
      <ShareSession/>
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
    </ClerkHost>
  }
}
