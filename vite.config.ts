import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
import {readdirSync} from 'node:fs'

const clips=readdirSync('public/motion').filter(file=>file.endsWith('.webm')).map(file=>file.slice(0,-5))
export default defineConfig({
  plugins:[react()],
  define:{__MOTION_CLIPS__:JSON.stringify(clips)},
})
