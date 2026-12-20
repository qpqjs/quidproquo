import type { ReactNode } from 'react';

import { ChangeDeploy } from './ChangeDeploy';
import { ChangeImpact } from './ChangeImpact';
import { Change } from './ChangesFile';
import { MarkdownText } from './MarkdownText';
import styles from './styles.module.css';

const IMPACT_LABEL: Record<ChangeImpact, string> = {
  [ChangeImpact.None]: '',
  [ChangeImpact.Api]: 'Breaking: code',
  [ChangeImpact.Data]: 'Breaking: data',
};

const DEPLOY_NOW_NOTE = 'Deploy this version to every environment before upgrading any further.';
const DEPLOY_LATER_NOTE = 'This needs a deploy. It can go out with this version or any later one.';

// A data change that says nothing is treated the safe way: deploy before going on.
const deployNote = (change: Change): string => (change.deploy === ChangeDeploy.WithAnyLaterRelease ? DEPLOY_LATER_NOTE : DEPLOY_NOW_NOTE);

/** One change: what it is, which packages it touches and, when it asks something of an app, how to upgrade. */
export const ChangeCard = ({ change }: { change: Change }): ReactNode => (
  <article className={change.impact === ChangeImpact.None ? styles.change : `${styles.change} ${styles.changeBreaking}`} id={change.id}>
    <header className={styles.changeHeader}>
      <div className={styles.changeTitleRow}>
        <h3 className={styles.changeTitle}>
          <MarkdownTitle title={change.title} />
        </h3>
        {change.impact !== ChangeImpact.None && <span className={`${styles.badge} ${styles.badgeBreakingSolid}`}>{IMPACT_LABEL[change.impact]}</span>}
      </div>
      <div className={styles.badges}>
        {change.needsDecision && <span className={`${styles.badge} ${styles.badgeDecision}`}>Needs a decision</span>}
        {change.packages.map((name) => (
          <span key={name} className={styles.badge}>
            {name}
          </span>
        ))}
      </div>
    </header>

    <div className={styles.prose}>
      <MarkdownText text={change.description} />
    </div>

    {change.upgradePath && (
      <section className={styles.upgrade}>
        <h4 className={styles.upgradeHeading}>How to upgrade</h4>
        <div className={`${styles.prose} ${styles.upgradeSteps}`}>
          <MarkdownText text={change.upgradePath} />
        </div>
        {change.requiresDeployed && (
          <p className={styles.deploy}>
            Before installing this version, deploy and finish:{' '}
            {change.requiresDeployed.map((id, index) => (
              <span key={id}>
                {index > 0 && ', '}
                <a href={`#${id}`}>
                  <code>{id}</code>
                </a>
              </span>
            ))}
            .
          </p>
        )}
        {change.impact === ChangeImpact.Data && <p className={styles.deploy}>{deployNote(change)}</p>}
        {(change.detect || change.verify) && (
          <dl className={styles.facts}>
            {change.detect && (
              <>
                <dt>Affected if you have</dt>
                <dd>
                  <InlineMarkdown text={change.detect} />
                </dd>
              </>
            )}
            {change.verify && (
              <>
                <dt>Done when</dt>
                <dd>
                  <InlineMarkdown text={change.verify} />
                </dd>
              </>
            )}
          </dl>
        )}
      </section>
    )}
  </article>
);

const INLINE_CODE = /(`[^`]+`)/g;

const InlineMarkdown = ({ text }: { text: string }): ReactNode =>
  text
    .split(INLINE_CODE)
    .map((part, index) => (part.startsWith('`') && part.endsWith('`') && part.length > 2 ? <code key={index}>{part.slice(1, -1)}</code> : part));

const MarkdownTitle = ({ title }: { title: string }): ReactNode => <InlineMarkdown text={title} />;
