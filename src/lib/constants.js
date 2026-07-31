export const ROLES = {
  ADMIN: 'admin',
  TECHNICIAN: 'technician',
  EMPLOYEE: 'employee',
}

export const ROLE_LABELS = {
  [ROLES.ADMIN]: 'Admin',
  [ROLES.TECHNICIAN]: 'Technician',
  [ROLES.EMPLOYEE]: 'Employee',
}

// Ordered ticket lifecycle — order carries meaning, drives the timeline UI
export const TICKET_STATUSES = [
  'new',
  'assigned',
  'diagnosing',
  'repairing',
  'testing',
  'resolved',
  'closed',
]

export const STATUS_LABELS = {
  new: 'New',
  assigned: 'Assigned',
  diagnosing: 'Diagnosing',
  repairing: 'Repairing',
  testing: 'Testing',
  resolved: 'Resolved',
  closed: 'Closed',
}

export const STATUS_COLORS = {
  new: { bg: 'bg-ink-100 dark:bg-ink-700', text: 'text-ink-700 dark:text-ink-100', dot: 'bg-ink-400' },
  assigned: { bg: 'bg-scrub-50 dark:bg-scrub-950', text: 'text-scrub-700 dark:text-scrub-300', dot: 'bg-scrub-500' },
  diagnosing: { bg: 'bg-amber-100 dark:bg-ink-700', text: 'text-amber-600 dark:text-amber-500', dot: 'bg-amber-500' },
  repairing: { bg: 'bg-amber-100 dark:bg-ink-700', text: 'text-amber-600 dark:text-amber-500', dot: 'bg-amber-500' },
  testing: { bg: 'bg-scrub-50 dark:bg-scrub-950', text: 'text-scrub-700 dark:text-scrub-300', dot: 'bg-scrub-400' },
  resolved: { bg: 'bg-scrub-100 dark:bg-scrub-900', text: 'text-scrub-700 dark:text-scrub-300', dot: 'bg-scrub-600' },
  closed: { bg: 'bg-ink-100 dark:bg-ink-800', text: 'text-ink-400', dot: 'bg-ink-400' },
}

export const PRIORITIES = ['low', 'medium', 'high', 'critical']

export const PRIORITY_COLORS = {
  low: { bg: 'bg-ink-100 dark:bg-ink-700', text: 'text-ink-500 dark:text-ink-200' },
  medium: { bg: 'bg-scrub-50 dark:bg-scrub-950', text: 'text-scrub-600 dark:text-scrub-300' },
  high: { bg: 'bg-amber-100 dark:bg-ink-700', text: 'text-amber-600 dark:text-amber-500' },
  critical: { bg: 'bg-crit-100 dark:bg-ink-700', text: 'text-crit-600 dark:text-crit-500' },
}

// Departments & their sections, taken from the hospital's org chart
export const DEPARTMENTS = [
  { name: 'Maternity', sections: ['Delivery', 'OT', 'Reception', 'Doctor', 'Antenatal Care', 'Postnatal Care'] },
  { name: 'Pediatric', sections: ['OPD Section', 'IPD Section', 'SC Section'] },
  { name: 'Laboratory', sections: [] },
  { name: 'Pharmacy', sections: [] },
  { name: 'Nutrition', sections: ['Nutrition Office'] },
  { name: 'Newborn', sections: [] },
  { name: 'MCH', sections: [] },
  { name: 'Admin Office', sections: ['Hospital Director', 'HR Office', 'HMIS Office', 'Administrator Office'] },
  { name: 'University College', sections: [] },
  { name: 'The Village', sections: [] },
]

// Issue categories reported by staff
export const ISSUE_CATEGORIES = [
  'Printer Issue',
  'Network Issue',
  'System Issue',
  'Password Issue',
  'Cable Issue',
  'Email Issue',
  'PC Issue',
  'Mobile Issue',
]
