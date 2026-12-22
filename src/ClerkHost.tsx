import type {ReactNode} from 'react'
import {ClerkProvider} from '@clerk/react'

export function ClerkHost({children}:{children:ReactNode}){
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
    }}>{children}</ClerkProvider>
}
