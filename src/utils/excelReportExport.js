import ExcelJS from 'exceljs'
import {
  computeDepartmentSummaries,
  computePercentage,
  computeSummaryStats,
  formatDisplayDate,
  formatReportTimestamp,
  getTodayDateString,
  isRecommendationOverdue,
} from './recommendationHelpers.js'

const BORDER_SLATE = {
  top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
}

const PRIORITY_FILLS = {
  High: { bg: 'FFFEE2E2', fg: 'FFB91C1C' },
  Medium: { bg: 'FFFEF3C7', fg: 'FFB45309' },
  Low: { bg: 'FFE0F2FE', fg: 'FF1D4ED8' },
}

const STATUS_FILLS = {
  Completed: { bg: 'FFD1FAE5', fg: 'FF047857' },
  'In Progress': { bg: 'FFDBEAFE', fg: 'FF1D4ED8' },
  Pending: { bg: 'FFFEF3C7', fg: 'FFB45309' },
}

function applyBannerHeader(sheet, lastColLetter, title, subtitle) {
  sheet.mergeCells(`A1:${lastColLetter}1`)
  const titleCell = sheet.getCell('A1')
  titleCell.value = title
  titleCell.font = { name: 'Calibri', size: 15, bold: true, color: { argb: 'FFFFFFFF' } }
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F2744' } }
  titleCell.alignment = { vertical: 'middle', horizontal: 'center' }
  sheet.getRow(1).height = 30

  sheet.mergeCells(`A2:${lastColLetter}2`)
  const subCell = sheet.getCell('A2')
  subCell.value = subtitle
  subCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF1E3A8A' } }
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDBEAFE' } }
  subCell.alignment = { vertical: 'middle', horizontal: 'center' }
  sheet.getRow(2).height = 22

  sheet.getRow(3).height = 10
}

function styleTableHeaderRow(row) {
  row.height = 26
  row.eachCell((cell) => {
    cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } }
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
    cell.border = BORDER_SLATE
  })
}

export async function buildAuditReportWorkbook({
  recommendations = [],
  departments = [],
  allRecommendations,
}) {
  const summarySource = allRecommendations || recommendations
  const stats = computeSummaryStats(summarySource)
  const deptSummaries = computeDepartmentSummaries(summarySource, departments)
  const generatedAt = formatReportTimestamp(new Date())

  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'Audit Recommendation Tracking System'
  workbook.created = new Date()

  // =========================================================================
  // Worksheet 1: Detailed Follow-up Report
  // =========================================================================
  const reportSheet = workbook.addWorksheet('Follow-up Report', {
    pageSetup: {
      orientation: 'landscape',
      paperSize: 9,
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    },
  })

  const filterNote =
    recommendations.length !== summarySource.length
      ? `  |  Filtered Register: ${recommendations.length} of ${summarySource.length} records`
      : ''

  applyBannerHeader(
    reportSheet,
    'J',
    'AUDIT RECOMMENDATION FOLLOW-UP REPORT',
    `University Information Systems Audit  |  Report Generation Date: ${generatedAt}${filterNote}`
  )

  // Summary Block (Rows 4-5)
  const summaryCards = [
    { cols: ['A', 'B'], label: 'Total Recommendations', value: stats.total, fg: 'FF0F2744' },
    { cols: ['C', 'D'], label: 'Pending', value: stats.pending, fg: 'FFB45309' },
    { cols: ['E', 'F'], label: 'In Progress', value: stats.inProgress, fg: 'FF1D4ED8' },
    { cols: ['G', 'H'], label: 'Completed', value: stats.completed, fg: 'FF047857' },
    { cols: ['I', 'J'], label: 'Overdue', value: stats.overdue, fg: 'FFB91C1C' },
  ]

  reportSheet.getRow(4).height = 20
  reportSheet.getRow(5).height = 24

  for (const card of summaryCards) {
    const [startCol, endCol] = card.cols
    reportSheet.mergeCells(`${startCol}4:${endCol}4`)
    reportSheet.mergeCells(`${startCol}5:${endCol}5`)

    const labelCell = reportSheet.getCell(`${startCol}4`)
    labelCell.value = card.label
    labelCell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF1E3A8A' } }
    labelCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFF6FF' } }
    labelCell.alignment = { vertical: 'middle', horizontal: 'center' }
    labelCell.border = BORDER_SLATE
    reportSheet.getCell(`${endCol}4`).border = BORDER_SLATE

    const valueCell = reportSheet.getCell(`${startCol}5`)
    valueCell.value = card.value
    valueCell.font = { name: 'Calibri', size: 13, bold: true, color: { argb: card.fg } }
    valueCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } }
    valueCell.alignment = { vertical: 'middle', horizontal: 'center' }
    valueCell.border = BORDER_SLATE
    reportSheet.getCell(`${endCol}5`).border = BORDER_SLATE
  }

  reportSheet.getRow(6).height = 10

  // Column widths configured generously so dates (DD-MMM-YYYY) never truncate as #######
  const reportColumns = [
    { key: 'reference_code', header: 'Reference No.', width: 18 },
    { key: 'title', header: 'Title', width: 34 },
    { key: 'description', header: 'Description', width: 42 },
    { key: 'department', header: 'Department', width: 22 },
    { key: 'assigned_person', header: 'Assigned Person', width: 22 },
    { key: 'priority', header: 'Priority', width: 14 },
    { key: 'due_date', header: 'Due Date', width: 16 },
    { key: 'status', header: 'Status', width: 16 },
    { key: 'overdue', header: 'Overdue', width: 13 },
    { key: 'notes', header: 'Follow-up Notes', width: 36 },
  ]

  reportColumns.forEach((col, index) => {
    reportSheet.getColumn(index + 1).width = col.width
  })

  const headerRow = reportSheet.getRow(7)
  headerRow.values = reportColumns.map((c) => c.header)
  styleTableHeaderRow(headerRow)

  recommendations.forEach((item, index) => {
    const overdue = isRecommendationOverdue(item)
    const rowNumber = 8 + index
    const row = reportSheet.getRow(rowNumber)
    const rowBg = index % 2 === 1 ? 'FFF8FAFC' : 'FFFFFFFF'

    row.values = [
      item.reference_code || '—',
      item.title || '—',
      item.description || '—',
      item.departments?.name || 'Unassigned',
      item.assigned_person || '—',
      item.priority || 'Medium',
      formatDisplayDate(item.due_date),
      item.status || 'Pending',
      overdue ? 'Yes' : 'No',
      item.notes || '—',
    ]

    row.height = 24
    row.eachCell((cell, colNumber) => {
      cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF1E293B' } }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: rowBg } }
      cell.border = BORDER_SLATE
      cell.alignment = {
        vertical: 'middle',
        horizontal: colNumber >= 6 && colNumber <= 9 ? 'center' : 'left',
        wrapText: true,
      }
    })

    // Reference code bold navy
    const refCell = row.getCell(1)
    refCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF1E3A8A' } }

    // Priority styling (col 6)
    const priorityStyle = PRIORITY_FILLS[item.priority] || PRIORITY_FILLS.Medium
    const priorityCell = row.getCell(6)
    priorityCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: priorityStyle.bg } }
    priorityCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: priorityStyle.fg } }

    // Due date highlight if overdue (col 7)
    if (overdue) {
      row.getCell(7).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFB91C1C' } }
    }

    // Status styling (col 8)
    const statusStyle = STATUS_FILLS[item.status] || STATUS_FILLS.Pending
    const statusCell = row.getCell(8)
    statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: statusStyle.bg } }
    statusCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: statusStyle.fg } }

    // Overdue styling (col 9)
    const overdueCell = row.getCell(9)
    if (overdue) {
      overdueCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } }
      overdueCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFB91C1C' } }
    } else {
      overdueCell.font = { name: 'Calibri', size: 10, color: { argb: 'FF475569' } }
    }
  })

  reportSheet.autoFilter = 'A7:J7'
  reportSheet.views = [{ state: 'frozen', ySplit: 7 }]

  // =========================================================================
  // Worksheet 2: Department-wise Summary
  // =========================================================================
  const deptSheet = workbook.addWorksheet('Department Summary', {
    pageSetup: {
      orientation: 'landscape',
      paperSize: 9,
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    },
  })

  applyBannerHeader(
    deptSheet,
    'H',
    'DEPARTMENT-WISE AUDIT RECOMMENDATION SUMMARY',
    `Audit Recommendation Tracking System  |  Report Generation Date: ${generatedAt}`
  )

  const deptColumns = [
    { header: 'Department', width: 28 },
    { header: 'Department Head', width: 24 },
    { header: 'Total', width: 14 },
    { header: 'Pending', width: 14 },
    { header: 'In Progress', width: 15 },
    { header: 'Completed', width: 15 },
    { header: 'Overdue', width: 14 },
    { header: 'Completion Rate', width: 18 },
  ]

  deptColumns.forEach((col, index) => {
    deptSheet.getColumn(index + 1).width = col.width
  })

  const deptHeaderRow = deptSheet.getRow(4)
  deptHeaderRow.values = deptColumns.map((c) => c.header)
  styleTableHeaderRow(deptHeaderRow)

  deptSummaries.forEach((dept, index) => {
    const row = deptSheet.getRow(5 + index)
    const rowBg = index % 2 === 1 ? 'FFF8FAFC' : 'FFFFFFFF'
    const rate = computePercentage(dept.completed, dept.total)

    row.values = [
      dept.name,
      dept.head_name,
      dept.total,
      dept.pending,
      dept.inProgress,
      dept.completed,
      dept.overdue,
      `${rate}%`,
    ]

    row.height = 22
    row.eachCell((cell, colNumber) => {
      cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF1E293B' } }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: rowBg } }
      cell.border = BORDER_SLATE
      cell.alignment = {
        vertical: 'middle',
        horizontal: colNumber >= 3 ? 'center' : 'left',
      }
    })

    row.getCell(1).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F2744' } }
    if (dept.overdue > 0) {
      row.getCell(7).font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFB91C1C' } }
      row.getCell(7).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } }
    }
  })

  const totalRowNumber = 5 + deptSummaries.length
  const totalRow = deptSheet.getRow(totalRowNumber)
  const overallRate = computePercentage(stats.completed, stats.total)

  totalRow.values = [
    'Total Across All Departments',
    '',
    stats.total,
    stats.pending,
    stats.inProgress,
    stats.completed,
    stats.overdue,
    `${overallRate}%`,
  ]
  totalRow.height = 24
  totalRow.eachCell((cell, colNumber) => {
    cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF0F2744' } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFF6FF' } }
    cell.border = BORDER_SLATE
    cell.alignment = {
      vertical: 'middle',
      horizontal: colNumber >= 3 ? 'center' : 'left',
    }
  })

  deptSheet.autoFilter = 'A4:H4'
  deptSheet.views = [{ state: 'frozen', ySplit: 4 }]

  return workbook
}

export async function exportRecommendationsExcel({
  recommendations = [],
  departments = [],
  allRecommendations,
  filename = `audit-follow-up-report-${getTodayDateString()}.xlsx`,
}) {
  const workbook = await buildAuditReportWorkbook({
    recommendations,
    departments,
    allRecommendations,
  })

  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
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
