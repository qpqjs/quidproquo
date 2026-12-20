import type { ReactNode } from 'react';

import styles from './styles.module.css';
import { RuntimeReport, useRuntimeReports } from './useRuntimeReports';

const renderCell = (report: RuntimeReport, pick: (report: Required<RuntimeReport>['description']) => string): ReactNode => {
  if (report.description) {
    return <code>{pick(report.description)}</code>;
  }
  return <span className={styles.pending}>{report.failed ? 'no answer' : 'asking...'}</span>;
};

/**
 * The node and v8 versions AWS Lambda is running right now for each `defineJavascriptRuntime` choice. Lambda's
 * runtimes are evergreen (AWS moves the minor and patch versions under you), so this is read live from a deployed
 * service per node version rather than written down.
 */
export const AwsNodeRuntimesSection = (): ReactNode => {
  const reports = useRuntimeReports();

  return (
    <section className={styles.section}>
      <h2 id="aws-realtime-node-versions">AWS Realtime node versions</h2>
      <p className={styles.intro}>
        AWS keeps Lambda&apos;s node runtimes up to date on its own schedule, so <code>runtimeVersion: Node24</code> pins the major version and AWS
        picks the rest. Each row is a deployed service pinned to that version, asked just now what it is actually running.
      </p>

      <div className={styles.tableScroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Service</th>
              <th>defineJavascriptRuntime</th>
              <th>Node</th>
              <th>V8</th>
              <th>Platform</th>
            </tr>
          </thead>
          <tbody>
            {reports.map((report) => (
              <tr key={report.service}>
                <td>
                  <a href={report.url}>{report.service}</a>
                </td>
                <td>
                  <code>{report.setting}</code>
                </td>
                <td>{renderCell(report, (description) => description.runtime.version)}</td>
                <td>{renderCell(report, (description) => description.engine.version)}</td>
                <td>{renderCell(report, (description) => `${description.platform} ${description.arch}`)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
