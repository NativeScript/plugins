import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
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

	/**
	 * The default renderer keeps only the first line after `BREAKING CHANGE:`, which truncates
	 * hard-wrapped footers. This keeps the whole footer (up to the git trailers), unwrapped to one
	 * line. A commit that spans several packages can give one note per package, each on its own
	 * line starting with the package name (`@nativescript/google-maps-utils: ...`); a project's
	 * changelog then shows only its own note.
	 */
	protected extractBreakingChangeExplanation(message: string): string | null {
		const marker = 'BREAKING CHANGE:';
		const start = message?.indexOf(marker) ?? -1;
		if (start === -1) {
			return null;
		}
		const paragraphs = stripGitLogTail(message)
			.slice(start + marker.length)
			.split(/\n\s*\n/)
			.map((p) => p.split('\n').map((line) => line.trim()))
			.filter((lines) => lines.some(Boolean));
		while (paragraphs.length > 1 && paragraphs[paragraphs.length - 1].every((line) => !line || GIT_TRAILER.test(line))) {
			paragraphs.pop();
		}
		const lines = paragraphs.flatMap((p) => [...p, '']);

		const notes: { pkg: string | null; text: string[] }[] = [{ pkg: null, text: [] }];
		for (const line of lines) {
			const match = PACKAGE_NOTE.exec(line);
			if (match) {
				notes.push({ pkg: match[1], text: [match[2]] });
			} else {
				notes[notes.length - 1].text.push(line);
			}
		}
		const own = this.project ? notes.find((n) => n.pkg === packageName(this.project)) : undefined;
		const selected = notes.length > 1 && own ? [notes[0], own] : notes;
		const text = selected
			.map((n) => (notes.length > 1 && !own && n.pkg ? `${n.pkg}: ` : '') + n.text.join(' '))
			.join(' ')
			.replace(/\s+/g, ' ')
			.trim();
		return text || null;
	}
}

const GIT_TRAILER = /^[A-Za-z][\w-]*: \S/;
/**
 * Nx reads commits with `git log --pretty="...%b" --name-status`, so each body ends with the
 * format string's literal closing quote, the changed-file list, and the next record's opening quote.
 */
const GIT_LOG_TAIL = /"\s*(?:\n[ACDMRTUX]\d*\t[^\n]*|\n\s*)*"?\s*$/;

function stripGitLogTail(body: string): string {
	return body.replace(GIT_LOG_TAIL, '');
}
const PACKAGE_NOTE = /^(@[\w-]+\/[\w.-]+):\s*(.*)$/;

function packageName(project: string): string | undefined {
	try {
		return JSON.parse(readFileSync(join(projectRoot(project), 'package.json'), 'utf8')).name;
	} catch {
		return undefined;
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
