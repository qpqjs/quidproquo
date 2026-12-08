import { Change } from './Change';
import { ChangeImpact } from './ChangeImpact';
import { ChangesRelease } from './ChangesFile';

const CHANGES_URL = 'https://github.com/qpqjs/quidproquo/blob/main/changes/changes.json';

const DEPLOY_NOTE = '**Deploy this version to every environment before upgrading any further.**';

const breakingSection = (change: Change): string =>
  [
    `### ${change.title}`,
    change.description,
    `**To upgrade:** ${change.upgradePath}`,
    ...(change.impact === ChangeImpact.Data ? [DEPLOY_NOTE] : []),
  ].join('\n\n');

// A list item keeps a multi-paragraph description inside the item by indenting what follows the first line.
const otherItem = (change: Change): string => {
  const text = [change.description, ...(change.upgradePath ? [change.upgradePath] : [])].join('\n\n');

  return `- **${change.title}.** ${text.replace(/\n/g, '\n  ')}`;
};

/** The markdown body of a release's GitHub release: the breaking changes with how to upgrade, then everything else. */
export const buildReleaseNotes = (release: ChangesRelease): string => {
  const breaking = release.changes.filter((change) => change.impact !== ChangeImpact.None);
  const others = release.changes.filter((change) => change.impact === ChangeImpact.None);

  const sections = [
    ...(breaking.length > 0 ? ['## Breaking changes', ...breaking.map(breakingSection)] : []),
    ...(others.length > 0 ? ['## Changes', others.map(otherItem).join('\n')] : []),
    ...(release.changes.length === 0 ? ['Nothing in this release changes what the packages do for an app.'] : []),
    `Every release and how to upgrade to it: [changes.json](${CHANGES_URL}).`,
  ];

  return sections.join('\n\n');
};
