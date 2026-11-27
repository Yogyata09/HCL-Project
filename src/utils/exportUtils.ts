import { COLUMN_HEADERS, ProjectSpec } from '../types/project';

function escapeCsvCell(value: string): string {
  const needsQuotes = /[",\r\n]/.test(value);
  const escaped = value.replace(/"/g, '""');
  return needsQuotes ? `"${escaped}"` : escaped;
}

function projectToRowArray(project: ProjectSpec): string[] {
  return [
    String(project.index),
    project.title,
    project.domain,
    project.stackFocus,
    project.dataSourceVerification,
    project.testCases.map((tc) => tc.label).join('\n'),
    project.acceptanceCriteria.join('\n'),
    project.deliverables.map((d) => d.label).join('\n'),
  ];
}

export function serializeProjectsToCsv(projects: ProjectSpec[]): string {
  const headerLine = COLUMN_HEADERS.map((h) => escapeCsvCell(h)).join(',');
  const rows = projects.map((project) =>
    projectToRowArray(project)
      .map((cell) => escapeCsvCell(cell))
      .join(',')
  );
  return [headerLine, ...rows].join('\r\n');
}

export function serializeProjectsToTsv(projects: ProjectSpec[]): string {
  const cleanCell = (val: string) => val.replace(/\t/g, ' ').replace(/\r?\n/g, ' | ');
  const headerLine = COLUMN_HEADERS.map(cleanCell).join('\t');
  const rows = projects.map((project) =>
    projectToRowArray(project).map(cleanCell).join('\t')
  );
  return [headerLine, ...rows].join('\n');
}

export function serializeProjectsToMarkdown(projects: ProjectSpec[]): string {
  const cleanMd = (val: string) =>
    val.replace(/\|/g, '\\|').replace(/\r?\n/g, '<br/>');
  const header = `| ${COLUMN_HEADERS.join(' | ')} |`;
  const divider = `| ${COLUMN_HEADERS.map(() => '---').join(' | ')} |`;
  const rows = projects.map(
    (project) => `| ${projectToRowArray(project).map(cleanMd).join(' | ')} |`
  );
  return [header, divider, ...rows].join('\n');
}

export function downloadCsvFile(projects: ProjectSpec[], filename = 'specgrid-project-matrix.csv'): void {
  const csv = serializeProjectsToCsv(projects);
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function parseDelimitedText(input: string, delimiter: ',' | '\t'): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    const nextChar = input[i + 1];

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        currentCell += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentCell += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === delimiter) {
        currentRow.push(currentCell.trim());
        currentCell = '';
      } else if (char === '\r' && nextChar === '\n') {
        currentRow.push(currentCell.trim());
        rows.push(currentRow);
        currentRow = [];
        currentCell = '';
        i++;
      } else if (char === '\n' || char === '\r') {
        currentRow.push(currentCell.trim());
        rows.push(currentRow);
        currentRow = [];
        currentCell = '';
      } else {
        currentCell += char;
      }
    }
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell.trim());
    rows.push(currentRow);
  }

  return rows.filter((r) => r.some((cell) => cell.length > 0));
}

function splitListField(raw: string): string[] {
  if (!raw.trim()) return [];
  return raw
    .split(/\r?\n|\s*\|\s*|;\s+/)
    .map((item) => item.replace(/^[-•*]\s*/, '').trim())
    .filter(Boolean);
}

export function importProjectsFromText(
  rawText: string,
  startingIndex = 1
): { projects: ProjectSpec[]; error?: string } {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { projects: [], error: 'Paste CSV or tab-separated spreadsheet rows before importing.' };
  }

  const firstLine = trimmed.split(/\r?\n/)[0] ?? '';
  const delimiter: ',' | '\t' =
    (firstLine.match(/\t/g)?.length ?? 0) >= (firstLine.match(/,/g)?.length ?? 0) &&
    firstLine.includes('\t')
      ? '\t'
      : ',';

  const parsedRows = parseDelimitedText(trimmed, delimiter);
  if (parsedRows.length === 0) {
    return { projects: [], error: 'No valid rows detected in the pasted input.' };
  }

  const maybeHeader = parsedRows[0].join(' ').toLowerCase();
  const hasHeader =
    maybeHeader.includes('project title') ||
    maybeHeader.includes('domain') ||
    maybeHeader.includes('test cases') ||
    maybeHeader.includes('acceptance criteria');

  const dataRows = hasHeader ? parsedRows.slice(1) : parsedRows;
  if (dataRows.length === 0) {
    return { projects: [], error: 'Header row detected, but no project data rows follow it.' };
  }

  const now = new Date().toISOString();
  const projects: ProjectSpec[] = dataRows.map((row, idx) => {
    // Support both 8-column (# + 7 fields) and 7-column (no # column) inputs
    const offset = row.length >= 8 || /^\d+\.?$/.test(row[0] ?? '') ? 1 : 0;
    const title = row[offset] || `Imported Project ${startingIndex + idx}`;
    const domain = row[offset + 1] || 'General Analytics';
    const stackFocus = row[offset + 2] || 'Python / Oracle SQL / Power BI';
    const dataSourceVerification = row[offset + 3] || 'Pending verification approach';
    const rawTests = splitListField(row[offset + 4] || '');
    const rawCriteria = splitListField(row[offset + 5] || '');
    const rawDeliverables = splitListField(row[offset + 6] || '');

    const uid = `${Date.now()}-${idx}`;
    return {
      id: `proj-imp-${uid}`,
      index: startingIndex + idx,
      title,
      domain,
      stackFocus,
      dataSourceVerification,
      testCases:
        rawTests.length > 0
          ? rawTests.map((label, tIdx) => ({
              id: `tc-imp-${uid}-${tIdx}`,
              label,
              status: 'Pending',
            }))
          : [{ id: `tc-imp-${uid}-0`, label: 'TC-01: Baseline data parity verification', status: 'Pending' }],
      acceptanceCriteria:
        rawCriteria.length > 0 ? rawCriteria : ['100% source-to-target record reconciliation'],
      deliverables:
        rawDeliverables.length > 0
          ? rawDeliverables.map((label, dIdx) => ({
              id: `del-imp-${uid}-${dIdx}`,
              label,
              completed: false,
            }))
          : [{ id: `del-imp-${uid}-0`, label: 'Python ETL + Oracle SQL DDL + Power BI report', completed: false }],
      updatedAt: now,
    };
  });

  return { projects };
}
