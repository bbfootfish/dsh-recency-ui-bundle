window.__ModuleLoader__.load({
  id: '@local/dsh-reorder-workspaces',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useCallback, useEffect, useRef } = React;

    const NS = 'reorderWorkspaces';
    const NOTICE_MS = 5000;

    const zh = {
      'meta.title': '一键重排工作区',
      'meta.description': '在侧边栏底部加一个按钮，按最近活跃时间重排工作区分组；启动时自动执行一次。',
      button: '重排工作区',
      running: '正在重排…',
      done: '已重排 {n} 个工作区',
      partial: '已移动 {done}/{total}，中途失败：{msg}',
      noop: '顺序已是最新',
      failed: '重排失败：{msg}',
      empty: '没有可重排的工作区',
    };
    const en = {
      'meta.title': 'Reorder workspaces',
      'meta.description': 'Adds a sidebar button that reorders workspace groups by recent activity, and runs once automatically on startup.',
      button: 'Reorder',
      running: 'Reordering…',
      done: 'Reordered {n} workspaces',
      partial: 'Moved {done}/{total} before failing: {msg}',
      noop: 'Already up to date',
      failed: 'Reorder failed: {msg}',
      empty: 'No workspaces to reorder',
    };

    /** Activity of one workspace: the newest updatedAt among its sessions. */
    function workspaceActivity(ws, sessionById) {
      let best = 0;
      for (const sid of ws.sessionIds || []) {
        const s = sessionById[sid];
        if (s && typeof s.updatedAt === 'number' && s.updatedAt > best) best = s.updatedAt;
      }
      return best;
    }

    /** Short, user-facing message for a reorder failure. */
    function reasonOf(err) {
      const code = err && (err.code || (err.rpcError && err.rpcError.code));
      if (code) return String(code);
      const msg = err && err.message ? String(err.message) : String(err);
      return msg.length > 80 ? msg.slice(0, 77) + '…' : msg;
    }

    function ReorderIcon({ size }) {
      return h('svg', {
        width: size || 16, height: size || 16, viewBox: '0 0 24 24', fill: 'none',
        'aria-hidden': 'true', style: { display: 'block', flexShrink: 0 },
      },
        h('path', { d: 'M7 4v16', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round' }),
        h('path', { d: 'M3.6 7.4 7 4l3.4 3.4', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
        h('path', { d: 'M17 20V4', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round' }),
        h('path', { d: 'M13.6 16.6 17 20l3.4-3.4', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
      );
    }

    // Mirrors the neighbouring 远程控制 footer row (42px, 12px radius, 16px
    // glyph, 8px gap) with text two steps smaller so it reads as a secondary
    // utility rather than a peer destination.
    // Half-row metrics shared by the button and its neighbour. Applied inline so
    // no stylesheet ordering issue can leave the entry at the default size.
    const S = {
      wrap: { display: 'flex', flexDirection: 'column', width: '100%', minWidth: 0, position: 'relative' },
      row: {
        width: '100%', minWidth: 0, height: 34, minHeight: 34, maxHeight: 34,
        display: 'flex', alignItems: 'center', justifyContent: 'flex-start',
        gap: 6, padding: '0 8px 0 7px',
        border: 'none', borderRadius: 10, background: 'transparent',
        color: 'var(--dsw-alias-label-secondary)',
        fontSize: 11, lineHeight: '14px', cursor: 'pointer', textAlign: 'left',
      },
      rowBusy: { opacity: 0.6, cursor: 'progress' },
      rowRail: {
        width: 36, height: 36, minHeight: 36, maxHeight: 36, padding: 0, margin: '0 auto',
        justifyContent: 'center', borderRadius: '50%',
      },
      label: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 },
      status: {
        fontSize: 11, lineHeight: '15px', padding: '2px 6px 0',
        color: 'var(--dsw-alias-label-secondary)',
        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
      },
      statusError: { color: 'var(--dsw-alias-state-error-primary)' },
      srOnly: {
        position: 'absolute', width: 1, height: 1, padding: 0, margin: -1,
        overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap', border: 0,
      },
    };

    function ReorderButton(props) {
      const { wide, t, runReorder } = props;
      const [busy, setBusy] = useState(false);
      const [notice, setNotice] = useState(null);
      const timer = useRef(null);

      const clearTimer = useCallback(() => {
        if (timer.current !== null) {
          clearTimeout(timer.current);
          timer.current = null;
        }
      }, []);

      // Drop a pending auto-clear when the entry unmounts.
      useEffect(() => clearTimer, [clearTimer]);

      const show = useCallback((ok, text) => {
        clearTimer();
        setNotice({ ok, text });
        timer.current = setTimeout(() => {
          timer.current = null;
          setNotice(null);
        }, NOTICE_MS);
      }, [clearTimer]);

      const onClick = useCallback(async () => {
        if (busy) return;
        setBusy(true);
        clearTimer();
        setNotice(null);
        try {
          const result = await runReorder();
          if (result.empty) show(true, t('empty'));
          else if (result.moved === 0) show(true, t('noop'));
          else show(true, t('done', { n: result.moved }));
        } catch (err) {
          if (err && err.partial) {
            show(false, t('partial', { done: err.partial.done, total: err.partial.total, msg: reasonOf(err) }));
          } else {
            show(false, t('failed', { msg: reasonOf(err) }));
          }
        } finally {
          setBusy(false);
        }
      }, [busy, runReorder, t, show, clearTimer]);

      const button = h('button', {
        type: 'button',
        onClick,
        disabled: busy,
        title: notice ? notice.text : t('button'),
        'aria-label': t('button'),
        'aria-busy': busy ? 'true' : undefined,
        style: wide
          ? { ...S.row, ...(busy ? S.rowBusy : {}) }
          : { ...S.row, ...S.rowRail, ...(busy ? S.rowBusy : {}) },
      },
        h(ReorderIcon, { size: 16 }),
        wide ? h('span', { style: S.label }, busy ? t('running') : t('button')) : null
      );

      // Rail: no room for a second line — keep status in the tooltip + live region.
      if (!wide) {
        return h('div', { style: S.wrap, 'data-rw-entry': '' },
          button,
          h('span', { role: 'status', 'aria-live': 'polite', style: S.srOnly }, notice ? notice.text : '')
        );
      }

      return h('div', { style: S.wrap, 'data-rw-entry': '' },
        button,
        h('div', {
          role: 'status',
          'aria-live': 'polite',
          style: notice && !notice.ok ? { ...S.status, ...S.statusError } : S.status,
          title: notice ? notice.text : undefined,
          'data-rw-status': '',
        }, notice ? notice.text : '')
      );
    }

    return {
      inject: ['slots', 'locale', 'sessions', 'workspaces'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'reorder-workspaces: dictionaries');

        /**
         * Reorder workspace groups so the most recently active comes first.
         * Uses only the public insertBefore Remote; reports real moves.
         */
        const runReorder = async () => {
          const wsSnap = ctx.workspaces.list.getSnapshot();
          const listSnap = ctx.sessions.list.getSnapshot();
          const items = (wsSnap && wsSnap.items) || [];
          if (items.length < 2) return { moved: 0, empty: true };

          const sessionById = (listSnap && listSnap.byId) || {};
          const current = items.map(w => w.workspaceId);
          const target = items
            .map((w, i) => ({ id: w.workspaceId, act: workspaceActivity(w, sessionById), idx: i }))
            .sort((a, b) => (b.act - a.act) || (a.idx - b.idx))
            .map(x => x.id);

          if (target.every((id, i) => id === current[i])) return { moved: 0, empty: false };

          let moved = 0;
          for (let i = target.length - 1; i >= 0; i--) {
            const id = target[i];
            if (current[i] === id) continue;
            const anchor = i + 1 < target.length ? target[i + 1] : undefined;
            try {
              await ctx.workspaces.insertBefore(id, anchor);
              moved++;
            } catch (err) {
              const failure = new Error(reasonOf(err));
              failure.partial = { done: moved, total: target.length };
              throw failure;
            }
          }
          return { moved, empty: false };
        };

        // Startup reorder: always runs once per page load, with no UI. Waits for
        // the workspace list to arrive, then applies the activity order silently.
        // Failures stay in the console so they never disturb the user.
        let startupDone = false;
        const attemptStartup = () => {
          if (startupDone) return;
          const snap = ctx.workspaces.list.getSnapshot();
          if (!snap || snap.phase !== 'ready' || !snap.items || snap.items.length < 2) return;
          startupDone = true;
          runReorder().catch(err => {
            console.warn('[reorder-workspaces] startup reorder failed:', reasonOf(err));
          });
        };
        ctx.effect(
          () => ctx.workspaces.list.subscribe(attemptStartup),
          'reorder-workspaces: startup watch',
        );
        attemptStartup();

        // Compact the neighbouring 远程控制 row to 80% so the footer reads as
        // one tier. Its own classes are build-hashed, but `aria-haspopup="dialog"`
        // is unique to that button in the whole client, and the CSS is scoped to
        // the footer so it cannot reach anything else.
        // Lay out the footer by touching the DOM directly. CSS injection was
        // unreliable here (the shell bundles its own high-specificity rules),
        // so inline styles + a MutationObserver are used instead.
        ctx.effect(() => {
          const findFooter = () => {
            // Our own entry is the reliable anchor; walk up to the shared row.
            const mine = document.querySelector('[data-rw-entry]');
            if (!mine) return null;
            let el = mine.parentElement;
            for (let i = 0; i < 4 && el; i++, el = el.parentElement) {
              if (el.children.length >= 2 &&
                  Array.from(el.children).some(c => c.querySelector('[aria-haspopup="dialog"]'))) {
                return el;
              }
            }
            return mine.parentElement;
          };

          let lastSignature = '';
          const compact = (footer) => {
            if (!footer) return;
            const rail = footer.closest('[class*="collapsed"]') !== null;
            // Skip when nothing relevant changed, but still allow re-application
            // after an expand/collapse (rail flag) or a new child set.
            const signature = rail + ':' + footer.children.length;
            if (signature === lastSignature) return;
            lastSignature = signature;
            footer.style.setProperty('display', 'flex', 'important');
            footer.style.setProperty('flex-direction', rail ? 'column' : 'row', 'important');
            footer.style.setProperty('flex-wrap', 'nowrap', 'important');
            footer.style.setProperty('align-items', 'center', 'important');
            footer.style.setProperty('gap', '4px', 'important');
            footer.style.setProperty('width', '100%', 'important');
            for (const child of Array.from(footer.children)) {
              child.style.setProperty('flex', rail ? '0 0 auto' : '1 1 0', 'important');
              child.style.setProperty('min-width', '0', 'important');
              if (rail) {
                child.style.setProperty('width', 'auto', 'important');
                child.style.setProperty('max-width', 'none', 'important');
              } else {
                child.style.setProperty('width', 'auto', 'important');
                child.style.setProperty('max-width', 'calc(50% - 2px)', 'important');
              }
              for (const btn of Array.from(child.querySelectorAll('button')).concat(
                child.matches('button') ? [child] : []
              )) {
                btn.style.setProperty('height', rail ? '36px' : '34px', 'important');
                btn.style.setProperty('min-height', rail ? '36px' : '34px', 'important');
                btn.style.setProperty('max-height', rail ? '36px' : '34px', 'important');
                btn.style.setProperty('font-size', '11px', 'important');
                btn.style.setProperty('line-height', '14px', 'important');
                btn.style.setProperty('gap', '6px', 'important');
                btn.style.setProperty('padding', rail ? '0' : '0 8px 0 7px', 'important');
                btn.style.setProperty('border-radius', rail ? '50%' : '10px', 'important');
                btn.style.setProperty('justify-content', rail ? 'center' : 'flex-start', 'important');
              }
            }
          };

          compact(findFooter());

          const observer = new MutationObserver(() => {
            const footer = findFooter();
            if (footer) compact(footer);
          });
          observer.observe(document.body, { childList: true, subtree: true });
          return () => observer.disconnect();
        }, 'reorder-workspaces: footer layout');

        ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
          name: 'sidebar.footer.action',
          id: 'reorder-workspaces',
          order: 25,
          label: () => ctx.locale.bind(NS)('button'),
          locale: NS,
          inject: () => ({ runReorder }),
        }, ReorderButton));
      },
    };
  },
});
