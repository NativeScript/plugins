#!/usr/bin/env node
/**
 * Creates (or updates) a GitHub Release for each release tag, using the matching entry of the
 * project's CHANGELOG.md as the notes.
 *
 *   node tools/scripts/create-github-releases.mjs --head          # every release tag on HEAD
 *   node tools/scripts/create-github-releases.mjs 7.0.0-imagepicker 2.0.0-google-maps
 *   node tools/scripts/create-github-releases.mjs --dry-run --head  # print notes, change nothing
 *
 * Packages are versioned independently, so "Latest" follows the most recently created stable release
 * rather than the highest version number.
 *
 * Tags follow nx.json's releaseTagPattern, "{version}-{projectName}". Requires an authenticated
 * `gh` (GH_TOKEN in CI).
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const SEMVER = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

function run(cmd, args, input) {
	return execFileSync(cmd, args, { encoding: 'utf8', input, stdio: [input === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe'] });
}

function releaseProjects() {
	const projects = new Map();
	for (const dir of readdirSync('packages')) {
		const projectJson = join('packages', dir, 'project.json');
		const packageJson = join('packages', dir, 'package.json');
		if (existsSync(projectJson) && existsSync(packageJson)) {
			const name = JSON.parse(readFileSync(projectJson, 'utf8')).name ?? dir;
			projects.set(name, { root: join('packages', dir), packageName: JSON.parse(readFileSync(packageJson, 'utf8')).name });
		}
	}
	return projects;
}

/** Project names may contain hyphens and prerelease versions too, so take the longest project suffix that leaves a valid version. */
function parseTag(tag, projects) {
	let best = null;
	for (const [name, info] of projects) {
		const suffix = `-${name}`;
		const version = tag.endsWith(suffix) ? tag.slice(0, -suffix.length) : null;
		if (version && SEMVER.test(version) && (!best || name.length > best.project.length)) {
			best = { project: name, version, ...info };
		}
	}
	return best;
}

function changelogEntry(root, version) {
	const file = join(root, 'CHANGELOG.md');
	if (!existsSync(file)) {
		return null;
	}
	const lines = readFileSync(file, 'utf8').split('\n');
	const escaped = version.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
	const start = lines.findIndex((line) => new RegExp(`^#{1,2} ${escaped}(\\s|$)`).test(line));
	if (start === -1) {
		return null;
	}
	let end = lines.findIndex((line, i) => i > start && /^#{1,2} \d/.test(line));
	if (end === -1) {
		end = lines.length;
	}
	return lines
		.slice(start + 1, end)
		.join('\n')
		.trim();
}

function releaseExists(tag) {
	try {
		run('gh', ['release', 'view', tag, '--json', 'tagName']);
		return true;
	} catch {
		return false;
	}
}

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const repoUrl = run('gh', ['repo', 'view', '--json', 'url', '-q', '.url']).trim();
const tags = args.includes('--head')
	? run('git', ['tag', '--points-at', 'HEAD'])
			.split('\n')
			.map((t) => t.trim())
			.filter(Boolean)
	: args.filter((a) => !a.startsWith('--'));

const projects = releaseProjects();
let failed = false;
for (const tag of tags) {
	const info = parseTag(tag, projects);
	if (!info) {
		console.log(`skip ${tag}: not a {version}-{project} release tag`);
		continue;
	}
	const entry = changelogEntry(info.root, info.version);
	const npmUrl = `https://www.npmjs.com/package/${info.packageName}/v/${info.version}`;
	const notes = `${entry ?? `See [CHANGELOG.md](${repoUrl}/blob/${tag}/${info.root}/CHANGELOG.md).`}\n\n**npm:** [${info.packageName}@${info.version}](${npmUrl})\n`;
	const title = `${info.packageName} ${info.version}`;
	const prerelease = info.version.includes('-');
	if (dryRun) {
		console.log(`--- ${tag} | ${title}${prerelease ? ' (prerelease)' : ''}${entry ? '' : ' (no CHANGELOG entry)'}\n${notes}`);
		continue;
	}
	try {
		if (releaseExists(tag)) {
			run('gh', ['release', 'edit', tag, '--title', title, '--notes-file', '-', `--prerelease=${prerelease}`], notes);
			console.log(`updated ${tag}`);
		} else {
			run('gh', ['release', 'create', tag, '--verify-tag', '--title', title, '--notes-file', '-', ...(prerelease ? ['--prerelease', '--latest=false'] : ['--latest'])], notes);
			console.log(`created ${tag}`);
		}
	} catch (e) {
		failed = true;
		console.error(`failed ${tag}: ${e.stderr || e.message}`);
	}
}
process.exit(failed ? 1 : 0);
