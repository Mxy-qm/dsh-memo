/**
 * Sandbox smoke for lib/client.js: load the real browser bundle with stubbed
 * react / react-dom / primitives / client-store, activate it with a stub
 * client context (including a uiSession binding source), and drive the
 * header button + popover panel through add / check / uncheck / delete.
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
		useAnchoredPosition: () => ({ left: 10, top: 10 }),
		useDismissOnOutsidePointer: () => {}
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
		innerHeight: 800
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
			case "@deepseek-ai/dsh-client-ui-primitives": return makePrimitivesStub();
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
check("inject：uiSession 在列", loadedExports.inject.includes("uiSession"), JSON.stringify(loadedExports.inject));

/* ── activate with a stub client context ── */
const DICT = {
	"memo.tooltip": "备忘录",
	"panel.title": "备忘录 · 本会话",
	"panel.empty": "还没有备忘录，输入第一条吧。",
	"panel.done": "已完成",
	"panel.add": "记下",
	"panel.limitText": "单条最多 {n} 字",
	"panel.limitCount": "本会话备忘已达 {n} 条上限，先清理一些吧"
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
	uiSession: {
		adapter: {
			current: {
				getSnapshot: () => ({ key: "s-test" }),
				subscribe: () => () => {}
			}
		}
	}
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
/**
 * Instance-stable render harness: real React keeps per-instance hook state,
 * so the stub keys one cells map per (component, key) pair in a store that
 * outlives single renders. MemoRow instances carry their item id as the JSX
 * key; singletons use the empty key.
 */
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

let view = renderAll(header.component, {});
const pill = () => find(view, (e) => e.type === "button" && has(e, "data-dsh-memo-button"));
check("渲染：pill 按钮出现且可用", pill().length === 1 && pill()[0].props.disabled !== true, "buttons=" + pill().length);
check("渲染：清单图标 + aria-label", view.some((e) => e.type?.__name === "IconChecklistOutlineRegular") && pill()[0].props["aria-label"] === "备忘录");
check("渲染：无备忘时无徽标", !view.some((e) => has(e, "data-dsh-memo-badge")));
check("渲染：面板默认关闭", !view.some((e) => has(e, "data-dsh-memo-panel")));

pill()[0].props.onClick();
await new Promise((r) => setImmediate(r));
view = renderAll(header.component, {});
const panel = () => find(view, (e) => has(e, "data-dsh-memo-panel"));
check("点击：面板打开（dialog 角色）", panel().length === 1 && panel()[0].props.role === "dialog", "panels=" + panel().length);
check("面板：空态文案", view.some((e) => e.type === "p" && e.props.children === DICT["panel.empty"]));

// Add a memo through the input row.
const input = () => find(view, (e) => has(e, "data-dsh-memo-input"));
check("面板：输入框存在", input().length === 1);
input()[0].props.onChange({ target: { value: "测试备忘一条" } });
await new Promise((r) => setImmediate(r));
view = renderAll(header.component, {});
check("输入：draft 状态传播", input()[0].props.value === "测试备忘一条", JSON.stringify(input()[0].props.value));
const addBtn = () => find(view, (e) => e.type?.__name === "Button" && has(e, "data-dsh-memo-add"));
check("面板：记下按钮存在", addBtn().length === 1);
addBtn()[0].props.onClick();
await new Promise((r) => setImmediate(r));
view = renderAll(header.component, {});
const rowTexts = () => find(view, (e) => e.type === "span" && e.props?.className === "DSMx_text").map((e) => e.props.children);
check("添加：行出现且文本正确", rowTexts().includes("测试备忘一条"), JSON.stringify(rowTexts()));
check("添加：徽标显示 1", view.some((e) => has(e, "data-dsh-memo-badge") && e.props.children === "1"));
check("添加：输入框清空", input()[0].props.value === "");

// Check it done: open list empties, done section appears with count.
const checkbox = () => find(view, (e) => e.type === "input" && e.props?.type === "checkbox");
check("勾选：复选框存在且未勾", checkbox().length === 1 && checkbox()[0].props.checked === false);
checkbox()[0].props.onChange({ target: { checked: true } });
await new Promise((r) => setImmediate(r));
view = renderAll(header.component, {});
check("勾选：open 区清空、徽标消失", !view.some((e) => e.type === "span" && e.props?.className === "DSMx_text") && !view.some((e) => has(e, "data-dsh-memo-badge")));
const doneToggle = () => find(view, (e) => has(e, "data-dsh-memo-done-toggle"));
check("勾选：已完成折叠头显示 (1)", doneToggle().length === 1 && doneToggle()[0].props.children.some((c) => String(c).includes("(1)")), JSON.stringify(doneToggle()[0]?.props.children));

// Expand done and delete the row.
doneToggle()[0].props.onClick();
await new Promise((r) => setImmediate(r));
view = renderAll(header.component, {});
const delBtn = () => find(view, (e) => has(e, "data-dsh-memo-del"));
check("展开：已完成行出现", rowTexts().includes("测试备忘一条"), JSON.stringify(rowTexts()));
check("展开：删除按钮存在", delBtn().length === 1);
delBtn()[0].props.onClick();
await new Promise((r) => setImmediate(r));
view = renderAll(header.component, {});
check("删除：回到空态", !view.some((e) => e.type === "span" && e.props?.className === "DSMx_text") && view.some((e) => e.type === "p" && e.props.children === DICT["panel.empty"]));

// Over-cap text is refused with the limit hint.
input()[0].props.onChange({ target: { value: "x".repeat(501) } });
await new Promise((r) => setImmediate(r));
view = renderAll(header.component, {});
addBtn()[0].props.onClick();
await new Promise((r) => setImmediate(r));
view = renderAll(header.component, {});
check("超限：拒绝并提示", view.some((e) => e.type === "div" && e.props?.className === "DSMx_hint" && e.props.children === "单条最多 500 字") && rowTexts().length === 0);

// Session isolation: a different binding id sees a different list.
stubCtx.uiSession.adapter.current.getSnapshot = () => ({ key: "s-other" });
view = renderAll(header.component, {});
check("隔离：换会话后为空、无徽标", !view.some((e) => has(e, "data-dsh-memo-badge")) && view.some((e) => e.type === "p" && e.props.children === DICT["panel.empty"]));
stubCtx.uiSession.adapter.current.getSnapshot = () => ({ sessionId: "s-test" });

console.log("\ncases: " + (failures.length === 0 ? "all green" : failures.length + " failure(s)"));
if (failures.length > 0) {
	console.error(failures.map((f) => "- " + f).join("\n"));
	process.exit(1);
}
