import type {Socket} from 'socket.io-client'

const quick=4000
const patient=20000

// While the server restarts, a request can hang at the proxy for 16 seconds
// before it fails. The new server is up long before that, so give up on the
// first tries early. Later tries get enough time for a very slow network, and
// so does a device that has yet to connect, which has no restart to wait out.
export function retryQuickly<S extends Pick<Socket,'io'>>(socket:S):S{
  let connected=false
  socket.io.on('open',()=>{connected=true})
  socket.io.on('reconnect_attempt',attempt=>socket.io.timeout(connected&&attempt<=3?quick:patient))
  return socket
}
