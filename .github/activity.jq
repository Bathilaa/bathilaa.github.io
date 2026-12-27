# GitHub's answer -> {"total":142,"days":{"2026-07-05":2}}: how busy each day was, 1 to 4, leaving out days with nothing
.data.user.contributionsCollection.contributionCalendar
| {total: .totalContributions,
   days: ([.weeks[].contributionDays[] | select(.contributionCount > 0)
     | {(.date): {FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4}[.contributionLevel]}] | add // {})}
| if .total == null then error("no contributions in the answer") else . end
