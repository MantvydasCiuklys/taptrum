import {Component} from 'react'
import type {ReactNode} from 'react'
import type {Socket} from 'socket.io-client'
import {reloadOnce} from './reloadOnce'

type Props={children:ReactNode;step?:string;socket?:Socket;returnLobby?:()=>void}
type State={failed:boolean;reloading:boolean;step?:string}

// One broken screen shouldn't end the night. Reload first, because the tab
// may be older than the server. If that doesn't help, wait for the next step
// of the game and try to draw that instead.
export class Safety extends Component<Props,State>{
  state:State={failed:false,reloading:false,step:this.props.step}
  static getDerivedStateFromError(){return {failed:true}}
  static getDerivedStateFromProps({step}:Props,state:State){
    return step===state.step?null:{step,failed:false}
  }
  componentDidCatch(error:unknown){
    // File names and line numbers only. The message can quote an answer.
    const {name='',stack=''}=error instanceof Error?error:{}
    const lines=[...stack.matchAll(/([\w.-]+:\d+:\d+)\)?$/gm)].slice(0,5).map(match=>match[1])
    this.props.socket?.emit('broken',{name,lines})
    // Leave a moment for the report to go out.
    if(reloadOnce(200))this.setState({reloading:true})
  }
  render(){
    if(!this.state.failed)return this.props.children
    if(this.state.reloading)return <main className="loading" role="status">Reloading…</main>
    return <main className="loading">
      <p role="alert">{this.props.step?'This screen didn’t load. You’re still in the room.':'Something went wrong.'}</p>
      <button className="primary" onClick={()=>location.reload()}>Reload</button>
      {this.props.returnLobby&&<button className="text-button" onClick={this.props.returnLobby}>Back to lobby</button>}
    </main>
  }
}
