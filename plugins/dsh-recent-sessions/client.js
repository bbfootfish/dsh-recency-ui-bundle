window.__ModuleLoader__.load({
  id: '@local/dsh-recent-sessions',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useCallback, useEffect } = React;

    const NS = 'recent-sessions';
    const PANEL_ID = 'recent-sessions';

    const zh = {
      'meta.title': '最近对话', panel: '最近', title: '最近对话',
      subtitle: '所有会话 · 按最近活跃排序', empty: '暂无会话',
      'time.now': '刚刚', 'time.minutes': '{n}分钟前', 'time.hours': '{n}小时前',
      'time.days': '{n}天前', running: '运行中', loading: '正在加载会话…',
    };
    const en = {
      'meta.title': 'Recent conversations', panel: 'Recent', title: 'Recent conversations',
      subtitle: 'All sessions, newest first', empty: 'No sessions yet',
      'time.now': 'now', 'time.minutes': '{n}m ago', 'time.hours': '{n}h ago',
      'time.days': '{n}d ago', running: 'running', loading: 'Loading sessions…',
    };

    function timeLabel(updatedAt, t) {
      const diff = Date.now() - (updatedAt || 0);
      if (!isFinite(diff) || diff < 45 * 1000) return t('time.now');
      const min = Math.floor(diff / 60000);
      if (min < 60) return t('time.minutes', { n: Math.max(1, min) });
      const hrs = Math.floor(min / 60);
      if (hrs < 24) return t('time.hours', { n: hrs });
      return t('time.days', { n: Math.floor(hrs / 24) });
    }

    function RecentIcon({ size }) {
      return h('svg', {
        width: size || 20, height: size || 20, viewBox: '0 0 24 24', fill: 'none',
        'aria-hidden': 'true', style: { display: 'block' },
      },
        h('path', { d: 'M4.2 8.4A8.5 8.5 0 1 1 3.6 12', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round' }),
        h('path', { d: 'M3 4.4v4h4', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
        h('path', { d: 'M12 7v5l3.4 2', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
      );
    }

    function RecentPanel(props) {
      // `useSessions` and `t` are reactive standard props supplied by the renderer.
      const { useSessions, openSession, workspacesSource } = props;
      const t = props.t;
      const [, force] = useState(0);
      const rerender = useCallback(() => force(n => n + 1), []);

      // Subscribe to the workspace snapshot (archived set + workspace names).
      useEffect(() => {
        if (!workspacesSource || !workspacesSource.subscribe) return;
        const d = workspacesSource.subscribe(rerender);
        return () => { if (typeof d === 'function') d(); else if (d && typeof d.dispose === 'function') d.dispose(); };
      }, [workspacesSource, rerender]);

      // Unconditional top-level hook call (Rules of Hooks).
      // The renderer always supplies useSessions to main panels; fall back to a
      // no-op selector only if a future composition omits it.
      const state = useSessions ? useSessions(s => s) : undefined;
      const byId = (state && state.byId) || {};
      const ids = (state && state.ids) || Object.keys(byId);
      const phase = state && state.phase;

      const ws = workspacesSource && workspacesSource.getSnapshot ? workspacesSource.getSnapshot() : undefined;
      const archived = new Set((ws && ws.archivedSessionIds) || []);
      const sessionWorkspace = {};
      if (ws && ws.items) for (const w of ws.items) {
        const label = w.title || w.name || '';
        if (w.sessionIds) for (const sid of w.sessionIds) sessionWorkspace[sid] = label;
      }

      // Only host-list members; filter blanks, subagent children, and archived.
      const rows = ids.map(id => byId[id]).filter(s =>
        s && !s.blank && s.origin !== 'subagent' && !archived.has(s.id)
      ).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

      let body;
      if (!state || phase === 'pending') {
        body = h('div', { style: S.empty }, t('loading'));
      } else if (rows.length === 0) {
        body = h('div', { style: S.empty }, t('empty'));
      } else {
        body = h('ul', { style: S.list },
          rows.map(s => {
            const owner = sessionWorkspace[s.id];
            return h('li', { key: s.id },
              h('button', {
                type: 'button', style: S.row,
                onClick: () => { try { openSession(s.id); } catch (e) { console.warn('recent-sessions: open failed', e); } },
                title: (s.displayTitle || s.title || s.id) + (owner ? ' — ' + owner : ''),
              },
                h('span', { style: S.rowMain },
                  h('span', { style: S.stack },
                    h('span', { style: S.title }, s.displayTitle || s.title || s.id),
                    owner ? h('span', { style: S.ws }, owner) : null
                  ),
                  h('span', { style: S.meta }, timeLabel(s.updatedAt, t))
                ),
                s.running ? h('span', { style: S.dot, title: t('running') }) : null
              )
            );
          })
        );
      }

      return h('div', { style: S.root },
        h('div', { style: S.header },
          h('div', { style: S.h1 }, t('title')),
          h('div', { style: S.h2 }, t('subtitle'))
        ),
        h('div', { style: S.body }, body)
      );
    }

    const S = {
      root: { display: 'flex', flexDirection: 'column', height: '100%', boxSizing: 'border-box', color: 'var(--dsw-alias-label-primary)', background: 'var(--dsw-alias-bg-base)' },
      header: { padding: '20px 24px 12px', borderBottom: '1px solid var(--dsw-alias-border-l1)' },
      h1: { fontSize: 18, fontWeight: 600, lineHeight: '24px' },
      h2: { fontSize: 12, marginTop: 4, color: 'var(--dsw-alias-label-secondary)' },
      body: { flex: 1, overflowY: 'auto', padding: '8px 12px' },
      list: { listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 2 },
      row: { width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', border: 'none', borderRadius: 8, cursor: 'pointer', textAlign: 'left', color: 'inherit', background: 'transparent', font: 'inherit' },
      rowMain: { flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 12 },
      stack: { flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 },
      title: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 14 },
      ws: { fontSize: 11, color: 'var(--dsw-alias-label-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
      meta: { flexShrink: 0, fontSize: 12, color: 'var(--dsw-alias-label-secondary)' },
      dot: { width: 7, height: 7, borderRadius: '50%', background: 'var(--dsw-alias-state-success-primary)', flexShrink: 0 },
      empty: { padding: '32px 12px', textAlign: 'center', fontSize: 13, color: 'var(--dsw-alias-label-secondary)' },
    };

    return {
      inject: ['slots', 'locale', 'layout', 'sessions', 'workspaces', 'uiWorkspace'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'recent-sessions: dictionaries');

        const openSession = (id) => {
          try { ctx.uiWorkspace.openSession(id); } catch (e) { console.warn('recent-sessions: open failed', e); }
        };

        ctx.slots.inject('main', function* () {
          yield ctx.slots.register({
            name: 'main',
            key: PANEL_ID,
            locale: NS,
            inject: () => ({
              openSession,
              workspacesSource: ctx.workspaces && ctx.workspaces.list ? ctx.workspaces.list : null,
            }),
          }, (props) => h(RecentPanel, { ...props, openSession, workspacesSource: ctx.workspaces && ctx.workspaces.list ? ctx.workspaces.list : null }));
        });

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 1,
          label: () => ctx.locale.bind(NS)('panel'),
          locale: NS,
        }, RecentIcon));
      },
    };
  },
});
