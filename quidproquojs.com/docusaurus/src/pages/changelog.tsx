import type { ReactNode } from 'react';
import Layout from '@theme/Layout';

import builtInChanges from '../../../../changes/changes.json';
import { CHANGES_URL } from '../components/Changes/CHANGES_URL';
import { ChangesFile } from '../components/Changes/ChangesFile';
import { ReleaseSection } from '../components/Changes/ReleaseSection';
import styles from '../components/Changes/styles.module.css';
import { useLatestChanges } from '../components/Changes/useLatestChanges';
import { AwsNodeRuntimesSection } from '../components/NodeRuntimes/AwsNodeRuntimesSection';

const OLDER_CHANGELOG_URL = 'https://github.com/qpqjs/quidproquo/blob/main/CHANGELOG.md';

/** Every released version, newest first and open, with what changed in it and how to upgrade to it. */
export default function Changelog(): ReactNode {
  const { releases } = useLatestChanges(builtInChanges as ChangesFile);
  const [current] = releases;

  return (
    <Layout description="What changed in each release of quidproquo, and how to upgrade to it." title="Changelog">
      <main className={styles.page}>
        <h1>Changelog</h1>
        <p className={styles.intro}>
          What changed in each release and how to upgrade to it, newest first.{current ? ` The current version is ${current.version}.` : ''} To
          upgrade across several releases, work through them one at a time, oldest first. An app made with <code>create-qpq-app</code> has a Claude
          Code skill, <code>/upgradeqpq</code>, that does this for you. The same list is available as <a href={CHANGES_URL}>JSON</a>.
        </p>

        {releases.map((release) => (
          <ReleaseSection key={release.version} isCurrent={release === current} release={release} />
        ))}

        <p className={styles.older}>
          Releases before the oldest one here are in the <a href={OLDER_CHANGELOG_URL}>old changelog</a>.
        </p>

        <AwsNodeRuntimesSection />
      </main>
    </Layout>
  );
}
