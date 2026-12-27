/** Eight accents that stay legible on the warm paper background. */
export const TEAM_COLORS = [
  '#2f6f5e',
  '#984c1c',
  '#3f5f8f',
  '#7e4c83',
  '#4e682c',
  '#a8474a',
  '#816015',
  '#4b6a72',
] as const

export const teamColor = (index: number) =>
  TEAM_COLORS[index % TEAM_COLORS.length]
