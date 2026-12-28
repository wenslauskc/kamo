import { dstr, daysTo, getP, getS, myName, now, sub } from './data';

/** What Kamo says from the perch: his own words, never a made-up quote from somebody famous. */
export const LINES = [
  'One page. Then see how you feel.',
  'You don’t have to finish. You only have to start.',
  'Ten honest minutes beat an hour of planning to.',
  'The hard part is opening the book. Let’s do that now.',
  'Slow is fine. I’m a chameleon. I should know.',
  'The version of you who passes is built on days like this.',
  'Confused is what learning feels like halfway through.',
  'Every expert once read this page for the first time.',
  'You’ve understood harder things than this.',
  'Read it like someone will ask you about it. Someone will.',
  'A little today saves a long night later.',
  'Nobody sees this part. It still counts the most.',
  'What you read today, you won’t have to fear tomorrow.',
  'Put the phone face down after this. I’ll wait.',
  'Small and daily wins. Look at how I walk.',
  'Your future self is already thanking you.',
  'You’re not behind. You’re on your way.',
  'Turn one “I don’t get it” into “oh, that’s it” today.',
  'Hold on to it like I hold this branch.',
  'Motivation comes after you start, not before.',
  'Read one paragraph. Say it back in your own words.',
  'Somebody is counting on the person you’re becoming.',
  'You can be tired and still do ten minutes.',
  'Knowledge is the one thing nobody can take off you.',
  'I can look two ways at once. You only need to look at one page.',
];
const EARLY = ['The world is quiet. This hour is yours.', 'Up before the noise. That’s an advantage.', 'Read now, and the day already went well.'];
const LATE = ['One last page, then sleep. Sleep is study too.', 'Finish the thought, not the book. Then rest.'];
let last = '';
const pick = (l: string[]) => { const o = l.filter((x) => x !== last); return (last = o[Math.floor(Math.random() * o.length)]); };
/** Fits the moment first (an exam close by, dawn, a good day so far), then anything from the list. */
export function line(n = 0) {
  const P = getP(), T = dstr(), m = now(), fit: string[] = [], e = P.exams.find((x) => x.date >= T), d = e ? daysTo(T, e.date) : 99;
  const who = myName();
  if (who) fit.push(`${who}, one page. Then see how you feel.`, `I kept your place, ${who}. Shall we?`, `You’ve got this, ${who}. Ten minutes, starting now.`);
  if (e && d > 0 && d <= 21) fit.push(`${d} ${d === 1 ? 'day' : 'days'} to ${sub(e.sub).name}. Every page now is worth two later.`);
  if (e && d === 0) fit.push('You did the work. Read slowly, breathe, begin.');
  if ((getS().days[T]?.m || 0) >= 20) fit.push('You already showed up today. That’s who you are now.');
  if (m >= 240 && m < 450) fit.push(...EARLY);
  if (m >= 1290 || m < 180) fit.push(...LATE);
  return pick(fit.length && n % 2 === 0 ? fit : LINES);
}
