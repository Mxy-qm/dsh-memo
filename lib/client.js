window.__ModuleLoader__.load({
	id: "@local/dsh-memo",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		const react = require("react");
		const react_dom = require("react-dom");
		const react_jsx_runtime = require("react/jsx-runtime");
		const _deepseek_ai_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives/client");
		const _deepseek_ai_dsh_client_store = require("@deepseek-ai/dsh-client-store");
		//#region constants
		/** Locale namespace owned by this plugin. */
		const NS = "memo";
		/** This package's name (diagnostics + style tag id). */
		const PACKAGE = "@local/dsh-memo";
		/** The Loader row this package inserts (see cordis.patch.yml). */
		const ROW_ID = "dsh-memo";
		/** LocalStorage key for the per-session memo map (the shipped settings use the same store mechanism). */
		const STORE_KEY = "dsh.memo.v1";
		/** Per-item text cap. */
		const MAX_TEXT = 500;
		/** Per-session item cap. */
		const MAX_ITEMS = 500;
		/** Panel geometry. */
		const PANEL_WIDTH = 320;
		/** How long a transient panel hint stays up. */
		const HINT_MS = 1500;
		//#endregion
		//#region locales
		const zh = {
			"memo.tooltip": "备忘录",
			"panel.title": "备忘录 · 本会话",
			"panel.empty": "还没有备忘录，输入第一条吧。",
			"panel.inputPlaceholder": "记一条备忘…",
			"panel.add": "记下",
			"panel.limitText": "单条最多 {n} 字",
			"panel.limitCount": "本会话备忘已达 {n} 条上限，先清理一些吧",
			"panel.noSession": "当前没有打开的会话",
			"panel.copied": "已复制",
			"panel.copiedFilled": "已复制并填入",
			"panel.fromComposer": "从输入框记下",
			"panel.fromComposerEmpty": "输入框里没有内容",
			"panel.savedCopied": "已记下并复制",
			"panel.savedCopyFailed": "已记下（复制未成功）",
			"time.now": "刚刚",
			"time.minutes": "{n}分前",
			"time.hours": "{n}时前",
			"time.days": "{n}天前",
			"time.months": "{n}个月前",
			"time.years": "{n}年前",
			"a11y.remove": "移除这条备忘",
			"a11y.copy": "点击复制、填入输入框并移除这条备忘",
			"a11y.fromComposer": "把输入框里的内容记成一条备忘"
		};
		const en = {
			"memo.tooltip": "Memo",
			"panel.title": "Memo · this session",
			"panel.empty": "No memos yet — type the first one below.",
			"panel.inputPlaceholder": "Write a memo…",
			"panel.add": "Add",
			"panel.limitText": "At most {n} characters per memo",
			"panel.limitCount": "This session reached the {n}-memo cap; clean up first",
			"panel.noSession": "No session is open",
			"panel.copied": "Copied",
			"panel.copiedFilled": "Copied and filled",
			"panel.fromComposer": "Save input",
			"panel.fromComposerEmpty": "The input box is empty",
			"panel.savedCopied": "Saved and copied",
			"panel.savedCopyFailed": "Saved (copy failed)",
			"time.now": "just now",
			"time.minutes": "{n}m ago",
			"time.hours": "{n}h ago",
			"time.days": "{n}d ago",
			"time.months": "{n}mo ago",
			"time.years": "{n}y ago",
			"a11y.remove": "Remove this memo",
			"a11y.copy": "Click to copy it, fill it into the input, and remove this memo",
			"a11y.fromComposer": "Save the input content as a memo"
		};
		//#endregion
		//#region styles
		/**
		 * Own class family (prefixed to avoid collisions). The pill geometry
		 * deliberately matches the local dsh-open-browser-button pill and the
		 * dsh-open-in-app-patch side-by-side app buttons (32px tall, radius-md,
		 * same borders and hover) so the controls read as one group in the header.
		 */
		const css =
			".DSMx_anchor{flex:none;align-self:center;display:inline-flex;position:relative}" +
			".DSMx_pill{box-sizing:border-box;border:.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md);color:var(--dsw-alias-label-primary);white-space:nowrap;cursor:pointer;background:0 0;justify-content:center;align-items:center;font-family:var(--dsw-font-family);font-size:11px;line-height:16px;display:inline-flex;height:32px;padding:7px 8px}" +
			".DSMx_pill:hover:not(:disabled),.DSMx_pill:focus-visible{background:var(--dsw-alias-interactive-bg-hover)}" +
			".DSMx_pill:disabled{cursor:default;opacity:.6}" +
			".DSMx_badge{position:absolute;top:-5px;right:-5px;min-width:15px;height:15px;box-sizing:border-box;padding:0 4px;border-radius:8px;background:var(--dsw-alias-status-error,#e5484d);color:#fff;font-size:10px;line-height:15px;text-align:center;pointer-events:none}" +
			".DSMx_panel{position:fixed;box-sizing:border-box;width:" + PANEL_WIDTH + "px;max-height:420px;display:flex;flex-direction:column;border:.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-lg);background:linear-gradient(var(--dsw-menu-surface-fill,var(--dsw-alias-bg-surface,transparent)),var(--dsw-menu-surface-fill,var(--dsw-alias-bg-surface,transparent))),var(--dsw-alias-bg-base,Canvas);backdrop-filter:none;box-shadow:0 8px 24px rgba(0,0,0,.18);z-index:60;font-family:var(--dsw-font-family);color:var(--dsw-alias-label-primary)}" +
			".DSMx_head{display:flex;align-items:center;justify-content:space-between;padding:8px 10px 6px;font-size:12px;font-weight:600;flex:none}" +
			".DSMx_close{border:0;background:0 0;color:var(--dsw-alias-label-secondary);cursor:pointer;font-size:12px;line-height:16px;padding:2px 4px;border-radius:var(--dsw-radius-sm)}" +
			".DSMx_close:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}" +
			".DSMx_headTools{display:inline-flex;align-items:center;gap:4px}" +
			".DSMx_headBtn{border:0;background:0 0;color:var(--dsw-alias-label-secondary);cursor:pointer;font-family:var(--dsw-font-family);font-size:11px;line-height:16px;padding:2px 6px;border-radius:var(--dsw-radius-sm);white-space:nowrap}" +
			".DSMx_headBtn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}" +
			".DSMx_headBtn:disabled{cursor:default;opacity:.5}" +
			".DSMx_list{overflow:auto;padding:2px 6px;min-height:36px}" +
			".DSMx_row{display:flex;gap:6px;align-items:flex-start;padding:5px 4px;border-radius:var(--dsw-radius-sm);position:relative;cursor:pointer}" +
			".DSMx_row:hover{background:var(--dsw-alias-interactive-bg-hover)}" +
			".DSMx_text{flex:1;min-width:0;font-size:12px;line-height:18px;white-space:pre-wrap;word-break:break-word}" +
			".DSMx_time{flex:none;font-size:10px;line-height:18px;color:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-secondary));padding-left:2px}" +
			".DSMx_timeCopied{color:var(--dsw-alias-state-success-primary,#30a46c)}" +
			".DSMx_del{flex:none;visibility:hidden;border:0;background:0 0;color:var(--dsw-alias-label-secondary);cursor:pointer;font-size:12px;line-height:18px;padding:0 4px;border-radius:var(--dsw-radius-sm)}" +
			".DSMx_row:hover .DSMx_del,.DSMx_del:focus-visible{visibility:visible}" +
			".DSMx_del:hover{color:var(--dsw-alias-status-error,#e5484d)}" +
			".DSMx_empty{padding:10px 6px;font-size:12px;color:var(--dsw-alias-label-secondary)}" +
			".DSMx_inputRow{display:flex;gap:6px;padding:8px;flex:none;border-top:.5px solid var(--dsw-alias-border-l4)}" +
			".DSMx_input{flex:1;box-sizing:border-box;min-height:30px;max-height:120px;padding:4px 8px;border:.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-sm);background:0 0;color:var(--dsw-alias-label-primary);font-family:var(--dsw-font-family);font-size:12px;line-height:18px;min-width:0;resize:none;overflow-y:auto}" +
			".DSMx_input:focus-visible{outline:1px solid var(--dsw-alias-border-l4)}" +
			".DSMx_hint{padding:0 10px 6px;font-size:11px;color:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-secondary));flex:none}";
		//#endregion
		//#region utilities
		const newId = () =>
			typeof crypto?.randomUUID === "function" ? crypto.randomUUID() : "id-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);
		/** Relative-time label from a primitives-style breakdown. */
		function timeLabel(t, createdAt, now) {
			const span = _deepseek_ai_dsh_client_ui_primitives.relativeTime(createdAt, now);
			return t("time." + span.unit, { n: span.n });
		}
		/** The memo list of one session from the persisted map. */
		const listFor = (map, sessionId) => (typeof sessionId === "string" && Array.isArray(map?.[sessionId]) ? map[sessionId] : []);
		/**
		 * Position the panel below the anchor's right edge, clamped into the
		 * viewport. Uses the nominal panel width until the element measures,
		 * so the first frame already lands inside the screen.
		 * @param open - whether the panel is open.
		 * @param anchorRef - ref on the anchor (the pill wrapper).
		 * @param panelRef - ref on the panel element.
		 * @returns the resolved position, or null while closed.
		 */
		function usePanelPosition(open, anchorRef, panelRef) {
			const [position, setPosition] = (0, react.useState)(null);
			(0, react.useLayoutEffect)(() => {
				if (open !== true) {
					setPosition(null);
					return;
				}
				const update = () => {
					const rect = anchorRef.current?.getBoundingClientRect();
					if (rect === undefined) return;
					const element = panelRef.current;
					const width = element?.offsetWidth ?? PANEL_WIDTH;
					const height = element?.offsetHeight ?? 0;
					let left = rect.right - width;
					let top = rect.bottom + 6;
					left = Math.min(Math.max(left, 8), Math.max(8, window.innerWidth - width - 8));
					if (height > 0) top = Math.min(Math.max(top, 8), Math.max(8, window.innerHeight - height - 8));
					setPosition((previous) => (previous !== null && previous.left === left && previous.top === top ? previous : { left: left, top: top }));
				};
				update();
				window.addEventListener("scroll", update, true);
				window.addEventListener("resize", update);
				let observer = null;
				if (typeof ResizeObserver === "function" && panelRef.current !== null) {
					observer = new ResizeObserver(update);
					observer.observe(panelRef.current);
				}
				return () => {
					window.removeEventListener("scroll", update, true);
					window.removeEventListener("resize", update);
					if (observer !== null) observer.disconnect();
				};
			}, [open]);
			return position;
		}
		//#endregion
		/** Required services: the slot registry and the locale dictionaries. */
		const inject = ["slots", "locale"];
		/**
		 * Client plugin body: dictionaries, the persisted per-session memo map,
		 * and the header button with its popover panel.
		 * @param ctx - client root context.
		 */
		function apply(ctx) {
			ctx.effect(() => ctx.locale.register(NS, { zh, en }), "dsh-memo: dictionaries");
			const t = ctx.locale.bind(NS);
			/** SessionId to memo-item array; persisted to LocalStorage across restarts. */
			const memos = (0, _deepseek_ai_dsh_client_store.createSnapshotStore)({}, { persist: { name: STORE_KEY } });
			/**
			 * Reactive read of the store (a plain snapshot-store object, NOT
			 * callable; read via useSyncExternalStore).
			 * @returns the whole persisted map.
			 */
			const useMemos = () => (0, react.useSyncExternalStore)(memos.subscribe, memos.getSnapshot);
			ctx.effect(() => {
				const tagId = PACKAGE + "/panel.css";
				if (document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId) + "]") === null) {
					const tag = document.createElement("style");
					tag.dataset.plugin = PACKAGE;
					tag.dataset.pluginCss = tagId;
					tag.textContent = css;
					document.head.appendChild(tag);
					return () => tag.remove();
				}
				return undefined;
			}, "dsh-memo: styles");
			/** Replace one session's list in the persisted map. */
			const commit = (sessionId, items) => {
				memos.set({ ...memos.getSnapshot(), [sessionId]: items });
			};
			/** Append one memo (newest first). Enforces the caps. */
			const addMemo = (sessionId, raw) => {
				const text = raw.trim();
				if (text === "" || text.length > MAX_TEXT) return "text";
				const items = listFor(memos.getSnapshot(), sessionId);
				if (items.length >= MAX_ITEMS) return "count";
				commit(sessionId, [{ id: newId(), text: text, createdAt: Date.now(), updatedAt: Date.now() }, ...items]);
				return undefined;
			};
			/** Drop one memo by id. */
			const removeMemo = (sessionId, id) => {
				commit(sessionId, listFor(memos.getSnapshot(), sessionId).filter((item) => item.id !== id));
			};
			/**
			 * One memo row: the text (click the row to copy it, with a
			 * transient marker), the relative time, and a hover
			 * remove button. The clipboard write and its one-second marker come
			 * from the shipped `useClipboardCopy`, so this row owns no timer.
			 * Clicking the row also fills the memo into the session composer
			 * through the slot's `inputActions` and removes the memo, when the
			 * slot supplies them.
			 * @param props - item, sessionId, onFill.
			 * @returns the row.
			 */
			function MemoRow({ item, sessionId, onFill }) {
				const clipboard = _deepseek_ai_dsh_client_ui_primitives.useClipboardCopy(item.text);
				const copied = clipboard.copied === true;
				return (0, react_jsx_runtime.jsxs)("div", {
					className: "DSMx_row",
					"data-dsh-memo-row": item.id,
					title: t("a11y.copy"),
					onClick: () => {
						if (copied === true) return;
						clipboard.onCopy();
						onFill(item.text, item.id);
					},
					children: [
						(0, react_jsx_runtime.jsx)("span", { className: "DSMx_text", children: item.text }),
						(0, react_jsx_runtime.jsx)("span", {
							className: copied ? "DSMx_time DSMx_timeCopied" : "DSMx_time",
							"data-dsh-memo-time": item.id,
							children: copied ? t("panel.copied") : timeLabel(t, item.createdAt, Date.now())
						}),
						(0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: "DSMx_del",
							"aria-label": t("a11y.remove"),
							"data-dsh-memo-del": item.id,
							onClick: (event) => {
								event.stopPropagation();
								removeMemo(sessionId, item.id);
							},
							children: "✕"
						})
					]
				});
			}
			/**
			 * The popover panel: the session's memos, click-to-copy rows, and
			 * an input row that appends directly; the header button turns the
			 * composer draft into a memo. Escape and outside pointer close it.
			 * @param props - sessionId, open, onClose, anchorRef, composerDraft, inputActions.
			 * @returns the panel, or null while closed / positioning.
			 */
			function MemoPanel({ sessionId, open, onClose, anchorRef, composerDraft, inputActions }) {
				const map = useMemos();
				const items = listFor(map, sessionId);
				const [draft, setDraft] = (0, react.useState)("");
				const [hint, setHint] = (0, react.useState)(undefined);
				const hintTimer = (0, react.useRef)(null);
				const panelRef = (0, react.useRef)(null);
				const position = usePanelPosition(open, anchorRef, panelRef);
				_deepseek_ai_dsh_client_ui_primitives.useDismissOnOutsidePointer(panelRef, open, onClose, anchorRef);
				(0, react.useEffect)(() => () => {
					if (hintTimer.current !== null) window.clearTimeout(hintTimer.current);
				}, []);
				if (open !== true || position === null) return null;
				/** Whether this slot supplied the composer write action. */
				const canWriteComposer = typeof inputActions?.setDraft === "function";
				/** Show a hint that clears itself after HINT_MS. */
				const flash = (message) => {
					setHint(message);
					if (hintTimer.current !== null) window.clearTimeout(hintTimer.current);
					hintTimer.current = window.setTimeout(() => {
						hintTimer.current = null;
						setHint(undefined);
					}, HINT_MS);
				};
				/** Save the composer draft as the newest memo, copy it, and clear the composer text. */
				const takeFromComposer = () => {
					const problem = addMemo(sessionId, composerDraft);
					if (problem === "text") {
						flash(t("panel.limitText", { n: MAX_TEXT }));
						return;
					}
					if (problem === "count") {
						flash(t("panel.limitCount", { n: MAX_ITEMS }));
						return;
					}
					const saved = composerDraft.trim();
					inputActions.setDraft("");
					void _deepseek_ai_dsh_client_ui_primitives.writeClipboard(saved).then((ok) => {
						flash(ok === true ? t("panel.savedCopied") : t("panel.savedCopyFailed"));
					});
				};
				/** Move one memo into the composer and out of the list: set an empty draft, append after existing text. */
				const fillComposer = (text, itemId) => {
					if (canWriteComposer !== true) return;
					const next = composerDraft.trim() === "" ? text : composerDraft.replace(/\s+$/u, "") + "\n" + text;
					inputActions.setDraft(next);
					removeMemo(sessionId, itemId);
					flash(t("panel.copiedFilled"));
				};
				const submit = () => {
					const problem = addMemo(sessionId, draft);
					if (problem === undefined) {
						setDraft("");
						setHint(undefined);
					} else if (problem === "text") {
						setHint(t("panel.limitText", { n: MAX_TEXT }));
					} else {
						setHint(t("panel.limitCount", { n: MAX_ITEMS }));
					}
				};
				return (0, react_dom.createPortal)(
					(0, react_jsx_runtime.jsxs)("div", {
						className: "DSMx_panel",
						ref: panelRef,
						role: "dialog",
						"aria-label": t("panel.title"),
						"data-dsh-memo-panel": "",
						style: { left: position.left, top: position.top },
						onKeyDown: (event) => {
							if (event.key === "Escape") onClose();
						},
						children: [
							(0, react_jsx_runtime.jsxs)("div", {
								className: "DSMx_head",
								children: [
									(0, react_jsx_runtime.jsx)("span", { children: t("panel.title") }),
									(0, react_jsx_runtime.jsxs)("span", {
										className: "DSMx_headTools",
										children: [
											(0, react_jsx_runtime.jsx)("button", {
												type: "button",
												className: "DSMx_headBtn",
												"data-dsh-memo-from-composer": "",
												title: composerDraft.trim() === "" ? t("panel.fromComposerEmpty") : t("a11y.fromComposer"),
												disabled: composerDraft.trim() === "" || canWriteComposer !== true,
												onClick: takeFromComposer,
												children: t("panel.fromComposer")
											}),
											(0, react_jsx_runtime.jsx)("button", {
												type: "button",
												className: "DSMx_close",
												"aria-label": "close",
												onClick: onClose,
												children: "✕"
											})
										]
									})
							]
							}),
							(0, react_jsx_runtime.jsx)("div", {
								className: "DSMx_list",
								children:
									items.length === 0
										? (0, react_jsx_runtime.jsx)("p", { className: "DSMx_empty", children: t("panel.empty") })
										: items.map((item) =>
												(0, react_jsx_runtime.jsx)(MemoRow, { item: item, sessionId: sessionId, onFill: fillComposer }, item.id)
											)
							}),
							hint !== undefined ? (0, react_jsx_runtime.jsx)("div", { className: "DSMx_hint", children: hint }) : null,
							(0, react_jsx_runtime.jsxs)("div", {
								className: "DSMx_inputRow",
								children: [
									(0, react_jsx_runtime.jsx)("textarea", {
										className: "DSMx_input",
										rows: 1,
										value: draft,
										placeholder: t("panel.inputPlaceholder"),
										"aria-label": t("panel.inputPlaceholder"),
										"data-dsh-memo-input": "",
										onChange: (event) => {
											setDraft(event.target.value);
											const element = event.target;
											element.style = element.style ?? {};
											element.style.height = "auto";
											element.style.height = Math.min(120, element.scrollHeight ?? 30) + "px";
										},
										onKeyDown: (event) => {
											if (event.key === "Enter" && event.shiftKey !== true) {
												event.preventDefault();
												submit();
											}
										}
									}),
									(0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Button, {
										variant: "outline",
										size: "sm",
										onClick: submit,
										"data-dsh-memo-add": "",
										children: t("panel.add")
									})
								]
							})
						]
					}),
					document.body
				);
			}
			/** Fallback when the slot does not supply the composer input standard props. */
			const useNoDraft = () => "";
			/**
			 * The header control: a 32px checklist pill with an item-count
			 * badge, rendered into the official
			 * conversation.session.header.utilities slot next to the app
			 * buttons and the globe button.
			 * The Session id arrives as the slot's `sessionId` standard prop, so
			 * the control follows the open Session without reading a binding source.
			 * @param props - the slot standard props; sessionId is the open Session.
			 * @returns the control and its popover panel.
			 */
			function MemoButton({ sessionId, useInput, inputActions }) {
				const useDraft = typeof useInput === "function" ? useInput : useNoDraft;
				const composerDraft = useDraft((state) => state?.draft ?? "");
				const map = useMemos();
				const items = sessionId === undefined ? [] : listFor(map, sessionId);
				const [panelOpen, setPanelOpen] = (0, react.useState)(false);
				const anchorRef = (0, react.useRef)(null);
				return (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, {
					children: [
						(0, react_jsx_runtime.jsx)("span", {
							className: "DSMx_anchor",
							ref: anchorRef,
							children: [
								(0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tooltip, {
									portal: true,
									label: sessionId === undefined ? t("panel.noSession") : t("memo.tooltip"),
									side: "bottom",
									align: "end",
									delayMs: 500,
									children: (0, react_jsx_runtime.jsx)("button", {
										type: "button",
										className: "DSMx_pill",
										"aria-label": t("memo.tooltip"),
										"aria-haspopup": "dialog",
										"aria-expanded": panelOpen,
										"data-dsh-memo-button": "",
										disabled: sessionId === undefined,
										onClick: () => {
											setPanelOpen((value) => !value);
										},
										children: (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconChecklistOutlineRegular, { size: 18 })
									})
								}),
								items.length > 0
									? (0, react_jsx_runtime.jsx)("span", { className: "DSMx_badge", "data-dsh-memo-badge": "", children: items.length > 99 ? "99+" : String(items.length) })
									: null
							]
						}),
						sessionId !== undefined
							? (0, react_jsx_runtime.jsx)(MemoPanel, { sessionId: sessionId, open: panelOpen, anchorRef: anchorRef, composerDraft: composerDraft, inputActions: inputActions, onClose: () => {
									setPanelOpen(false);
								} })
							: null
					]
				});
			}
			ctx.effect(
				() =>
					ctx.slots.inject("conversation.session.header.utilities", () =>
						ctx.slots.register(
							{
								name: "conversation.session.header.utilities",
								id: ROW_ID,
								order: -8,
								locale: NS
							},
							MemoButton
						)
					),
				"dsh-memo: header utilities"
			);
		}
		//#endregion
		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	}
});
