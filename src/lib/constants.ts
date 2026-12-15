// AACSB system constants

// Canonical department labels — keep in sync with CANONICAL_DEPARTMENTS in src/lib/normalize.ts.
// All aliases (MKT, MGT, FINA, ITOM, etc.) are mapped to these via normalizeDepartment().
export const departments = [
  'Marketing',
  'Management',
  'Finance and Accounting',
  'Information Technology and Operations Management',
  'Hospitality and Tourism Management',
  'Economics',
];

// AACSB Disciplines — short codes from the LAU AKSOB database.
// Separate analytical dimension from Department.
export const disciplines = [
  'MGT', 'ECO', 'FIN', 'MKT', 'ACC', 'ACC & FIN', 'HOM', 'ITM', 'SUP',
  'FIN & MGT', 'ITM & SUP', 'MGT & SUP', 'MGT & MKT & SUP',
  'MGT & MKT', 'ACC & SUP', 'ECO & FIN', 'ITM & MGT & SUP',
  'MGT & HOM', 'HOM & MKT', 'ACC & MGT',
];

export const campuses = [
  'Beirut', 'Byblos', 'Online',
  'Beirut & Byblos', 'Beirut & Online', 'Byblos & Online', 'Beirut & Byblos & Online',
];

export const icCategories = ['Basic/Discovery Scholarship', 'Applied/Integration/Application Scholarship', 'Teaching & Learning Scholarship', 'Applied/Integration Scholarship'];

export const icTypes = ['PRJ', 'Book', 'Chapter', 'Editorial Work', 'Conference Paper', 'Conference Proceedings', 'Patent', 'Other'];

export const quartiles = ['Q1', 'Q2', 'Q3', 'Q4', 'Not Ranked'];

export const abdcRanks = ['A*', 'A', 'B', 'C', 'Not Ranked'];

export const icStatuses = ['draft', 'under_review', 'verified', 'rejected'];

// Adjunct is a staffing status (practitioner / part-time faculty), not an academic rank.
/** Short labels shown in dropdowns; values match what the database stores (see canonical_ft_pt). */
export const ftPtStatuses = [
  { value: 'Full-Time', label: 'FT' },
  { value: 'Part-Time', label: 'PT' },
  { value: 'Adjunct', label: 'Adjunct' },
];

export const academicRanks = ['Professor', 'Associate Professor', 'Assistant Professor', 'Lecturer', 'Instructor', 'Visiting Professor', 'Senior Instructor', 'Practice Lecturer', 'Practice Instructor', 'Visiting Lecturer',
  'Associate Professor of Practice', 'Assistant Professor of Practice', 'Practice Assistant Instructor',
  'Not Applicable'];

export const highestDegrees = [
  'PhD', 'DBA', 'EdD', 'MBA', 'MS', 'MA', 'BS', 'BA', 'JD', 'DSc',
  'BT', 'EMA', 'EMBA', 'JID', 'LLM', 'MD', 'MSA', 'MMB', 'MPA', 'PDBP', 'SJD', 'MSE', 'BE', 'MSc',
];

export const terms = ['Fall 2025', 'Spring 2026'];

export const indexingDatabases = ['Scopus', 'Web of Science', 'IEEE', 'PubMed', 'EBSCO', 'ProQuest', 'Other'];

export const facultyQualifications = ['SA', 'PA', 'IP', 'IA', 'A', 'SP'];

export const facultySufficiencies = ['Participating', 'Supporting'];

export const tenureStatuses = ['Tenured', 'Tenure- Track', 'Non-Tenure Track', 'Not Applicable'];

export const facultyStatuses = ['Full-time Faculty', 'Adjunct Faculty', 'Part-time Faculty', 'Post-Retirement Appointment', 'Faculty Retirees/Adjunct'];

// Chart color palette derived from Pantone 336
export const CHART_COLORS = [
  'hsl(var(--chart-1))',
  'hsl(var(--chart-2))',
  'hsl(var(--chart-3))',
  'hsl(var(--chart-4))',
  'hsl(var(--chart-5))',
];
