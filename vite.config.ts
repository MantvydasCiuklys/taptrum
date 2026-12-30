import {defineConfig,loadEnv} from 'vite'
import {clerkOrigin} from './scripts/clerk-config.mjs'
import {privateMode} from './server/private.mjs'
import react from '@vitejs/plugin-react'
import {readdirSync} from 'node:fs'

export default defineConfig(({mode,command})=>{
  if (privateMode(process.env)) {
    if (command !== 'build') throw Error('RAILWAY_PRIVATE_MODE requires a production build')
    // The marker is the entire build. Never bundle gameplay, public assets or Clerk.
    return {
      publicDir:false,
      build:{modulePreload:false, rolldownOptions:{input:'private.html'}},
    }
  }
  const clips=readdirSync('public/motion').filter(file=>file.endsWith('.webm')).map(file=>file.slice(0,-5))
  return {
    plugins:[react()],
    build:{
      manifest:true,
      // Avoid a separate HTTP request for each tiny icon shared between
      // a few games, without pulling the whole catalog into the entry.
      rolldownOptions:{output:{codeSplitting:{
        inlineChunks:{maxSize:2200,maxDuplicatedSize:16000,exclude:id=>!id.includes('lucide-react')},
      }}},
    },
    define:{
      __MOTION_CLIPS__:JSON.stringify(clips),
      __CLERK_ORIGIN__:JSON.stringify(clerkOrigin(loadEnv(mode,process.cwd(),'VITE_'))),
    },
  }
})
