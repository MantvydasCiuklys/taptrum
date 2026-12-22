import type {ComponentType} from 'react'
import type {Socket} from 'socket.io-client'
import type {Props} from '../players'
import type {Game,Room} from '../protocol'
import Signal from './Signal'
import Circuit from './Circuit'
import Spotlight from './Spotlight'
import MoodMap from './MoodMap'
import LastLift from './LastLift'
import WakeRace from './WakeRace'
import BankShot from './BankShot'
import Beacon,{BeaconResult} from './Beacon'
import BaggageCheck,{BagsResult} from './BaggageCheck'
import SealedBids from './SealedBids'
import Callback from './Callback'
import LinkPair from './LinkPair'
import AfterHours from './AfterHours'
import OneEdit from './OneEdit'
import MissingMix from './MissingMix'
import Market from './Market'
import Atlas from './Atlas'
import Jobs from './Jobs'
import Press from './Press'
import Train from './Train'
import Table from './Table'
import Vault,{VaultTotal} from './Vault'
import Shop from './Shop'
import Cross,{CrossResult} from './Cross'
import Sky,{SkyResult} from './Sky'
import Rank,{RankResult} from './Rank'
import Bill,{BillResult} from './Bill'
import Lens,{LensResult} from './Lens'
import Mosaic,{MosaicResult} from './Mosaic'
import Spotted,{SpottedResult} from './Spotted'
import SamePicture,{PictureResult} from './SamePicture'
import Shelf from './Shelf'
import Tales from './Tales'
import Buzzer from './Buzzer'
import Plot,{PlotResult} from './Plot'
import Setlist,{SetlistResult} from './Setlist'
import Curio from './Curio'
import Interval from './Interval'
import Recall from './Recall'
import Relay from './Relay'
import FrameJob from './FrameJob'
import NoEcho from './NoEcho'
import Perform from './Perform'
import Flip from './Flip'
import Sync from './Sync'
import Party from './Party'
import Choices from './Choices'
import Taxi,{TaxiResult} from './Taxi'
import Poll from './Poll'
import PhotoRound from './PhotoRound'
import Dub from './Dub'
import Intro from './Intro'
import Estimate from './Estimate'
import Identity from './Identity'
import Imposter from './Imposter'
import Sketch from './Sketch'
import Timeline from './Timeline'

type Screens={
  // Plays a round and shows its answer, on both phones and the shared screen.
  Round:ComponentType<Props & {socket?:Socket}>
  // Replaces the usual winner or group total on the final screen.
  Result?:ComponentType<{room:Room}>
}

export const screens:Record<Game,Screens>={
  frame:{Round:FrameJob},
  echo:{Round:NoEcho},
  flip:{Round:Flip},
  wake:{Round:WakeRace},
  callback:{Round:Callback},
  link:{Round:LinkPair},
  bid:{Round:SealedBids},
  beacon:{Round:Beacon,Result:BeaconResult},
  bags:{Round:BaggageCheck,Result:BagsResult},
  parcel:{Round:AfterHours},
  bank:{Round:BankShot},
  lift:{Round:LastLift},
  picture:{Round:SamePicture,Result:PictureResult},
  mood:{Round:MoodMap},
  quiz:{Round:Choices},
  imposter:{Round:Imposter},
  draw:{Round:Sketch},
  identity:{Round:Identity},
  likely:{Round:Choices},
  estimate:{Round:Estimate},
  dilemma:{Round:Choices},
  timeline:{Round:Timeline},
  readroom:{Round:Party},
  punchline:{Round:Party},
  whosaid:{Round:Party},
  mime:{Round:Perform},
  sync:{Round:Sync},
  describe:{Round:Perform},
  relay:{Round:Relay},
  signal:{Round:Signal},
  interval:{Round:Interval},
  recall:{Round:Recall},
  market:{Round:Market},
  circuit:{Round:Circuit},
  edit:{Round:OneEdit},
  mix:{Round:MissingMix},
  spotlight:{Round:Spotlight},
  atlas:{Round:Atlas},
  jobs:{Round:Jobs},
  press:{Round:Press},
  train:{Round:Train},
  table:{Round:Table},
  vault:{Round:Vault,Result:VaultTotal},
  mosaic:{Round:Mosaic,Result:MosaicResult},
  museum:{Round:Curio},
  spotted:{Round:Spotted,Result:SpottedResult},
  setlist:{Round:Setlist,Result:SetlistResult},
  plot:{Round:Plot,Result:PlotResult},
  buzzer:{Round:Buzzer},
  shelf:{Round:Shelf},
  tales:{Round:Tales},
  lens:{Round:Lens,Result:LensResult},
  bill:{Round:Bill,Result:BillResult},
  rank:{Round:Rank,Result:RankResult},
  sky:{Round:Sky,Result:SkyResult},
  cross:{Round:Cross,Result:CrossResult},
  poll:{Round:Poll},
  taxi:{Round:Taxi,Result:TaxiResult},
  photo:{Round:PhotoRound},
  dub:{Round:Dub},
  intro:{Round:Intro},
  shop:{Round:Shop},
}
