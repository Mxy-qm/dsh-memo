window.__ModuleLoader__.load({
	id: "@local/dsh-memo",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		const react = require("react");
		const react_dom = require("react-dom");
		const react_jsx_runtime = require("react/jsx-runtime");
		const _deepseek_ai_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");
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
		//#endregion
		//#region locales
		const zh = {
			"memo.tooltip": "备忘录",
			"panel.title": "备忘录 · 本会话",
			"panel.empty": "还没有备忘录，输入第一条吧。",
			"panel.done": "已完成",
			"panel.inputPlaceholder": "记一条备忘…",
			"panel.add": "记下",
			"panel.limitText": "单条最多 {n} 字",
			"panel.limitCount": "本会话备忘已达 {n} 条上限，先清理一些吧",
			"panel.noSession": "当前没有打开的会话",
			"time.now": "刚刚",
			"time.minutes": "{n}分前",
			"time.hours": "{n}时前",
			"time.days": "{n}天前",
			"time.months": "{n}个月前",
			"time.years": "{n}年前",
			"a11y.delete": "删除这条备忘",
			"a11y.done": "标记为完成",
			"a11y.editHint": "双击编辑"
		};
		const en = {
			"memo.tooltip": "Memo",
			"panel.title": "Memo · this session",
			"panel.empty": "No memos yet — type the first one below.",
			"panel.done": "Done",
			"panel.inputPlaceholder": "Write a memo…",
			"panel.add": "Add",
			"panel.limitText": "At most {n} characters per memo",
			"panel.limitCount": "This session reached the {n}-memo cap; clean up first",
			"panel.noSession": "No session is open",
			"time.now": "just now",
			"time.minutes": "{n}m ago",
			"time.hours": "{n}h ago",
			"time.days": "{n}d ago",
			"time.months": "{n}mo ago",
			"time.years": "{n}y ago",
			"a11y.delete": "Delete this memo",
			"a11y.done": "Mark as done",
			"a11y.editHint": "Double-click to edit"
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
			".DSMx_list{overflow:auto;padding:2px 6px;min-height:36px}" +
			".DSMx_row{display:flex;gap:6px;align-items:flex-start;padding:5px 4px;border-radius:var(--dsw-radius-sm);position:relative}" +
			".DSMx_row:hover{background:var(--dsw-alias-interactive-bg-hover)}" +
			".DSMx_check{flex:none;margin-top:2px;accent-color:var(--dsw-alias-accent,#4aa3e8);cursor:pointer}" +
			".DSMx_text{flex:1;min-width:0;font-size:12px;line-height:18px;white-space:pre-wrap;word-break:break-word;cursor:text}" +
			".DSMx_rowDone .DSMx_text{text-decoration:line-through;color:var(--dsw-alias-label-secondary)}" +
			".DSMx_time{flex:none;font-size:10px;line-height:18px;color:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-secondary));padding-left:2px}" +
			".DSMx_del{flex:none;visibility:hidden;border:0;background:0 0;color:var(--dsw-alias-label-secondary);cursor:pointer;font-size:12px;line-height:18px;padding:0 4px;border-radius:var(--dsw-radius-sm)}" +
			".DSMx_row:hover .DSMx_del,.DSMx_del:focus-visible{visibility:visible}" +
			".DSMx_del:hover{color:var(--dsw-alias-status-error,#e5484d)}" +
			".DSMx_editInput{flex:1;min-width:0;box-sizing:border-box;height:26px;padding:2px 6px;border:.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-sm);background:0 0;color:var(--dsh-alias-label-primary,var(--dsw-alias-label-primary));font-family:var(--dsw-font-family);font-size:12px}" +
			".DSMx_editInput:focus-visible{outline:1px solid var(--dsw-alias-border-l4)}" +
			".DSMx_empty{padding:10px 6px;font-size:12px;color:var(--dsw-alias-label-secondary)}" +
			".DSMx_doneHead{display:flex;align-items:center;gap:4px;border:0;background:0 0;cursor:pointer;color:var(--dsw-alias-label-secondary);font-size:11px;padding:6px 8px 2px;flex:none}" +
			".DSMx_doneHead:hover{color:var(--dsw-alias-label-primary)}" +
			".DSMx_arrow{display:inline-block;transition:transform .12s ease;font-size:10px}" +
			".DSMx_arrowOpen{transform:rotate(90deg)}" +
			".DSMx_inputRow{display:flex;gap:6px;padding:8px;flex:none;border-top:.5px solid var(--dsw-alias-border-l4)}" +
			".DSMx_input{flex:1;box-sizing:border-box;height:30px;padding:4px 8px;border:.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-sm);background:0 0;color:var(--dsw-alias-label-primary);font-family:var(--dsw-font-family);font-size:12px;min-width:0}" +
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
		/**
		 * Position the panel below the anchor's right edge, clamped into the
		 * viewport. Uses the nominal panel width until the element measures,
		 * so the first frame already lands inside the screen (the shipped
		 * useAnchoredPosition computes with width 0 before the panel exists
		 * and lets it hang off the right edge).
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
		/** The memo list of one session from the persisted map. */
		const listFor = (map, sessionId) => (typeof sessionId === "string" && Array.isArray(map?.[sessionId]) ? map[sessionId] : []);
		//#endregion
		/** Required services: the slot registry, locale, and the session binding source. */
		const inject = ["slots", "locale", "uiSession"];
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
			/**
			 * Reactive read of the currently open Session id from the uiSession
			 * binding source; the snapshot is a binding whose key holds the
			 * session id and is undefined when no session is open.
			 * @returns the open session id, or undefined.
			 */
			const useSessionId = () => {
				const source = ctx.uiSession?.adapter?.current;
				const binding = source === undefined ? undefined : (0, react.useSyncExternalStore)(source.subscribe, source.getSnapshot);
				return typeof binding?.key === "string" && binding.key !== "" ? binding.key : undefined;
			};
			ctx.effect(() => {
				const tagId = PACKAGE + "/panel.css";
				if (document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId) + "]") === null) {
					const tag = document.createElement("style");
					tag.dataset.plugin = PACKAGE;
					tag.dataset.pluginCss = tagId;
					tag.textContent = css;
					document.head.appendChild(tag);
				}
			}, "dsh-memo: styles");
			/** Replace one session's list in the persisted map. */
			const commit = (sessionId, items) => {
				memos.set({ ...memos.getSnapshot(), [sessionId]: items });
			};
			/** Append one memo (open state, newest first). Enforces the caps. */
			const addMemo = (sessionId, raw) => {
				const text = raw.trim();
				if (text === "" || text.length > MAX_TEXT) return "text";
				const items = listFor(memos.getSnapshot(), sessionId);
				if (items.length >= MAX_ITEMS) return "count";
				commit(sessionId, [{ id: newId(), text: text, status: "open", createdAt: Date.now(), updatedAt: Date.now() }, ...items]);
				return undefined;
			};
			/** Toggle or retext one memo by id. */
			const patchMemo = (sessionId, id, patch) => {
				const items = listFor(memos.getSnapshot(), sessionId);
				const nextText = typeof patch.text === "string" ? patch.text.trim() : undefined;
				if (nextText !== undefined && (nextText === "" || nextText.length > MAX_TEXT)) return "text";
				commit(sessionId, items.map((item) => (item.id === id ? { ...item, ...patch, updatedAt: Date.now(), ...(nextText !== undefined ? { text: nextText } : {}) } : item)));
				return undefined;
			};
			/** Drop one memo by id. */
			const removeMemo = (sessionId, id) => {
				commit(sessionId, listFor(memos.getSnapshot(), sessionId).filter((item) => item.id !== id));
			};
			/**
			 * One memo row: checkbox + text (double-click to edit) + relative
			 * time + hover delete. Done rows render struck through; the parent
			 * decides which section shows them.
			 * @param props - item, sessionId, editing, setEditing.
			 * @returns the row.
			 */
			function MemoRow({ item, sessionId, editing, setEditing }) {
				const [draft, setDraft] = (0, react.useState)(item.text);
				const [savedDraft, setSavedDraft] = (0, react.useState)(item.text);
				if (savedDraft !== item.text) {
					setSavedDraft(item.text);
					setDraft(item.text);
				}
				const beginEdit = () => {
					setDraft(item.text);
					setEditing(item.id);
				};
				const saveEdit = () => {
					patchMemo(sessionId, item.id, { text: draft });
					setEditing(undefined);
				};
				return (0, react_jsx_runtime.jsxs)("div", {
					className: item.status === "done" ? "DSMx_row DSMx_rowDone" : "DSMx_row",
					"data-dsh-memo-row": item.id,
					children: [
						(0, react_jsx_runtime.jsx)("input", {
							type: "checkbox",
							className: "DSMx_check",
							checked: item.status === "done",
							"aria-label": t("a11y.done"),
							onChange: (event) => {
								patchMemo(sessionId, item.id, { status: event.target.checked ? "done" : "open" });
							}
						}),
						editing === item.id
							? (0, react_jsx_runtime.jsx)("input", {
									className: "DSMx_editInput",
									type: "text",
									value: draft,
									autoFocus: true,
									"data-dsh-memo-edit": item.id,
									onChange: (event) => {
										setDraft(event.target.value);
									},
									onBlur: saveEdit,
									onKeyDown: (event) => {
										if (event.key === "Enter") saveEdit();
										else if (event.key === "Escape") setEditing(undefined);
									}
								})
							: (0, react_jsx_runtime.jsx)("span", {
									className: "DSMx_text",
									title: t("a11y.editHint"),
									onDoubleClick: beginEdit,
									children: item.text
								}),
						(0, react_jsx_runtime.jsx)("span", { className: "DSMx_time", children: timeLabel(t, item.createdAt, Date.now()) }),
						(0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: "DSMx_del",
							"aria-label": t("a11y.delete"),
							"data-dsh-memo-del": item.id,
							onClick: () => {
								removeMemo(sessionId, item.id);
							},
							children: "✕"
						})
					]
				});
			}
			/**
			 * The popover panel: open items first, a collapsible done section,
			 * and an input row that appends directly. Escape and outside
			 * pointer close it.
			 * @param props - sessionId, open, onClose, anchorRef.
			 * @returns the panel, or null while closed / positioning.
			 */
			function MemoPanel({ sessionId, open, onClose, anchorRef }) {
				const map = useMemos();
				const items = listFor(map, sessionId);
				const openItems = items.filter((item) => item.status !== "done");
				const doneItems = items.filter((item) => item.status === "done");
				const [showDone, setShowDone] = (0, react.useState)(false);
				const [editing, setEditing] = (0, react.useState)(undefined);
				const [draft, setDraft] = (0, react.useState)("");
				const [hint, setHint] = (0, react.useState)(undefined);
				const panelRef = (0, react.useRef)(null);
				const position = usePanelPosition(open, anchorRef, panelRef);
				_deepseek_ai_dsh_client_ui_primitives.useDismissOnOutsidePointer(panelRef, open, onClose, anchorRef);
				if (open !== true || position === null) return null;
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
									(0, react_jsx_runtime.jsx)("button", {
										type: "button",
										className: "DSMx_close",
										"aria-label": "close",
										onClick: onClose,
										children: "✕"
									})
								]
							}),
							(0, react_jsx_runtime.jsx)("div", {
								className: "DSMx_list",
								children:
									items.length === 0
										? (0, react_jsx_runtime.jsx)("p", { className: "DSMx_empty", children: t("panel.empty") })
										: (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, {
												children: [
													openItems.map((item) =>
														(0, react_jsx_runtime.jsx)(MemoRow, { item: item, sessionId: sessionId, editing: editing, setEditing: setEditing }, item.id)
													),
													doneItems.length > 0
														? (0, react_jsx_runtime.jsxs)("button", {
																type: "button",
																className: "DSMx_doneHead",
																"data-dsh-memo-done-toggle": "",
																onClick: () => {
																	setShowDone((value) => !value);
																},
																children: [
																	(0, react_jsx_runtime.jsx)("span", {
																		className: showDone ? "DSMx_arrow DSMx_arrowOpen" : "DSMx_arrow",
																		children: "▶"
																	}),
																	t("panel.done") + " (" + doneItems.length + ")"
																]
															})
														: null,
													showDone
														? doneItems.map((item) =>
																(0, react_jsx_runtime.jsx)(MemoRow, { item: item, sessionId: sessionId, editing: editing, setEditing: setEditing }, item.id)
															)
														: null
												]
											})
							}),
							hint !== undefined ? (0, react_jsx_runtime.jsx)("div", { className: "DSMx_hint", children: hint }) : null,
							(0, react_jsx_runtime.jsxs)("div", {
								className: "DSMx_inputRow",
								children: [
									(0, react_jsx_runtime.jsx)("input", {
										className: "DSMx_input",
										type: "text",
										value: draft,
										placeholder: t("panel.inputPlaceholder"),
										"aria-label": t("panel.inputPlaceholder"),
										"data-dsh-memo-input": "",
										onChange: (event) => {
											setDraft(event.target.value);
										},
										onKeyDown: (event) => {
											if (event.key === "Enter") submit();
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
			/**
			 * The header control: a 32px checklist pill with an open-item badge,
			 * rendered into the official conversation.session.header.utilities
			 * slot next to the app buttons and the globe button.
			 * @returns the control and its popover panel.
			 */
			function MemoButton() {
				const sessionId = useSessionId();
				const map = useMemos();
				const items = sessionId === undefined ? [] : listFor(map, sessionId);
				const openCount = items.filter((item) => item.status !== "done").length;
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
								openCount > 0
									? (0, react_jsx_runtime.jsx)("span", { className: "DSMx_badge", "data-dsh-memo-badge": "", children: openCount > 99 ? "99+" : String(openCount) })
									: null
							]
						}),
						sessionId !== undefined
							? (0, react_jsx_runtime.jsx)(MemoPanel, { sessionId: sessionId, open: panelOpen, anchorRef: anchorRef, onClose: () => {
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
