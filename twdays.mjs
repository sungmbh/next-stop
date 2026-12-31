// Weekdays that are public holidays in Taiwan, when buses and the MRT run like on a Sunday. No screen code here.
// From the government's office calendar for 2027 (Directorate-General of Personnel Administration), including the
// weekdays given off in place of a holiday on a weekend. Add each new year when it comes out, usually by June.
const KNOWN={2027:'01-01 02-04 02-05 02-08 02-09 02-10 03-01 04-05 04-06 04-30 06-09 09-15 09-28 10-11 10-25 12-24 12-31'.split(' ')};
// A year that isn't in the list yet: only the holidays that never move.
const FIXED='01-01 02-28 04-04 05-01 09-28 10-10 10-25 12-25'.split(' ');
export function dayOff(t){const [year,...rest]=new Date(t+288e5).toISOString().slice(0,10).split('-');return (KNOWN[year]||FIXED).includes(rest.join('-'));}
