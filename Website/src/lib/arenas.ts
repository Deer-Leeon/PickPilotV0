export type NbaTeamAbbr =
  | 'ATL' | 'BOS' | 'BKN' | 'CHA' | 'CHI'
  | 'CLE' | 'DAL' | 'DEN' | 'DET' | 'GSW'
  | 'HOU' | 'IND' | 'LAC' | 'LAL' | 'MEM'
  | 'MIA' | 'MIL' | 'MIN' | 'NOP' | 'NYK'
  | 'OKC' | 'ORL' | 'PHI' | 'PHX' | 'POR'
  | 'SAC' | 'SAS' | 'TOR' | 'UTA' | 'WAS';

export interface NbaArena {
  abbr: NbaTeamAbbr;
  team: string;
  arena: string;
  city: string;
  state: string;
  /** GeoJSON / d3-geo order: [longitude, latitude] */
  coords: [number, number];
  timeZone: string;
  primaryColor: string;
}

export const NBA_ARENAS: Record<NbaTeamAbbr, NbaArena> = {
  ATL: {
    abbr: 'ATL',
    team: 'Atlanta Hawks',
    arena: 'State Farm Arena',
    city: 'Atlanta',
    state: 'GA',
    coords: [-84.3963, 33.7573],
    timeZone: 'America/New_York',
    primaryColor: '#E03A3E',
  },
  BOS: {
    abbr: 'BOS',
    team: 'Boston Celtics',
    arena: 'TD Garden',
    city: 'Boston',
    state: 'MA',
    coords: [-71.0621, 42.3662],
    timeZone: 'America/New_York',
    primaryColor: '#007A33',
  },
  BKN: {
    abbr: 'BKN',
    team: 'Brooklyn Nets',
    arena: 'Barclays Center',
    city: 'Brooklyn',
    state: 'NY',
    coords: [-73.9754, 40.6826],
    timeZone: 'America/New_York',
    primaryColor: '#FFFFFF',
  },
  CHA: {
    abbr: 'CHA',
    team: 'Charlotte Hornets',
    arena: 'Spectrum Center',
    city: 'Charlotte',
    state: 'NC',
    coords: [-80.8392, 35.2251],
    timeZone: 'America/New_York',
    primaryColor: '#00788C',
  },
  CHI: {
    abbr: 'CHI',
    team: 'Chicago Bulls',
    arena: 'United Center',
    city: 'Chicago',
    state: 'IL',
    coords: [-87.6742, 41.8807],
    timeZone: 'America/Chicago',
    primaryColor: '#CE1141',
  },
  CLE: {
    abbr: 'CLE',
    team: 'Cleveland Cavaliers',
    arena: 'Rocket Arena',
    city: 'Cleveland',
    state: 'OH',
    coords: [-81.6882, 41.4965],
    timeZone: 'America/New_York',
    primaryColor: '#860038',
  },
  DAL: {
    abbr: 'DAL',
    team: 'Dallas Mavericks',
    arena: 'American Airlines Center',
    city: 'Dallas',
    state: 'TX',
    coords: [-96.8103, 32.7905],
    timeZone: 'America/Chicago',
    primaryColor: '#00538C',
  },
  DEN: {
    abbr: 'DEN',
    team: 'Denver Nuggets',
    arena: 'Ball Arena',
    city: 'Denver',
    state: 'CO',
    coords: [-105.0077, 39.7487],
    timeZone: 'America/Denver',
    primaryColor: '#FEC524',
  },
  DET: {
    abbr: 'DET',
    team: 'Detroit Pistons',
    arena: 'Little Caesars Arena',
    city: 'Detroit',
    state: 'MI',
    coords: [-83.0553, 42.3411],
    timeZone: 'America/Detroit',
    primaryColor: '#C8102E',
  },
  GSW: {
    abbr: 'GSW',
    team: 'Golden State Warriors',
    arena: 'Chase Center',
    city: 'San Francisco',
    state: 'CA',
    coords: [-122.3879, 37.768],
    timeZone: 'America/Los_Angeles',
    primaryColor: '#1D428A',
  },
  HOU: {
    abbr: 'HOU',
    team: 'Houston Rockets',
    arena: 'Toyota Center',
    city: 'Houston',
    state: 'TX',
    coords: [-95.3621, 29.7508],
    timeZone: 'America/Chicago',
    primaryColor: '#CE1141',
  },
  IND: {
    abbr: 'IND',
    team: 'Indiana Pacers',
    arena: 'Gainbridge Fieldhouse',
    city: 'Indianapolis',
    state: 'IN',
    coords: [-86.1555, 39.764],
    timeZone: 'America/Indiana/Indianapolis',
    primaryColor: '#FDBB30',
  },
  LAC: {
    abbr: 'LAC',
    team: 'LA Clippers',
    arena: 'Intuit Dome',
    city: 'Inglewood',
    state: 'CA',
    coords: [-118.3431, 33.9451],
    timeZone: 'America/Los_Angeles',
    primaryColor: '#C8102E',
  },
  LAL: {
    abbr: 'LAL',
    team: 'Los Angeles Lakers',
    arena: 'Crypto.com Arena',
    city: 'Los Angeles',
    state: 'CA',
    coords: [-118.2673, 34.043],
    timeZone: 'America/Los_Angeles',
    primaryColor: '#FDB927',
  },
  MEM: {
    abbr: 'MEM',
    team: 'Memphis Grizzlies',
    arena: 'FedExForum',
    city: 'Memphis',
    state: 'TN',
    coords: [-90.0506, 35.1382],
    timeZone: 'America/Chicago',
    primaryColor: '#5D76A9',
  },
  MIA: {
    abbr: 'MIA',
    team: 'Miami Heat',
    arena: 'Kaseya Center',
    city: 'Miami',
    state: 'FL',
    coords: [-80.187, 25.7814],
    timeZone: 'America/New_York',
    primaryColor: '#98002E',
  },
  MIL: {
    abbr: 'MIL',
    team: 'Milwaukee Bucks',
    arena: 'Fiserv Forum',
    city: 'Milwaukee',
    state: 'WI',
    coords: [-87.9174, 43.0451],
    timeZone: 'America/Chicago',
    primaryColor: '#00471B',
  },
  MIN: {
    abbr: 'MIN',
    team: 'Minnesota Timberwolves',
    arena: 'Target Center',
    city: 'Minneapolis',
    state: 'MN',
    coords: [-93.2761, 44.9795],
    timeZone: 'America/Chicago',
    primaryColor: '#236192',
  },
  NOP: {
    abbr: 'NOP',
    team: 'New Orleans Pelicans',
    arena: 'Smoothie King Center',
    city: 'New Orleans',
    state: 'LA',
    coords: [-90.0821, 29.949],
    timeZone: 'America/Chicago',
    primaryColor: '#0C2340',
  },
  NYK: {
    abbr: 'NYK',
    team: 'New York Knicks',
    arena: 'Madison Square Garden',
    city: 'New York',
    state: 'NY',
    coords: [-73.9934, 40.7505],
    timeZone: 'America/New_York',
    primaryColor: '#F58426',
  },
  OKC: {
    abbr: 'OKC',
    team: 'Oklahoma City Thunder',
    arena: 'Paycom Center',
    city: 'Oklahoma City',
    state: 'OK',
    coords: [-97.5151, 35.4634],
    timeZone: 'America/Chicago',
    primaryColor: '#007AC1',
  },
  ORL: {
    abbr: 'ORL',
    team: 'Orlando Magic',
    arena: 'Kia Center',
    city: 'Orlando',
    state: 'FL',
    coords: [-81.3839, 28.5392],
    timeZone: 'America/New_York',
    primaryColor: '#0077C0',
  },
  PHI: {
    abbr: 'PHI',
    team: 'Philadelphia 76ers',
    arena: 'Xfinity Mobile Arena',
    city: 'Philadelphia',
    state: 'PA',
    coords: [-75.172, 39.9012],
    timeZone: 'America/New_York',
    primaryColor: '#006BB6',
  },
  PHX: {
    abbr: 'PHX',
    team: 'Phoenix Suns',
    arena: 'Mortgage Matchup Center',
    city: 'Phoenix',
    state: 'AZ',
    coords: [-112.0712, 33.4457],
    timeZone: 'America/Phoenix',
    primaryColor: '#E56020',
  },
  POR: {
    abbr: 'POR',
    team: 'Portland Trail Blazers',
    arena: 'Moda Center',
    city: 'Portland',
    state: 'OR',
    coords: [-122.6668, 45.5316],
    timeZone: 'America/Los_Angeles',
    primaryColor: '#E03A3E',
  },
  SAC: {
    abbr: 'SAC',
    team: 'Sacramento Kings',
    arena: 'Golden 1 Center',
    city: 'Sacramento',
    state: 'CA',
    coords: [-121.4997, 38.5802],
    timeZone: 'America/Los_Angeles',
    primaryColor: '#5A2D81',
  },
  SAS: {
    abbr: 'SAS',
    team: 'San Antonio Spurs',
    arena: 'Frost Bank Center',
    city: 'San Antonio',
    state: 'TX',
    coords: [-98.4375, 29.427],
    timeZone: 'America/Chicago',
    primaryColor: '#C4CED4',
  },
  TOR: {
    abbr: 'TOR',
    team: 'Toronto Raptors',
    arena: 'Scotiabank Arena',
    city: 'Toronto',
    state: 'ON',
    coords: [-79.3791, 43.6435],
    timeZone: 'America/Toronto',
    primaryColor: '#CE1141',
  },
  UTA: {
    abbr: 'UTA',
    team: 'Utah Jazz',
    arena: 'Delta Center',
    city: 'Salt Lake City',
    state: 'UT',
    coords: [-111.9011, 40.7683],
    timeZone: 'America/Denver',
    primaryColor: '#002B5C',
  },
  WAS: {
    abbr: 'WAS',
    team: 'Washington Wizards',
    arena: 'Capital One Arena',
    city: 'Washington',
    state: 'DC',
    coords: [-77.0209, 38.8981],
    timeZone: 'America/New_York',
    primaryColor: '#002B5C',
  },
};

/** Great-circle flight distance in statute miles between two arenas */
export function getFlightDistanceMiles(away: NbaTeamAbbr, home: NbaTeamAbbr): number {
  const [lon1, lat1] = NBA_ARENAS[away].coords;
  const [lon2, lat2] = NBA_ARENAS[home].coords;
  const toRad = (deg: number) => (deg * Math.PI) / 180;

  const R = 3958.8; // Earth radius in miles
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;

  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

/** DST-aware timezone shift for the visiting team (e.g., "+2h TZ", "-3h TZ", "Same TZ") */
export function getTimezoneDeltaLabel(
  away: NbaTeamAbbr,
  home: NbaTeamAbbr,
  gameDate: Date = new Date()
): string {
  const getOffsetMinutes = (tz: string) => {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      timeZoneName: 'shortOffset',
    }).formatToParts(gameDate);
    const raw = parts.find((p) => p.type === 'timeZoneName')?.value ?? 'GMT+0';
    const match = raw.match(/GMT([+-]\d+)(?::(\d+))?/);
    if (!match) return 0;
    const hours = parseInt(match[1], 10);
    const mins = parseInt(match[2] ?? '0', 10);
    return hours * 60 + (hours < 0 ? -mins : mins);
  };

  const diffHours =
    (getOffsetMinutes(NBA_ARENAS[home].timeZone) -
      getOffsetMinutes(NBA_ARENAS[away].timeZone)) /
    60;

  if (diffHours === 0) return 'Same TZ';
  return `${diffHours > 0 ? '+' : ''}${diffHours}h TZ`;
}

