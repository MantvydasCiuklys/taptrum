import {teamNames} from '../shared/teams.mjs'
import './teams.css'

// A circle and a diamond, so nobody has to tell two colors apart.
export function TeamMark({team,silent=false}:{team:number;silent?:boolean}){
  return <svg className={'team-mark team-'+team} viewBox="0 0 12 12" {...(silent?{'aria-hidden':true}:{role:'img','aria-label':teamNames[team]+' team'})}>
    {team?<path d="M6 .4 11.6 6 6 11.6.4 6Z"/>:<circle cx="6" cy="6" r="5"/>}
  </svg>
}
