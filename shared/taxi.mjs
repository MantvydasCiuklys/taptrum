export const flightTarget = 75

// Keep the comparison exact even when the displayed percentage is rounded.
export function flightStatus({ hits, total } = { hits:0, total:0 }) {
  return {
    accuracy: total ? Number((100 * hits / total).toFixed(1)) : 0,
    onTime: total > 0 && 100 * hits >= flightTarget * total,
  }
}

// The steering wheel is the only control whose options are directions.
// Every other console gets a private street-to-setting key each junction.
export const taxiControls = [
  { title: 'Steering', buttons: ['Left', 'Straight', 'Right'] },
  { title: 'Speed', buttons: ['20', '40', '60'], unit: 'km/h' },
  { title: 'Wipers', buttons: ['Off', 'Slow', 'Fast'] },
  { title: 'Radio', buttons: ['Jazz', 'Pop', 'Rock'] },
  { title: 'Climate', buttons: ['18°', '21°', '24°'] },
  { title: 'Gearbox', buttons: ['1st', '2nd', '3rd'] },
  { title: 'Horn', buttons: ['Silent', 'Beep', 'Honk'] },
  { title: 'Lights', buttons: ['Low', 'High', 'Fog'] },
  { title: 'Windows', buttons: ['Shut', 'Half', 'Open'] },
  { title: 'Drive mode', buttons: ['Eco', 'City', 'Sport'] },
  { title: 'Taxi meter', buttons: ['Day', 'Night', 'Zone'] },
  { title: 'Fan', buttons: ['Low', 'Mid', 'High'] },
]
