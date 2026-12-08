import { Change } from './Change';
import { ChangeImpact } from './ChangeImpact';
import { ChangesRelease } from './ChangesFile';
import { mustDeployBeforeNextRelease } from './mustDeployBeforeNextRelease';

const CHANGES_URL = 'https://github.com/qpqjs/quidproquo/blob/main/changes/changes.json';

const DEPLOY_NOTE = '**Deploy this version to every environment before upgrading any further.**';

const DEPLOY_LATER_NOTE = '**This needs a deploy. It can go out with this version or any later one.**';

const deployNotes = (change: Change): string[] => [
  ...(change.requiresDeployed
    ? [`**Before installing this version, deploy and finish:** ${change.requiresDeployed.map((id) => `\`${id}\``).join(', ')}.`]
    : []),
  ...(change.impact === ChangeImpact.Data ? [mustDeployBeforeNextRelease(change) ? DEPLOY_NOTE : DEPLOY_LATER_NOTE] : []),
];

const breakingSection = (change: Change): string =>
  [`### ${change.title}`, change.description, `**To upgrade:** ${change.upgradePath}`, ...deployNotes(change)].join('\n\n');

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
