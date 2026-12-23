// People often search for a party game they already know. Point them to the closest ones here.
/** @type {[names:string, games:string[]][]} */
const similar=[
  ['pictionary|draw something|skribbl|skribblio|skribbl io|win lose or draw',['draw','relay','frame']],
  ['gartic|gartic phone|telestrations|broken telephone|telephone|chinese whispers|broken picturephone|eat poop you cat',['relay','draw','picture']],
  ['drawful|fake artist|a fake artist goes to new york',['frame','draw','imposter']],
  ['taboo|articulate|catch phrase|catchphrase|password',['describe','flip','link']],
  ['charades|guesstures|reverse charades',['mime','callback','flip']],
  ['fishbowl|monikers|times up|salad bowl',['callback','mime','describe']],
  ['heads up|hedbanz|headbands|psych',['flip','identity','describe']],
  ['20 questions|twenty questions|akinator',['identity','flip','lens']],
  ['codenames|decrypto|so clover',['link','echo','sync']],
  ['just one',['echo','link','sync']],
  ['wavelength',['mood','rank','spotlight']],
  ['the mind|hanabi|the crew',['sky','sync','beacon']],
  ['among us|spyfall|undercover|chameleon|the chameleon|insider|secret agent|spy',['imposter','parcel','edit']],
  ['mafia|werewolf|secret hitler|the resistance|avalon|one night ultimate werewolf|traitors|the traitors|coup',['parcel','imposter','edit']],
  ['clue|cluedo',['train','parcel','edit']],
  ['jackbox|jackbox party pack',['punchline','frame','museum','quiz']],
  ['quiplash|cards against humanity|cah|apples to apples|what do you meme|joking hazard|mad libs',['punchline','dub','jobs']],
  ['fibbage|balderdash|dictionary|bluff the listener|call my bluff',['museum','edit','tales']],
  ['dixit|mysterium',['frame','mood','photo']],
  ['kahoot|jeopardy|trivial pursuit|who wants to be a millionaire|millionaire|pub quiz|buzz|sporcle|the chase',['quiz','buzzer','vault']],
  ['wits and wagers|wits wagers',['vault','estimate','quiz']],
  ['family feud|family fortunes|pointless',['poll','sync','readroom']],
  ['price is right|the price is right',['estimate','bid','poll']],
  ['geoguessr|worldle|globle',['atlas','quiz']],
  ['timeline|chronology|hitster',['timeline','quiz','intro']],
  ['name that tune|songpop|beat shazam|heardle|spotify',['intro','setlist','mix']],
  ['karaoke|singstar',['setlist','intro','mix']],
  ['never have i ever',['readroom','whosaid','likely']],
  ['truth or dare|were not really strangers',['spotlight','whosaid','tales']],
  ['two truths and a lie|2 truths 1 lie',['tales','edit','whosaid']],
  ['would you rather|this or that|red flags|kiss marry kill',['dilemma','rank','mood']],
  ['paranoia|whos most likely to|picolo',['likely','spotlight','dilemma']],
  ['newlywed|the newlywed|mr and mrs|how well do you know me',['spotlight','mood','whosaid']],
  ['scattergories|stop the bus|city country river|name place animal thing|tapple|5 second rule|five second rule',['cross','echo','sync']],
  ['boggle|scrabble|wordle|bananagrams|hangman|word chain|shiritori|crossword',['circuit','cross','describe']],
  ['simon|simon says|memory match|concentration',['recall','shelf','press']],
  ['kims',['shelf','recall']],
  ['overcooked|keep talking and nobody explodes|spaceteam',['signal','bags','taxi','market']],
  ['mario kart|mario party|karting|kart',['wake','taxi','bank']],
  ['catan|monopoly|poker|liars dice|perudo',['bid','lift','table']],
  ['adult|18|dirty|nsfw|spicy|after dark',['flip']],
]
const known=similar.flatMap(([names,games])=>names.split('|').map(name=>({name,games})))

const bare=(/** @type {string} */ text)=>text.replace(/^(?:the|a) /,'').replace(/ (?:the|party|board|card)$/,'')

/** Games like the one named. Names still being typed count from four letters.
 * @param {string} text normalized search text
 * @returns {{exact:boolean, games:string[]} | undefined} */
export function similarTo(text){
  const name=bare(text)
  const exact=known.find(known=>bare(known.name)===name)
  if(exact)return {exact:true,games:exact.games}
  const partial=name.length>3&&known.find(known=>bare(known.name).startsWith(name))
  return partial?{exact:false,games:partial.games}:undefined
}

/** Every name in the list, for spelling corrections. */
export const knownNames=known.map(({name})=>name)

/** One slip is a wrong, missing, extra or swapped letter.
 * @param {string} a @param {string} b */
function slips(a,b){
  let older=/** @type {number[]} */([]), above=Array.from({length:b.length+1},(_,i)=>i)
  for(let i=1;i<=a.length;i++){
    const row=[i]
    for(let j=1;j<=b.length;j++){
      row[j]=Math.min(above[j]+1,row[j-1]+1,above[j-1]+Number(a[i-1]!==b[j-1]))
      if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])row[j]=Math.min(row[j],older[j-2]+1)
    }
    older=above
    above=row
  }
  return above[b.length]
}

/** The word that was probably meant. Short words are left alone, because
 * one letter turns most of them into another real word.
 * @param {string} word @param {Iterable<string>} words */
export function respell(word,words){
  if(word.length<5)return undefined
  let best, fewest=word.length<9?2:3
  for(const candidate of words){
    if(candidate[0]!==word[0]||candidate.length<4||Math.abs(candidate.length-word.length)>=fewest)continue
    const distance=slips(word,candidate)
    if(distance<fewest){best=candidate;fewest=distance}
  }
  return best
}
