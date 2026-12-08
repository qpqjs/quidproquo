import type { ReactNode } from 'react';

import { ChangeCard } from './ChangeCard';
import { ChangeImpact } from './ChangeImpact';
import { ChangesRelease } from './ChangesFile';
import styles from './styles.module.css';

const plural = (count: number, one: string, many: string): string => `${count} ${count === 1 ? one : many}`;

const countBreaking = (release: ChangesRelease): number => release.changes.filter((change) => change.impact !== ChangeImpact.None).length;

/** One released version as a section that opens and closes, with its changes inside. */
export const ReleaseSection = ({ release, isCurrent }: { release: ChangesRelease; isCurrent: boolean }): ReactNode => {
  const needsDeploy = release.changes.some((change) => change.impact === ChangeImpact.Data);
  const breaking = countBreaking(release);
  const regular = release.changes.length - breaking;

  return (
    <details className={styles.release} id={`v${release.version}`} open={isCurrent}>
      <summary className={styles.releaseSummary}>
        <span className={styles.releaseVersion}>{release.version}</span>
        {isCurrent && <span className={`${styles.badge} ${styles.badgeCurrent}`}>Current</span>}
        {needsDeploy && <span className={`${styles.badge} ${styles.badgeBreaking}`}>Deploy before upgrading further</span>}
        <span className={styles.releaseMeta}>
          {release.date}
          {breaking > 0 && (
            <>
              {' · '}
              <strong className={styles.releaseBreaking}>{plural(breaking, 'breaking change', 'breaking changes')}</strong>
            </>
          )}
          {regular > 0 && ` · ${plural(regular, 'regular change', 'regular changes')}`}
          {release.changes.length === 0 && ' · no changes'}
        </span>
      </summary>

      {release.changes.length === 0 && <p className={styles.empty}>Nothing in this release changes what the packages do for an app.</p>}
      {release.changes.map((change) => (
        <ChangeCard key={change.id} change={change} />
      ))}
    </details>
  );
};
