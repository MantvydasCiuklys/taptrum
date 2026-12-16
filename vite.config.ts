import {defineConfig,loadEnv} from 'vite'
import {clerkOrigin} from './scripts/clerk-config.mjs'
import react from '@vitejs/plugin-react'
import {readdirSync} from 'node:fs'

const clips=readdirSync('public/motion').filter(file=>file.endsWith('.webm')).map(file=>file.slice(0,-5))
export default defineConfig(({mode})=>({
  plugins:[react()],
  define:{
    __MOTION_CLIPS__:JSON.stringify(clips),
    __CLERK_ORIGIN__:JSON.stringify(clerkOrigin(loadEnv(mode,process.cwd(),'VITE_'))),
  },
}))
