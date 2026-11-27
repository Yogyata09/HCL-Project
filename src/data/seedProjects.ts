import { ProjectSpec } from '../types/project';

export const SEED_PROJECTS: ProjectSpec[] = [
  {
    id: 'proj-01',
    index: 1,
    title: 'Multi-Warehouse Inventory Reconciliation & Stockout Early-Warning Pipeline',
    domain: 'Supply Chain & Retail',
    stackFocus:
      'Python (oracledb, Polars, Pandera schema validation); Oracle SQL (RANGE-HASH partitioned ledger, MERGE upsert, LAG/LEAD rolling days-of-supply); Power BI (Star schema, DAX safety-stock variance, drill-through SKU alerts)',
    dataSourceVerification:
      'ERP POS extracts + WMS CSV feeds (1.2M rows/day). Verified via row-count parity checks, SHA-256 batch checksums, and Oracle staging-to-core reconciliation views comparing gross receipts vs. net on-hand balances.',
    testCases: [
      { id: 'tc-01-1', label: 'TC-01: Duplicate SKU-Warehouse-Date receipt rejected by MERGE constraint', status: 'Verified' },
      { id: 'tc-01-2', label: 'TC-02: Negative stock adjustment triggers quarantine table & alert log', status: 'Verified' },
      { id: 'tc-01-3', label: 'TC-03: Late-arriving ASN feed recalculates 14-day rolling DOA accurately', status: 'Needs Review' },
      { id: 'tc-01-4', label: 'TC-04: Power BI DAX total matches Oracle MV_INVENTORY_DAILY to $0.00', status: 'Pending' },
    ],
    acceptanceCriteria: [
      '100% ledger parity between WMS source and Oracle fact table across 30-day backfill',
      'End-to-end daily batch ingestion + MV refresh completes in < 8 minutes',
      'Power BI report page load latency <= 1.8s at 95th percentile with RLS enabled',
    ],
    deliverables: [
      { id: 'del-01-1', label: 'Modular Python ETL package with pyproject.toml & pytest suite', completed: true },
      { id: 'del-01-2', label: 'Oracle DDL scripts (partitioned tables, indexes, MVs, DBMS_SCHEDULER job)', completed: true },
      { id: 'del-01-3', label: 'Power BI .pbix semantic model with incremental refresh & RLS roles', completed: false },
      { id: 'del-01-4', label: 'Data dictionary, lineage diagram, and QA reconciliation runbook', completed: false },
    ],
    updatedAt: '2026-11-24T10:15:00Z',
  },
  {
    id: 'proj-02',
    index: 2,
    title: 'Real-Time Card & ACH Anomaly Detection & AML Suspicious Activity Mart',
    domain: 'Finance & Risk',
    stackFocus:
      'Python (PyOD isolation forest, asyncio batch scorer, pytest fixtures); Oracle SQL (MATCH_RECOGNIZE velocity rules, analytical z-score windows, audit-trail triggers); Power BI (Executive risk heatmap, SAR triage queue, dynamic parameter thresholds)',
    dataSourceVerification:
      'Synthetic ISO-8583 & ACH settlement logs (850K txns/month) + OFAC watchlist feed. Verified through deterministic replay testing, confusion-matrix calibration against injected fraud scenarios, and Oracle referential integrity audits.',
    testCases: [
      { id: 'tc-02-1', label: 'TC-01: Structuring pattern (3 txns $9.5k-$9.9k in 24h) flagged by MATCH_RECOGNIZE', status: 'Verified' },
      { id: 'tc-02-2', label: 'TC-02: Cross-border velocity spike (<15 min impossible travel) scores >= 0.85 risk', status: 'Verified' },
      { id: 'tc-02-3', label: 'TC-03: PII masking preserves referential joins without exposing raw PAN/SSN', status: 'Verified' },
      { id: 'tc-02-4', label: 'TC-04: Null merchant category code defaults gracefully without pipeline abort', status: 'Pending' },
    ],
    acceptanceCriteria: [
      'Recall >= 92% and false-positive rate <= 4.5% on seeded synthetic AML benchmark',
      'Zero unmasked PAN/TIN columns present in BI presentation layer',
      '100% deterministic audit trail logging rule version and score timestamp per alert',
    ],
    deliverables: [
      { id: 'del-02-1', label: 'Python anomaly scoring engine & synthetic AML test data generator', completed: true },
      { id: 'del-02-2', label: 'Oracle SQL MATCH_RECOGNIZE rule library & masked reporting views', completed: true },
      { id: 'del-02-3', label: 'Power BI AML Investigator Workbench (.pbix) with case drill-through', completed: true },
      { id: 'del-02-4', label: 'Model validation memo & SQL execution plan tuning report', completed: false },
    ],
    updatedAt: '2026-11-25T14:30:00Z',
  },
  {
    id: 'proj-03',
    index: 3,
    title: 'Hospital 30-Day Readmission Cohort & Claims Denial Root-Cause Warehouse',
    domain: 'Healthcare Analytics',
    stackFocus:
      'Python (hl7/JSON normalizer, SciPy chi-square cohort tests, Great Expectations); Oracle SQL (SCD Type-2 patient/payer dimensions, hierarchical ICD-10 rollup via CONNECT BY); Power BI (Cohort survival curves, denial Pareto, HIPAA-safe aggregates)',
    dataSourceVerification:
      'Synthea FHIR/HL7 clinical encounters + X12 835/837 remittance claims (400K encounters). Verified via ICD-10/CPT code dictionary lookups, SCD-2 effective-date overlap checks, and CMS readmission formula cross-checks.',
    testCases: [
      { id: 'tc-03-1', label: 'TC-01: Overlapping SCD-2 effective_from/effective_to dates fail QA assertion', status: 'Verified' },
      { id: 'tc-03-2', label: 'TC-02: Planned chemotherapy readmissions excluded from 30-day unplanned rate', status: 'Needs Review' },
      { id: 'tc-03-3', label: 'TC-03: Denied claim adjustment codes reconcile 100% to billed-vs-paid delta', status: 'Pending' },
      { id: 'tc-03-4', label: 'TC-04: Cell suppression hides patient counts < 11 in departmental Power BI views', status: 'Verified' },
    ],
    acceptanceCriteria: [
      'Zero overlapping SCD Type-2 date intervals across all 4 dimension tables',
      'Readmission rate calculation matches reference SQL gold standard within +/- 0.01%',
      '100% of CARC/RARC denial codes mapped to standardized payer root-cause buckets',
    ],
    deliverables: [
      { id: 'del-03-1', label: 'Python FHIR/X12 ingestion & Great Expectations validation suite', completed: true },
      { id: 'del-03-2', label: 'Oracle SQL clinical star schema with SCD-2 merge procedures', completed: false },
      { id: 'del-03-3', label: 'Power BI Clinical Quality & Revenue Cycle dashboard (.pbix)', completed: false },
      { id: 'del-03-4', label: 'HIPAA de-identification checklist & DAX measure specification', completed: true },
    ],
    updatedAt: '2026-11-22T09:00:00Z',
  },
  {
    id: 'proj-04',
    index: 4,
    title: 'Telecom Subscriber Churn Attribution & Tower SLA Telemetry Monitor',
    domain: 'Telecom & Network Ops',
    stackFocus:
      'Python (scikit-learn gradient boosting, Polars CDR aggregation, Fast-batch loader); Oracle SQL (Interval partitioning by hour, materialized view logs, PERCENTILE_CONT latency KPIs); Power BI (Field-ops SLA map, churn driver decomposition tree)',
    dataSourceVerification:
      'Call Detail Records (CDR) + RAN cell-tower syslog metrics + CRM billing snapshots (2.4M events/week). Verified via timestamp monotonicity assertions, tower-ID foreign key coverage (>= 99.9%), and out-of-time churn holdout validation.',
    testCases: [
      { id: 'tc-04-1', label: 'TC-01: Out-of-order CDR timestamps routed to late-event partition without loss', status: 'Verified' },
      { id: 'tc-04-2', label: 'TC-02: Packet-loss > 2.5% for 3 consecutive 15-min intervals triggers SLA breach', status: 'Verified' },
      { id: 'tc-04-3', label: 'TC-03: Disconnected subscribers excluded from active ARPU denominator', status: 'Pending' },
      { id: 'tc-04-4', label: 'TC-04: Model feature pipeline prevents future billing leakage prior to churn date', status: 'Needs Review' },
    ],
    acceptanceCriteria: [
      'Churn classifier achieves PR-AUC >= 0.81 on 60-day out-of-time test window',
      'Hourly MV refresh sustains query response < 250ms for 90-day SLA trend queries',
      'Automated QA catches >= 99.95% of malformed CDR records before core load',
    ],
    deliverables: [
      { id: 'del-04-1', label: 'Python CDR aggregator & leak-free churn scoring pipeline', completed: true },
      { id: 'del-04-2', label: 'Oracle interval-partitioned telemetry schema & SLA rollup views', completed: true },
      { id: 'del-04-3', label: 'Power BI Executive Retention & Network SLA report (.pbix)', completed: false },
      { id: 'del-04-4', label: 'AWR/Explain Plan performance benchmark & operational alert playbook', completed: false },
    ],
    updatedAt: '2026-11-26T16:40:00Z',
  },
  {
    id: 'proj-05',
    index: 5,
    title: 'Omnichannel E-Commerce Cohort LTV & Marketing Attribution Engine',
    domain: 'E-Commerce & Growth',
    stackFocus:
      'Python (Markov-chain & time-decay attribution in NumPy/Pandas, Stripe/Shopify API parser); Oracle SQL (JSON_TABLE payload shredding, cohort retention matrix via PIVOT); Power BI (CAC:LTV payback curves, dynamic attribution model selector)',
    dataSourceVerification:
      'Clickstream UTM sessions + order/refund webhooks + ad spend CSVs (600K sessions, 95K orders). Verified via net-revenue tie-out (Gross - Discounts - Refunds = Net Revenue) and cross-channel spend sum validation.',
    testCases: [
      { id: 'tc-05-1', label: 'TC-01: Partial order refund updates customer cohort net LTV on same day', status: 'Verified' },
      { id: 'tc-05-2', label: 'TC-02: Multi-touch session path sums to 100.0% attributed order credit', status: 'Verified' },
      { id: 'tc-05-3', label: 'TC-03: Malformed JSON webhook payload routed to dead-letter table with reason', status: 'Verified' },
      { id: 'tc-05-4', label: 'TC-04: Currency conversion uses order-date FX rate rather than load-date rate', status: 'Verified' },
    ],
    acceptanceCriteria: [
      'Attributed revenue across channels sums to exact net order revenue (+/- $0.01)',
      'Cohort retention matrix reconciles 100% with Finance GL monthly net sales',
      'Dynamic Power BI attribution switch recalculates all visuals in < 1.2 seconds',
    ],
    deliverables: [
      { id: 'del-05-1', label: 'Python Markov attribution module & webhook ingestion CLI', completed: true },
      { id: 'del-05-2', label: 'Oracle JSON_TABLE staging layer & cohort analytical views', completed: true },
      { id: 'del-05-3', label: 'Power BI Growth & Unit Economics workbook (.pbix)', completed: true },
      { id: 'del-05-4', label: 'DAX calculation group spec & attribution methodology brief', completed: true },
    ],
    updatedAt: '2026-11-21T11:20:00Z',
  },
  {
    id: 'proj-06',
    index: 6,
    title: 'Smart Factory OEE Telemetry & Predictive Bearing Maintenance Analytics',
    domain: 'Manufacturing & IoT',
    stackFocus:
      'Python (SciPy FFT vibration feature extraction, sliding-window anomaly flags, SQLAlchemy/oracledb); Oracle SQL (External tables for Parquet/CSV edge dumps, dense time-series gap filling, OEE Availability*Performance*Quality); Power BI (Shift OEE waterfall, asset health timeline)',
    dataSourceVerification:
      'PLC sensor streams (temperature, RPM, vibration) + CMMS maintenance work orders (3.1M readings). Verified via physical range bounds (RPM >= 0, temp -20C..250C), shift-calendar boundary alignment, and downtime reason code completeness.',
    testCases: [
      { id: 'tc-06-1', label: 'TC-01: Sensor dropout > 5 min imputed as Unplanned Telemetry Gap (not Zero Speed)', status: 'Verified' },
      { id: 'tc-06-2', label: 'TC-02: Planned changeover excluded from OEE Availability loss calculation', status: 'Pending' },
      { id: 'tc-06-3', label: 'TC-03: FFT RMS vibration > 4.5 mm/s triggers maintenance alert 48h pre-failure', status: 'Needs Review' },
      { id: 'tc-06-4', label: 'TC-04: Multi-shift overnight run attributes production minutes to correct shift date', status: 'Verified' },
    ],
    acceptanceCriteria: [
      'OEE component product (A x P x Q) matches plant MES benchmark within 0.2 percentage points',
      'Predictive maintenance precision >= 85% with median lead time >= 36 hours',
      'Edge telemetry ingestion handles 50,000 rows/sec bulk array binding in Oracle',
    ],
    deliverables: [
      { id: 'del-06-1', label: 'Python signal-processing feature extractor & bulk Oracle loader', completed: true },
      { id: 'del-06-2', label: 'Oracle SQL OEE shift-rollup package & telemetry summary tables', completed: false },
      { id: 'del-06-3', label: 'Power BI Plant Director OEE & Asset Health dashboard (.pbix)', completed: false },
      { id: 'del-06-4', label: 'Sensor threshold specification & unit-test coverage report (> 90%)', completed: false },
    ],
    updatedAt: '2026-11-23T08:45:00Z',
  },
];
