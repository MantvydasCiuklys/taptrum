export const holidayTopic='Winter holidays'

// December and the first week of January, when a host is likely to want it.
export function inHolidaySeason(today=new Date()){
  return today.getMonth()===11||(today.getMonth()===0&&today.getDate()<8)
}
