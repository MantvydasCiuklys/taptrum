export type TaxiSeat={id:string;control:number}
export type TaxiJob={control:number;values:number[];map?:string[];stop?:string;street?:string}
export type TaxiState={
  road:string[]
  crew:TaxiSeat[]
  job?:TaxiJob
  target?:number
  destination?:string
  results?:(TaxiSeat&{answer?:number;correct:number})[]
}
