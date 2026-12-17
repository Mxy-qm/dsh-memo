/**
 * Sandbox smoke for lib/client.js: load the real browser bundle with stubbed
 * react / react-dom / primitives / client-store, activate it with a stub
 * client context, and drive the header button + popover panel through add /
 * click-to-copy-and-fill / remove / save-from-composer.
 *
 * Usage: node scripts/smoke.mjs
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CLIENT = path.join(HERE, "..", "lib", "client.js");
const ELEMENT = Symbol("dsh.element");

const failures = [];
const check = (name, ok, detail) => {
	if (ok !== true) failures.push(name + ": " + (detail ?? "assertion failed"));
	console.log("  " + (ok === true ? "ok" : "--") + "  " + name + (ok === true ? "" : " ← " + (detail ?? "")));
};

/* ── stubs ── */
function makeElement(type, props, key) {
	return { $$typeof: ELEMENT, type: type, props: props ?? {}, key: key };
}
const clipboardWrites = [];
const copyTimers = [];
const copiedRows = new Map();
function makePrimitivesStub() {
	const member = (name) => {
		const stub = function PrimitiveStub() {
			return "stub:" + name;
		};
		stub.__stub = true;
		stub.__name = name;
		return stub;
	};
	const base = {
		relativeTime: () => ({ unit: "minutes", n: 5 }),
		useDismissOnOutsidePointer: () => {},
		// The shipped clipboard atoms: one write channel and a one-second marker.
		writeClipboard: (value) => {
			clipboardWrites.push(value);
			return Promise.resolve(true);
		},
		useClipboardCopy: (value) => ({
			copied: copiedRows.get(value) === true,
			onCopy: () => {
				void base.writeClipboard(value).then(() => {
					copiedRows.set(value, true);
					copyTimers.push(() => { copiedRows.delete(value); });
				});
			}
		})
	};
	return new Proxy(base, {
		get: (t, p) => (p in t ? t[p] : p === "__esModule" ? true : member(String(p)))
	});
}
function makeStoreStub() {
	// Mirrors the REAL dsh-client-store shape: a plain, NON-callable object
	// with getSnapshot/subscribe/set.
	return {
		createSnapshotStore(initial) {
			let value = initial;
			const subs = new Set();
			return {
				getSnapshot: () => value,
				subscribe: (fn) => {
					subs.add(fn);
					return () => subs.delete(fn);
				},
				set: (next) => {
					value = next;
					for (const fn of subs) fn();
				}
			};
		}
	};
}
function createRuntime() {
	const runtime = { ctx: undefined };
	const react = {
		useState(initial) {
			const ctx = runtime.ctx;
			const index = ctx.index++;
			if (!ctx.cells.has(index)) ctx.cells.set(index, typeof initial === "function" ? initial() : initial);
			const read = () => ctx.cells.get(index);
			return [
				read(),
				(next) => {
					const value = typeof next === "function" ? next(read()) : next;
					ctx.cells.set(index, value);
					ctx.dirty = true;
				}
			];
		},
		useSyncExternalStore(subscribe, getSnapshot) {
			subscribe(() => {});
			return getSnapshot();
		},
		useRef: (initial) => ({ current: initial ?? { getBoundingClientRect: () => ({ left: 300, top: 8, right: 340, bottom: 40 }) } }),
		useLayoutEffect(fn) {
			fn();
			return () => {};
		},
		useCallback: (fn) => fn,
		useEffect(fn) {
			runtime.ctx.effects.push(fn);
		}
	};
	const jsxRuntime = { jsx: makeElement, jsxs: makeElement, Fragment: Object.assign(function Fragment() {}, { __stub: true }) };
	return { runtime: runtime, react: react, jsxRuntime: jsxRuntime };
}

/* ── load the bundle ── */
const text = fs.readFileSync(CLIENT, "utf8");
let registration;
const { runtime, react, jsxRuntime } = createRuntime();
const sandbox = {
	window: {
		__ModuleLoader__: { load(candidate) { registration = candidate; } },
		addEventListener: () => {},
		removeEventListener: () => {},
		innerWidth: 1280,
		innerHeight: 800,
		setTimeout: (fn) => { copyTimers.push(fn); return copyTimers.length; },
		clearTimeout: () => {}
	},
	console: console,
	document: undefined,
	crypto: { randomUUID: () => "uuid-test" }
};
let loadedExports;
try {
	new vm.Script(text, { filename: "client.js" }).runInNewContext(sandbox);
	loadedExports = registration.factory((specifier) => {
		switch (specifier) {
			case "react": return react;
			case "react/jsx-runtime": return jsxRuntime;
			case "react-dom": return { createPortal: (node) => node };
			case "@deepseek-ai/dsh-client-ui-primitives/client": return makePrimitivesStub();
			case "@deepseek-ai/dsh-client-store": return makeStoreStub();
			default: throw new Error("unexpected require(" + specifier + ")");
		}
	});
	check("加载：模块注册并求值成功", true);
} catch (error) {
	check("加载：模块注册并求值成功", false, error.message);
	console.error(failures.join("\n"));
	process.exit(1);
}
check("导出：apply/inject", typeof loadedExports.apply === "function" && Array.isArray(loadedExports.inject));
check("inject：只依赖 slots 与 locale", JSON.stringify(loadedExports.inject) === JSON.stringify(["slots", "locale"]), JSON.stringify(loadedExports.inject));

/* ── activate with a stub client context ── */
const DICT = {
	"memo.tooltip": "备忘录",
	"panel.title": "备忘录 · 本会话",
	"panel.empty": "还没有备忘录，输入第一条吧。",
	"panel.copied": "已复制",
	"panel.copiedFilled": "已复制并填入",
	"panel.fromComposer": "从输入框记下",
	"panel.fromComposerEmpty": "输入框里没有内容",
	"panel.savedCopied": "已记下并复制",
	"panel.savedCopyFailed": "已记下（复制未成功）",
	"a11y.fromComposer": "把输入框里的内容记成一条备忘",
	"panel.limitText": "单条最多 {n} 字"
};
const registrations = [];
const styleTags = [];
const stubCtx = {
	effect(fn) {
		fn();
		return () => {};
	},
	locale: {
		register: () => () => {},
		bind: () => (key, params) => String(DICT[key] ?? key).replace(/\{(\w+)\}/gu, (_m, n) => params?.[n] ?? "{" + n + "}")
	},
	slots: {
		inject(name, callback) {
			callback();
			return () => {};
		},
		register(options, component) {
			registrations.push({ name: options?.name, options: options, component: component });
			return () => {};
		}
	},
};
sandbox.document = {
	querySelector: () => null,
	createElement: () => ({ dataset: {}, style: {}, set textContent(v) { styleTags.push(v); } }),
	head: { appendChild: () => {} },
	body: {}
};
try {
	loadedExports.apply(stubCtx);
	check("激活：apply 无异常", true);
} catch (error) {
	check("激活：apply 无异常", false, error.message + " / " + (error.stack?.split("\n")[1] ?? ""));
	console.error(failures.join("\n"));
	process.exit(1);
}
const header = registrations.find((r) => r.name === "conversation.session.header.utilities");
check("注册：头部槽位", header !== undefined, "未找到 conversation.session.header.utilities 注册");
check("注册：id=dsh-memo、order=-8", header?.options?.id === "dsh-memo" && header?.options?.order === -8, JSON.stringify(header?.options));
check("样式：CSS 注入一次", styleTags.length === 1 && styleTags[0].includes("DSMx_pill"), "tags=" + styleTags.length);
if (header === undefined) {
	console.error(failures.join("\n"));
	process.exit(1);
}

/* ── render + interact ── */
const makeRenderer = (runtimeRef) => {
	const hookStore = new Map();
	const cellsFor = (type, key) => {
		const id = (type?.__hookName ?? type?.name ?? String(type)) + "|" + (key ?? "");
		if (!hookStore.has(id)) hookStore.set(id, new Map());
		return hookStore.get(id);
	};
	const render = (component, props) => {
		const run = (fn, p, cells) => {
			let tree;
			let dirty = true;
			let passes = 0;
			while (dirty && passes < 8) {
				const ctx = { index: 0, cells: cells, dirty: false, effects: [] };
				runtimeRef.ctx = ctx;
				tree = fn(p);
				dirty = ctx.dirty;
				passes += 1;
			}
			return tree;
		};
		const tree = run(component, props, cellsFor(component, ""));
		const elements = [];
		const visit = (node, depth) => {
			if (node === null || node === undefined || typeof node === "boolean") return;
			if (Array.isArray(node)) { for (const child of node) visit(child, depth); return; }
			if (typeof node !== "object" || node.$$typeof !== ELEMENT) return;
			elements.push(node);
			const { type } = node;
			if (typeof type === "function" && type.__stub !== true && depth < 60) {
				const subtree = run(type, node.props ?? {}, cellsFor(type, node.key));
				visit(subtree, depth + 1);
			} else if (type.__stub === true) {
				for (const value of Object.values(node.props ?? {})) visit(value, depth);
			} else {
				visit(node.props?.children, depth);
			}
		};
		visit(tree, 0);
		return elements;
	};
	return render;
};
const renderAll = makeRenderer(runtime);
const has = (e, k) => e.props !== undefined && e.props !== null && Object.prototype.hasOwnProperty.call(e.props, k);
const find = (elements, pred) => elements.filter(pred);
const settle = () => new Promise((r) => setImmediate(r));
const flushTimers = () => { for (const fn of copyTimers.splice(0)) fn(); };

let sessionProp = "s-test";
// Composer stubs: the session-scope slot supplies useInput / inputActions.
let composerDraft = "";
const setDrafts = [];
const composerUseInput = (selector) => selector({ draft: composerDraft });
const inputActionsStub = { setDraft(next) { setDrafts.push(next); composerDraft = next; } };
const baseProps = () => ({ sessionId: sessionProp, useInput: composerUseInput, inputActions: inputActionsStub });
let view = renderAll(header.component, baseProps());
const pill = () => find(view, (e) => e.type === "button" && has(e, "data-dsh-memo-button"));
check("渲染：pill 按钮出现且可用", pill().length === 1 && pill()[0].props.disabled !== true, "buttons=" + pill().length);
check("渲染：清单图标 + aria-label", view.some((e) => e.type?.__name === "IconChecklistOutlineRegular") && pill()[0].props["aria-label"] === "备忘录");
check("渲染：无备忘时无徽标", !view.some((e) => has(e, "data-dsh-memo-badge")));
check("渲染：面板默认关闭", !view.some((e) => has(e, "data-dsh-memo-panel")));

pill()[0].props.onClick();
await settle();
view = renderAll(header.component, baseProps());
const panel = () => find(view, (e) => has(e, "data-dsh-memo-panel"));
check("点击：面板打开（dialog 角色）", panel().length === 1 && panel()[0].props.role === "dialog", "panels=" + panel().length);
check("面板：空态文案", view.some((e) => e.type === "p" && e.props.children === DICT["panel.empty"]));

// Add a memo through the input row.
const input = () => find(view, (e) => has(e, "data-dsh-memo-input"));
check("面板：输入框存在", input().length === 1);
input()[0].props.onChange({ target: { value: "测试备忘一条" } });
await settle();
view = renderAll(header.component, baseProps());
const addBtn = () => find(view, (e) => e.type?.__name === "Button" && has(e, "data-dsh-memo-add"));
check("面板：记下按钮存在", addBtn().length === 1);
addBtn()[0].props.onClick();
await settle();
view = renderAll(header.component, baseProps());
const rowTexts = () => find(view, (e) => e.type === "span" && e.props?.className === "DSMx_text").map((e) => e.props.children);
check("添加：行出现且文本正确", rowTexts().includes("测试备忘一条"), JSON.stringify(rowTexts()));
check("添加：徽标显示 1", view.some((e) => has(e, "data-dsh-memo-badge") && e.props.children === "1"));
check("添加：输入框清空", input()[0].props.value === "");
check("结构：无复选框", find(view, (e) => e.type === "input" && e.props?.type === "checkbox").length === 0);

// Click the row: copy the text, fill the composer, and remove the memo.
const row = () => find(view, (e) => has(e, "data-dsh-memo-row"))[0];
check("行：可点击（onClick 存在）", typeof row()?.props?.onClick === "function");
const writesBeforeClick = clipboardWrites.length;
row().props.onClick();
await settle();
view = renderAll(header.component, baseProps());
check("行点击：clipboard 收到全文", clipboardWrites.length === writesBeforeClick + 1 && clipboardWrites[clipboardWrites.length - 1] === "测试备忘一条", JSON.stringify(clipboardWrites));
check("行点击：填入输入框", setDrafts[setDrafts.length - 1] === "测试备忘一条" && composerDraft === "测试备忘一条", JSON.stringify({ drafts: setDrafts, composer: composerDraft }));
check("行点击：该条备忘被移除", rowTexts().length === 0 && !rowTexts().includes("测试备忘一条"), JSON.stringify(rowTexts()));
check("行点击：回到空态、无徽标", !view.some((e) => has(e, "data-dsh-memo-badge")) && view.some((e) => e.type === "p" && e.props.children === DICT["panel.empty"]));
check("行点击：提示「已复制并填入」", view.some((e) => e.props?.className === "DSMx_hint" && e.props.children === "已复制并填入"), find(view, (e) => e.props?.className === "DSMx_hint").map((e) => e.props.children).join(","));
flushTimers();
await settle();
view = renderAll(header.component, baseProps());

// Enter submits; Shift+Enter does not; newlines round-trip.
input()[0].props.onChange({ target: { value: "第一行" } });
await settle();
view = renderAll(header.component, baseProps());
let entered = false;
input()[0].props.onKeyDown({ key: "Enter", shiftKey: false, preventDefault: () => { entered = true; } });
await settle();
view = renderAll(header.component, baseProps());
check("回车：提交并阻止默认换行", entered === true && rowTexts().includes("第一行"), JSON.stringify(rowTexts()));
let shiftPrevented = false;
input()[0].props.onChange({ target: { value: "第一行\n第二行" } });
await settle();
view = renderAll(header.component, baseProps());
input()[0].props.onKeyDown({ key: "Enter", shiftKey: true, preventDefault: () => { shiftPrevented = true; } });
await settle();
view = renderAll(header.component, baseProps());
check("Shift+回车：不提交不拦截", shiftPrevented === false && rowTexts().includes("第一行") && input()[0].props.value === "第一行\n第二行", JSON.stringify(input()[0].props.value));
addBtn()[0].props.onClick();
await settle();
view = renderAll(header.component, baseProps());
check("多行：换行完整保留", rowTexts().includes("第一行\n第二行"), JSON.stringify(rowTexts()));

// Remove rows one by one until empty.
const delBtn = () => find(view, (e) => has(e, "data-dsh-memo-del"));
check("移除：每行都有移除按钮", delBtn().length >= 1 && delBtn().length === rowTexts().length, "del=" + delBtn().length + " rows=" + rowTexts().length);
while (rowTexts().length > 0) {
	const victim = rowTexts()[0];
	delBtn()[0].props.onClick({ stopPropagation: () => {} });
	await settle();
	view = renderAll(header.component, baseProps());
	if (rowTexts().includes(victim) && rowTexts().length > 0) { check("移除：点击的行被删掉", false, victim); break; }
}
check("移除：全部删完回到空态", rowTexts().length === 0 && !view.some((e) => has(e, "data-dsh-memo-badge")) && view.some((e) => e.type === "p" && e.props.children === DICT["panel.empty"]));

// Over-cap text is refused with the limit hint.
input()[0].props.onChange({ target: { value: "x".repeat(501) } });
await settle();
view = renderAll(header.component, baseProps());
addBtn()[0].props.onClick();
await settle();
view = renderAll(header.component, baseProps());
check("超限：拒绝并提示", view.some((e) => e.type === "div" && e.props?.className === "DSMx_hint" && e.props.children === "单条最多 500 字") && rowTexts().length === 0);

// ── 输入框 → 备忘录：面板标题栏的「从输入框记下」
const fromBtn = () => find(view, (e) => e.type === "button" && has(e, "data-dsh-memo-from-composer"))[0];
check("记下：面板有「从输入框记下」按钮", fromBtn() !== undefined);
composerDraft = "";
view = renderAll(header.component, baseProps());
check("记下：输入框为空时禁用", fromBtn()?.props?.disabled === true, JSON.stringify(fromBtn()?.props?.disabled));
composerDraft = "从输入框来的一条";
view = renderAll(header.component, baseProps());
check("记下：输入框有内容后可用", fromBtn()?.props?.disabled === false);
const clipboardBefore = clipboardWrites.length;
fromBtn().props.onClick();
await settle();
view = renderAll(header.component, baseProps());
check("记下：备忘多了一条", rowTexts().includes("从输入框来的一条"), JSON.stringify(rowTexts()));
check("记下：输入框被清空", setDrafts[setDrafts.length - 1] === "" && composerDraft === "", JSON.stringify(composerDraft));
check("记下：剪贴板收到这段字", clipboardWrites.length === clipboardBefore + 1 && clipboardWrites[clipboardWrites.length - 1] === "从输入框来的一条", JSON.stringify(clipboardWrites));
check("记下：提示「已记下并复制」", view.some((e) => e.props?.className === "DSMx_hint" && e.props.children === "已记下并复制"), find(view, (e) => e.props?.className === "DSMx_hint").map((e) => e.props.children).join(","));
// 清掉上一段的计时器，再测「点行 = 复制 + 填入 + 移除」
flushTimers();
await settle();
composerDraft = "";
setDrafts.length = 0;
view = renderAll(header.component, baseProps());
const rowEl = () => find(view, (e) => has(e, "data-dsh-memo-row"))[0];
const writesBeforeFill = clipboardWrites.length;
rowEl().props.onClick();
await settle();
view = renderAll(header.component, baseProps());
check("行点击：剪贴板收到全文", clipboardWrites.length === writesBeforeFill + 1 && clipboardWrites[clipboardWrites.length - 1] === "从输入框来的一条", JSON.stringify(clipboardWrites));
check("行点击：输入框为空时填入备忘", setDrafts.length >= 1 && setDrafts[setDrafts.length - 1] === "从输入框来的一条" && composerDraft === "从输入框来的一条", JSON.stringify(setDrafts));
check("行点击：该条已从列表移除", !rowTexts().includes("从输入框来的一条") && rowTexts().length === 0, JSON.stringify(rowTexts()));
check("行点击：提示「已复制并填入」", view.some((e) => e.props?.className === "DSMx_hint" && e.props.children === "已复制并填入"), find(view, (e) => e.props?.className === "DSMx_hint").map((e) => e.props.children).join(","));
flushTimers();
await settle();
// 追加：先加一条备忘；输入框已有内容时点行 = 换行追加 + 移除
input()[0].props.onChange({ target: { value: "追加目标" } });
await settle();
view = renderAll(header.component, baseProps());
addBtn()[0].props.onClick();
await settle();
view = renderAll(header.component, baseProps());
composerDraft = "已有内容  \n";
setDrafts.length = 0;
view = renderAll(header.component, baseProps());
rowEl().props.onClick();
await settle();
view = renderAll(header.component, baseProps());
check("行点击：已有内容时换行追加", setDrafts[0] === "已有内容\n追加目标" && composerDraft === "已有内容\n追加目标", JSON.stringify(setDrafts));
check("行点击：追加后该条同样被移除", rowTexts().length === 0, JSON.stringify(rowTexts()));
flushTimers();
await settle();
composerDraft = "";
view = renderAll(header.component, baseProps());
// 多行草稿完整保留
composerDraft = "甲行\n乙行";
view = renderAll(header.component, baseProps());
fromBtn().props.onClick();
await settle();
view = renderAll(header.component, baseProps());
check("记下：多行草稿换行完整保留", rowTexts().includes("甲行\n乙行") && composerDraft === "", JSON.stringify({ rows: rowTexts(), composer: composerDraft }));
copyTimers[copyTimers.length - 1]?.();
await settle();
// 超 500 字：拒绝且不清空不复制
composerDraft = "y".repeat(501);
setDrafts.length = 0;
const writesBeforeOverCap = clipboardWrites.length;
view = renderAll(header.component, baseProps());
fromBtn().props.onClick();
await settle();
view = renderAll(header.component, baseProps());
check("记下：草稿超 500 字时拒绝且不清空不复制", composerDraft.length === 501 && setDrafts.length === 0 && clipboardWrites.length === writesBeforeOverCap && rowTexts().every((t) => t !== "y".repeat(501)) && view.some((e) => e.props?.className === "DSMx_hint" && e.props.children === "单条最多 500 字"), JSON.stringify({ composer: composerDraft.length, drafts: setDrafts.length, writes: clipboardWrites.length - writesBeforeOverCap }));
copyTimers[copyTimers.length - 1]?.();
await settle();
// 槽位不提供输入能力时：优雅降级（只复制，不移除、不填入）
composerDraft = "没有能力时";
setDrafts.length = 0;
view = renderAll(header.component, { sessionId: sessionProp });
check("降级：无 inputActions 时「从输入框记下」禁用", fromBtn()?.props?.disabled === true);
const rowsBeforeDegrade = rowTexts().length;
const writesBeforeDegrade = clipboardWrites.length;
rowEl().props.onClick();
await settle();
view = renderAll(header.component, { sessionId: sessionProp });
check("降级：无 inputActions 时点击行仍复制", clipboardWrites.length === writesBeforeDegrade + 1 && setDrafts.length === 0, JSON.stringify({ w: clipboardWrites.length, d: setDrafts.length }));
check("降级：无 inputActions 时标记为「已复制」", find(view, (e) => has(e, "data-dsh-memo-time")).some((e) => e.props.children === "已复制"));
check("降级：无 inputActions 时备忘不被移除", rowTexts().length === rowsBeforeDegrade && rowTexts().length > 0, JSON.stringify(rowTexts()));
const writesBeforeDegradeRepeat = clipboardWrites.length;
rowEl().props.onClick();
await settle();
check("降级：标记期间再点不重复复制", clipboardWrites.length === writesBeforeDegradeRepeat, JSON.stringify(clipboardWrites));
flushTimers();
await settle();
composerDraft = "";
view = renderAll(header.component, baseProps());
// Session isolation: a different binding id sees a different list.
sessionProp = "s-other";
view = renderAll(header.component, { sessionId: sessionProp });
check("隔离：换会话后为空、无徽标", !view.some((e) => has(e, "data-dsh-memo-badge")) && view.some((e) => e.type === "p" && e.props.children === DICT["panel.empty"]));
sessionProp = "s-test";

console.log("\ncases: " + (failures.length === 0 ? "all green" : failures.length + " failure(s)"));
if (failures.length > 0) {
	console.error(failures.map((f) => "- " + f).join("\n"));
	process.exit(1);
}
