// Clip the existing weekly intervals; the scheduling/overlap rules remain in ProgramacionPage.
export function dailyShiftSegments(intervals, day) {
  const start = day * 1440;
  const end = start + 1440;
  return intervals.flatMap(([from,to]) => {
    const left = Math.max(from,start);
    const right = Math.min(to,end);
    return right > left ? [{start:left-start,end:right-start,incoming:from<start,outgoing:to>end}] : [];
  });
}

export function minuteLabel(minutes) {
  return `${String(Math.floor(minutes/60)).padStart(2,'0')}:${String(minutes%60).padStart(2,'0')}`;
}
