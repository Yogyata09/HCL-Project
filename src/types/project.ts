export type TestCaseStatus = 'Pending' | 'Verified' | 'Needs Review';

export interface TestCaseItem {
  id: string;
  label: string;
  status: TestCaseStatus;
}

export interface DeliverableItem {
  id: string;
  label: string;
  completed: boolean;
}

export interface ProjectSpec {
  id: string;
  index: number;
  title: string;
  domain: string;
  stackFocus: string;
  dataSourceVerification: string;
  testCases: TestCaseItem[];
  acceptanceCriteria: string[];
  deliverables: DeliverableItem[];
  updatedAt: string;
}

export type ActiveView = 'matrix' | 'verification' | 'deliverables';
export type GridDensity = 'compact' | 'comfortable';
export type StackFilter = 'All' | 'Python' | 'Oracle SQL' | 'Power BI';

export const COLUMN_HEADERS = [
  '#',
  'Professional Project Title',
  'Domain',
  'Core Python / Oracle SQL / Power BI Focus',
  'Data Source and Verification Approach',
  'Key Test Cases',
  'Measurable Acceptance Criteria',
  'Industry-Grade Deliverables',
] as const;
