/**
 * One-shot pre-install checks for dsh-memo:
 *   1. syntax: every JS file parses (vm.Script for the browser bundle,
 *      dynamic import for the host module);
 *   2. BOM: no file starts with EF BB BF (the not-a-package hazard);
 *   3. manifest: dsh.bundle object + patch behind exports + files whitelist;
 *   4. manager-style JSON.parse on package.json;
 *   5. locale JSON parses; icon is a valid non-empty SVG;
 *   6. patch row uses the package-relative entry (bare names fail here).
 *   7. DSH 0.3.0 client contract: primitives required through its /client
 *      subpath (the bare specifier is the empty Host entry), the client
 *      baseline rows declared in dsh.client.inject, and engines.dsh set.
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = process.argv[2];
const problems = [];
const files = [];
(function walk(dir) {
	for (const name of fs.readdirSync(dir)) {
		if ([".git", "node_modules"].includes(name)) continue;
		const p = path.join(dir, name);
		if (fs.statSync(p).isDirectory()) walk(p);
		else files.push(p);
	}
})(root);
for (const p of files) {
	const b = fs.readFileSync(p);
	if (b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf) problems.push("BOM: " + p);
}
const js = files.filter((p) => p.endsWith(".js"));
for (const p of js) {
	const text = fs.readFileSync(p, "utf8");
	if (text.includes("window.__ModuleLoader__")) {
		try {
			new vm.Script(text, { filename: p });
		} catch (error) {
			problems.push("syntax: " + p + ": " + error.message);
		}
	} else {
		try {
			const mod = await import("file:///" + p.replace(/\\/gu, "/"));
			if (typeof mod.apply !== "function") problems.push("module " + p + " does not export apply()");
		} catch (error) {
			problems.push("import: " + p + ": " + error.message);
		}
	}
}
const manifest = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
if (manifest.dsh?.bundle?.patch !== "./cordis.patch.yml") problems.push("dsh.bundle.patch must be ./cordis.patch.yml");
if (manifest.exports?.["./cordis.patch.yml"] !== "./cordis.patch.yml") problems.push("exports must re-export ./cordis.patch.yml");
if (!manifest.files?.includes("cordis.patch.yml")) problems.push("files must include cordis.patch.yml");
if (!manifest.files?.includes("lib/client.js")) problems.push("files must include lib/client.js");
if (manifest.dsh?.client?.platform !== "web") problems.push("dsh.client.platform must be web");
const inject = manifest.dsh?.client?.inject;
if (!Array.isArray(inject)) problems.push("dsh.client.inject must list the client rows this bundle loads after");
else {
	for (const name of [
		"@deepseek-ai/dsh-client-locale",
		"@deepseek-ai/dsh-client-ui-conversation",
		"@deepseek-ai/dsh-client-ui-primitives"
	]) {
		if (!inject.includes(name)) problems.push("dsh.client.inject must include " + name);
	}
}
if (typeof manifest.engines?.dsh !== "string" || !manifest.engines.dsh.startsWith("^")) {
	problems.push('engines.dsh must declare a caret DSH range, e.g. "^0.3.0-rc.2"');
}
if (typeof manifest.license !== "string" || manifest.license.trim() === "") {
	problems.push("package.json must declare a license");
}
for (const docFile of ["README.md", "README.zh.md", "LICENSE"]) {
	if (!manifest.files?.includes(docFile)) problems.push("files must include " + docFile);
	if (!fs.existsSync(path.join(root, docFile))) problems.push("missing required file: " + docFile);
}
if (manifest.license === "SEE LICENSE IN LICENSE") {
	const licenseText = fs.existsSync(path.join(root, "LICENSE")) ? fs.readFileSync(path.join(root, "LICENSE"), "utf8").trim() : "";
	if (licenseText.length === 0) problems.push("LICENSE file must not be empty when license is SEE LICENSE IN LICENSE");
}
const bundle = fs.readFileSync(path.join(root, "lib", "client.js"), "utf8");
if (!bundle.includes('id: ' + JSON.stringify(manifest.name))) {
	problems.push("lib/client.js ModuleLoader id must match package.json name (" + manifest.name + ")");
}
if (!bundle.includes('const PACKAGE = ' + JSON.stringify(manifest.name) + ';')) {
	problems.push("lib/client.js PACKAGE constant must match package.json name (" + manifest.name + ")");
}
if (bundle.includes('require("@deepseek-ai/dsh-client-ui-primitives")')) {
	problems.push("lib/client.js must require the primitives /client subpath, not the bare Host entry");
}
if (!bundle.includes('require("@deepseek-ai/dsh-client-ui-primitives/client")')) {
	problems.push("lib/client.js must require the primitives /client subpath");
}
const patch = fs.readFileSync(path.join(root, "cordis.patch.yml"), "utf8");
if (patch.includes("\t")) problems.push("cordis.patch.yml contains a tab");
if (!patch.includes('name: "./lib/index.js"')) problems.push('cordis.patch.yml must insert name: "./lib/index.js" (package-relative)');
if (!patch.includes("id: dsh-memo")) problems.push("cordis.patch.yml must insert id: dsh-memo");
if (manifest.exports?.["./locale/*.json"] !== "./locale/*.json") problems.push("exports must re-export ./locale/*.json (plugin manager resolves locale via ESM exports)");
for (const locale of ["en", "zh"]) {
	const meta = JSON.parse(fs.readFileSync(path.join(root, "locale", locale + ".json"), "utf8"));
	if (typeof meta.meta?.title !== "string" || meta.meta.title.length === 0) problems.push("locale/" + locale + ".json meta.title missing");
	if (typeof meta.meta?.description !== "string" || meta.meta.description.length === 0) problems.push("locale/" + locale + ".json meta.description missing");
	if (meta.meta?.detail !== undefined && !fs.existsSync(path.join(root, meta.meta.detail))) {
		problems.push("locale/" + locale + ".json meta.detail target missing: " + meta.meta.detail);
	}
}
if (manifest.icon !== "./icon.svg") problems.push("package.json must declare icon: ./icon.svg (plugin page cards read it)");
if (manifest.exports?.["./icon"] !== "./icon.svg") problems.push("exports must re-export ./icon");
const icon = fs.readFileSync(path.join(root, "icon.svg"), "utf8");
if (!icon.startsWith("<svg") || !icon.includes("</svg>") || icon.length > 256 * 1024) problems.push("icon.svg malformed or oversized");

console.log("checked " + files.length + " files (" + js.length + " JS parsed, BOM scan, manifest, patch, locales, icon)");
if (problems.length > 0) {
	console.error(problems.map((p) => "FAIL " + p).join("\n"));
	process.exit(1);
}
console.log("pre-install checks: all green");
