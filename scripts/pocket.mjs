import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

// Only one public, self-contained game pack goes offline. Generate its
// allowlist from the entry graph, so new builds cannot strand old phones.
export function pocketWorker(){
  return {
    name:'taptrum-pocket',
    apply:'build',
    enforce:'post',
    generateBundle(_,bundle){
      const version=createHash('sha256')
      const files=new Set()
      function include(name){
        if(files.has('/'+name))return
        files.add('/'+name)
        const item=bundle[name]
        const chunk=item?.type==='chunk'
        version.update(name).update(chunk?item.code:item?.source??readFileSync('public/'+name))
        if(!chunk)return
        for(const dependency of [...item.imports,...item.viteMetadata.importedAssets,...item.viteMetadata.importedCss]){
          if(bundle[dependency])include(dependency)
        }
      }
      const entry=Object.values(bundle).find(c=>c.type==='chunk'&&c.facadeModuleId?.endsWith('/pocket.html'))
      if(!entry||!bundle['pocket.html'])this.error('Missing Pocket games entry')
      for(const file of ['pocket.html',entry.fileName,'wordmark.svg','taptrum.svg',
        'games/256/mime.webp','games/256/potato.webp','games/256/imposter.webp'])include(file)
      // Vite records font dependencies in the CSS asset's metadata.
      for(const file of files){
        for(const asset of bundle[file.slice(1)]?.viteMetadata?.importedAssets??[])include(asset)
      }
      const source=readFileSync('src/pocket/worker.js','utf8')
        .replace('__PRECACHE__',JSON.stringify([...files]))
        .replace('__VERSION__',version.digest('hex').slice(0,20))
      this.emitFile({type:'asset',fileName:'pocket-worker.js',source})
    }
  }
}
