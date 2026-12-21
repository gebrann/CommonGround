import type { Category, ProblemStatus } from './constants';

export interface SampleProblemSeed {
  id: string;
  title: string;
  description: string;
  category: Category;
  location: string;
  status: ProblemStatus;
  reporterName: string;
  hoursAgo: number;
  history: Array<{
    fromStatus: ProblemStatus | null;
    toStatus: ProblemStatus;
    note: string;
    changedBy: string;
    hoursAgo: number;
  }>;
  solutions: Array<{
    id: string;
    title: string;
    details: string;
    authorName: string;
    hoursAgo: number;
  }>;
}

/**
 * Clearly labeled demonstration records used ONLY when the user explicitly
 * clicks "Load Sample Data (Demo)". Stored with is_sample = 1 so they are
 * strictly separated from real submissions and live impact metrics.
 */
export const SAMPLE_PROBLEMS: readonly SampleProblemSeed[] = [
  {
    id: 'sample_bike_rack_lighting',
    title: 'Dim lighting near the East Bike Rack after 5 PM',
    description:
      'Two of the pathway lamps beside the East Courtyard bike rack flicker or stay off after sunset, making it hard for students biking home from clubs and evening labs to unlock bikes safely.',
    category: 'Safety',
    location: 'East Courtyard Bike Rack',
    status: 'In Progress',
    reporterName: 'Sample Entry',
    hoursAgo: 96,
    history: [
      {
        fromStatus: null,
        toStatus: 'New',
        note: 'Initial sample report submitted for demo view.',
        changedBy: 'Sample Entry',
        hoursAgo: 96,
      },
      {
        fromStatus: 'New',
        toStatus: 'In Progress',
        note: 'Facilities checked the two poles and ordered replacement LED fixtures.',
        changedBy: 'Sample Coordinator',
        hoursAgo: 32,
      },
    ],
    solutions: [
      {
        id: 'sample_sol_solar_bollards',
        title: 'Replace bulbs with dusk-to-dawn LED fixtures',
        details:
          'Swap both faulty lamps for sealed LED units with automatic photocell sensors so they turn on reliably as soon as dusk hits.',
        authorName: 'Sample Entry',
        hoursAgo: 80,
      },
      {
        id: 'sample_sol_reflective_strips',
        title: 'Add reflective tape along rack ends as a quick interim step',
        details:
          'High-visibility tape costs very little and makes the rack perimeter clear while electrical repairs are scheduled.',
        authorName: 'Sample Entry',
        hoursAgo: 62,
      },
    ],
  },
  {
    id: 'sample_library_outlets',
    title: 'Missing working power outlets on Library 2nd floor study tables',
    description:
      'Four outlet strips along the north window tables no longer hold plugs securely or have stopped supplying power, leaving students clustered around just two tables during exam weeks.',
    category: 'Technology',
    location: 'Main Library, 2nd Floor North',
    status: 'New',
    reporterName: 'Sample Entry',
    hoursAgo: 44,
    history: [
      {
        fromStatus: null,
        toStatus: 'New',
        note: 'Initial sample report submitted for demo view.',
        changedBy: 'Sample Entry',
        hoursAgo: 44,
      },
    ],
    solutions: [
      {
        id: 'sample_sol_surge_strips',
        title: 'Install clamped surge-protected strips with USB-C ports',
        details:
          'Desk-mounted power clamps avoid loose wall receptacles and give both laptops and tablets reliable charging access.',
        authorName: 'Sample Entry',
        hoursAgo: 20,
      },
    ],
  },
  {
    id: 'sample_water_bottle_station',
    title: 'Science Wing refill station needs a new water filter',
    description:
      'The bottle-filling station outside Room 114 shows a red filter indicator light and dispenses slowly compared with the other stations on campus.',
    category: 'Facilities',
    location: 'Science Wing, 1st Floor Hallway',
    status: 'Resolved',
    reporterName: 'Sample Entry',
    hoursAgo: 210,
    history: [
      {
        fromStatus: null,
        toStatus: 'New',
        note: 'Initial sample report submitted for demo view.',
        changedBy: 'Sample Entry',
        hoursAgo: 210,
      },
      {
        fromStatus: 'New',
        toStatus: 'In Progress',
        note: 'Maintenance added the filter cartridge to the weekly supply run.',
        changedBy: 'Sample Coordinator',
        hoursAgo: 156,
      },
      {
        fromStatus: 'In Progress',
        toStatus: 'Resolved',
        note: 'Filter replaced, flow rate tested, and indicator reset to green.',
        changedBy: 'Sample Coordinator',
        hoursAgo: 72,
      },
    ],
    solutions: [
      {
        id: 'sample_sol_qr_check',
        title: 'Post a simple QR check-in label for filter status',
        details:
          'A small maintenance tag lets students flag red filter lights before flow slows down.',
        authorName: 'Sample Entry',
        hoursAgo: 185,
      },
    ],
  },
  {
    id: 'sample_ramp_door_button',
    title: 'Automatic door button sticks at the West Annex ramp',
    description:
      'The push-plate opener at the accessible entrance sticks occasionally in damp weather, requiring extra force to open the heavy outer door.',
    category: 'Accessibility',
    location: 'West Annex Accessible Entrance',
    status: 'In Progress',
    reporterName: 'Sample Entry',
    hoursAgo: 120,
    history: [
      {
        fromStatus: null,
        toStatus: 'New',
        note: 'Initial sample report submitted for demo view.',
        changedBy: 'Sample Entry',
        hoursAgo: 120,
      },
      {
        fromStatus: 'New',
        toStatus: 'In Progress',
        note: 'Technician inspected the switch housing and scheduled a weatherproof replacement.',
        changedBy: 'Sample Coordinator',
        hoursAgo: 48,
      },
    ],
    solutions: [],
  },
  {
    id: 'sample_compost_signage',
    title: 'Confusing recycling and compost signs in the cafeteria',
    description:
      'Students often drop compostable trays into the landfill bin because the posted diagrams are faded and do not match the packaging used this semester.',
    category: 'Environment',
    location: 'Student Commons Cafeteria',
    status: 'New',
    reporterName: 'Sample Entry',
    hoursAgo: 28,
    history: [
      {
        fromStatus: null,
        toStatus: 'New',
        note: 'Initial sample report submitted for demo view.',
        changedBy: 'Sample Entry',
        hoursAgo: 28,
      },
    ],
    solutions: [
      {
        id: 'sample_sol_photo_guides',
        title: 'Mount photo-based sorting boards with actual tray examples',
        details:
          'Showing clear photos of the real cups, napkins, and clamshell containers sold here helps students sort correctly in seconds.',
        authorName: 'Sample Entry',
        hoursAgo: 12,
      },
    ],
  },
];
