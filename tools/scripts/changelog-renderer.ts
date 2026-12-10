import { execFileSync } from 'node:child_process';
import { readCachedProjectGraph } from '@nx/devkit';
import DefaultChangelogRenderer from 'nx/release/changelog-renderer';

type Changes = ConstructorParameters<typeof DefaultChangelogRenderer>[0]['changes'];

/**
 * Nx attributes a commit to every project ('*') when it touches any file outside all
 * projects (tools/demo, tools/assets, root package.json, README.md, tsconfig.base.json, ...).
 * In this repo nearly every plugin commit also updates its demo, so a project changelog
 * only keeps such a commit when it also changed files inside that project's root.
 */
export default class ProjectScopedChangelogRenderer extends DefaultChangelogRenderer {
	protected filterChanges(changes: Changes, project: string | null): Changes {
		const filtered = super.filterChanges(changes, project);
		if (project === null) {
			return filtered;
		}
		const root = projectRoot(project);
		return filtered.filter((c) => c.affectedProjects !== '*' || !c.shortHash || commitTouches(c.shortHash, root));
	}
}

function projectRoot(project: string): string {
	const root = readCachedProjectGraph().nodes[project]?.data.root;
	if (!root) {
		throw new Error(`changelog-renderer: no project root found for "${project}"`);
	}
	return root;
}

function commitTouches(sha: string, root: string): boolean {
	const files = execFileSync('git', ['diff-tree', '--no-commit-id', '--name-only', '-r', '-m', sha, '--', `${root}/`], { encoding: 'utf8' });
	return files.trim().length > 0;
}
