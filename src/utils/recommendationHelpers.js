const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

/**
 * Returns today's local calendar date as YYYY-MM-DD to avoid UTC timezone shifts
 * when comparing against Postgres date columns.
 */
export function getTodayDateString() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Extracts a YYYY-MM-DD calendar date string without converting through UTC Date parsing.
 */
export function extractCalendarDate(dateString) {
  if (!dateString || typeof dateString !== 'string') return ''
  const match = dateString.trim().match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!match) return ''
  return `${match[1]}-${match[2]}-${match[3]}`
}

/**
 * A recommendation is overdue if its due_date is strictly before today's calendar date
 * and its status is not Completed.
 */
export function isRecommendationOverdue(recommendation) {
  const dueDate = extractCalendarDate(recommendation?.due_date)
  if (!dueDate) return false
  if (recommendation.status === 'Completed') return false
  return dueDate < getTodayDateString()
}

/**
 * Formats a YYYY-MM-DD (or ISO date) as DD-MMM-YYYY using calendar parts directly
 * so timezone offsets never shift the displayed day.
 */
export function formatDisplayDate(dateString) {
  const calendar = extractCalendarDate(dateString)
  if (!calendar) return dateString || '—'

  const [yearStr, monthStr, dayStr] = calendar.split('-')
  const monthIndex = Number(monthStr) - 1
  const monthName = MONTH_NAMES[monthIndex]

  if (!monthName) return dateString
  return `${dayStr}-${monthName}-${yearStr}`
}

/**
 * Formats a Date instance as "DD-MMM-YYYY, hh:mm AM/PM" for report headers.
 */
export function formatReportTimestamp(date = new Date()) {
  const day = String(date.getDate()).padStart(2, '0')
  const month = MONTH_NAMES[date.getMonth()]
  const year = date.getFullYear()

  let hours = date.getHours()
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const meridiem = hours >= 12 ? 'PM' : 'AM'
  hours = hours % 12 || 12
  const hourStr = String(hours).padStart(2, '0')

  return `${day}-${month}-${year}, ${hourStr}:${minutes} ${meridiem}`
}

export function computeSummaryStats(recommendations = []) {
  const stats = {
    total: recommendations.length,
    pending: 0,
    inProgress: 0,
    completed: 0,
    overdue: 0,
  }

  for (const item of recommendations) {
    if (item.status === 'Pending') stats.pending += 1
    else if (item.status === 'In Progress') stats.inProgress += 1
    else if (item.status === 'Completed') stats.completed += 1

    if (isRecommendationOverdue(item)) {
      stats.overdue += 1
    }
  }

  return stats
}

export function computePercentage(count, total) {
  if (!total) return 0
  return Math.round((count / total) * 1000) / 10
}

export function computePriorityDistribution(recommendations = []) {
  const levels = ['High', 'Medium', 'Low']
  const total = recommendations.length

  return levels.map((level) => {
    const items = recommendations.filter((item) => item.priority === level)
    const overdueCount = items.filter((item) => isRecommendationOverdue(item)).length
    return {
      priority: level,
      count: items.length,
      overdue: overdueCount,
      percentage: computePercentage(items.length, total),
    }
  })
}

export function computeDepartmentSummaries(recommendations = [], departments = []) {
  const map = new Map()

  for (const dept of departments) {
    map.set(dept.id, {
      id: dept.id,
      name: dept.name,
      head_name: dept.head_name || '—',
      total: 0,
      pending: 0,
      inProgress: 0,
      completed: 0,
      overdue: 0,
    })
  }

  for (const item of recommendations) {
    const key = item.department_id || 'unassigned'
    if (!map.has(key)) {
      map.set(key, {
        id: key,
        name: item.departments?.name || 'Unassigned',
        head_name: '—',
        total: 0,
        pending: 0,
        inProgress: 0,
        completed: 0,
        overdue: 0,
      })
    }

    const row = map.get(key)
    row.total += 1
    if (item.status === 'Pending') row.pending += 1
    else if (item.status === 'In Progress') row.inProgress += 1
    else if (item.status === 'Completed') row.completed += 1

    if (isRecommendationOverdue(item)) {
      row.overdue += 1
    }
  }

  return Array.from(map.values())
}

function escapeCsvCell(value) {
  const text = String(value ?? '')
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`
  }
  return text
}

export function exportRecommendationsCsv(
  recommendations = [],
  filename = `audit-follow-up-report-${getTodayDateString()}.csv`
) {
  const headers = [
    'Reference No',
    'Title',
    'Department',
    'Assigned Person',
    'Priority',
    'Due Date',
    'Status',
    'Overdue',
    'Notes',
  ]

  const rows = recommendations.map((item) => [
    item.reference_code,
    item.title,
    item.departments?.name || 'Unassigned',
    item.assigned_person,
    item.priority,
    formatDisplayDate(item.due_date),
    item.status,
    isRecommendationOverdue(item) ? 'Yes' : 'No',
    item.notes || '',
  ])

  const csvContent = [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\r\n')

  const blob = new Blob(['\uFEFF' + csvContent], {
    type: 'text/csv;charset=utf-8;',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', filename)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
