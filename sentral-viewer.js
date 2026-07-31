(function() {
    'use strict';

    var API_URL = "https://irfan.sentral.school/s-R6VDBr/portal/calendar/getUpcomingEvents/9999";

    function pullEvents(callback) {
        fetch(API_URL, {
            headers: { "accept": "application/json, text/plain, */*" },
            credentials: "include"
        })
        .then(function(res) {
            if (!res.ok) throw new Error('Request failed: ' + res.status);
            return res.json();
        })
        .then(function(data) {
            callback(data && data.events ? data.events : {});
        })
        .catch(function(err) {
            console.error('[Sentral Event Viewer] Fetch failed:', err);
            callback({});
        });
    }

    function injectStyles() {
        if (document.getElementById('sev-styles')) return;
        var css = `
        #sev-launcher {
            position: fixed; bottom: 22px; right: 22px; z-index: 99999;
            background: #2563eb; color: #fff; border: none;
            font-family: 'Segoe UI', system-ui, sans-serif; font-size: 13px; font-weight: 600;
            padding: 12px 18px; cursor: pointer; border-radius: 24px;
            box-shadow: 0 4px 14px rgba(37,99,235,0.4);
            display: flex; align-items: center; gap: 8px;
            transition: transform 0.15s, box-shadow 0.15s;
        }
        #sev-launcher:hover { transform: translateY(-2px); box-shadow: 0 6px 18px rgba(37,99,235,0.55); }
        #sev-overlay {
            position: fixed; inset: 0; background: rgba(15,23,42,0.55); z-index: 999999;
            display: none; align-items: center; justify-content: center;
            backdrop-filter: blur(2px);
        }
        #sev-panel {
            width: 620px; max-width: 92vw; max-height: 84vh;
            background: #ffffff; border-radius: 14px; overflow: hidden;
            display: flex; flex-direction: column;
            font-family: 'Segoe UI', system-ui, sans-serif; color: #1e293b;
            box-shadow: 0 20px 60px rgba(0,0,0,0.3);
        }
        #sev-header {
            display: flex; justify-content: space-between; align-items: center;
            padding: 18px 22px 14px 22px; border-bottom: 1px solid #e2e8f0;
        }
        #sev-header .title { font-size: 17px; font-weight: 700; color: #0f172a; }
        #sev-header .sub { color: #64748b; font-size: 12px; margin-top: 3px; line-height: 1.4; }
        #sev-close {
            background: #f1f5f9; border: none; color: #64748b;
            width: 30px; height: 30px; border-radius: 50%; cursor: pointer;
            font-size: 14px; display: flex; align-items: center; justify-content: center;
            flex-shrink: 0;
        }
        #sev-close:hover { background: #e2e8f0; color: #0f172a; }
        #sev-search-wrap { padding: 14px 22px; border-bottom: 1px solid #e2e8f0; }
        #sev-search {
            width: 100%; padding: 10px 14px; border-radius: 8px;
            border: 1.5px solid #e2e8f0; font-size: 13px; outline: none;
            font-family: inherit; color: #1e293b; box-sizing: border-box;
        }
        #sev-search:focus { border-color: #2563eb; }
        #sev-list { padding: 8px 22px 20px 22px; overflow-y: auto; flex: 1; }
        .sev-day-group { margin-top: 18px; }
        .sev-day-header {
            display: flex; align-items: baseline; gap: 8px; margin-bottom: 8px;
        }
        .sev-weekday {
            background: #eff6ff; color: #2563eb; font-weight: 700; font-size: 11px;
            padding: 3px 8px; border-radius: 6px; letter-spacing: 0.5px;
        }
        .sev-date-text { font-size: 13px; color: #0f172a; font-weight: 600; }
        .sev-event-row {
            display: flex; align-items: center; gap: 10px;
            padding: 8px 10px; border-radius: 8px; font-size: 13px; color: #334155;
            margin-bottom: 4px; transition: background 0.1s;
        }
        .sev-event-row:hover { background: #f8fafc; }
        .sev-event-dot { width: 6px; height: 6px; border-radius: 50%; background: #2563eb; flex-shrink: 0; }
        #sev-status { padding: 50px 0; text-align: center; color: #94a3b8; font-size: 13px; }
        #sev-count-footer {
            padding: 10px 22px; border-top: 1px solid #e2e8f0;
            color: #94a3b8; font-size: 11px; text-align: center;
        }
        `;
        var style = document.createElement('style');
        style.id = 'sev-styles';
        style.textContent = css;
        document.head.appendChild(style);
    }

    function buildLauncher() {
        if (document.getElementById('sev-launcher')) return;
        var btn = document.createElement('div');
        btn.id = 'sev-launcher';
        btn.innerHTML = '📅 All Events';
        btn.addEventListener('click', openPanel);
        document.body.appendChild(btn);
    }

    function buildOverlay() {
        if (document.getElementById('sev-overlay')) return;
        var overlay = document.createElement('div');
        overlay.id = 'sev-overlay';
        overlay.innerHTML = `
            <div id="sev-panel">
                <div id="sev-header">
                    <div>
                        <div class="title">Upcoming Events</div>
                        <div class="sub">This script pulls all currently available events from the server and may not cover the full year. Made by Kal</div>
                    </div>
                    <button id="sev-close">✕</button>
                </div>
                <div id="sev-search-wrap">
                    <input id="sev-search" placeholder="Search events or dates..." />
                </div>
                <div id="sev-list"><div id="sev-status">Loading events...</div></div>
                <div id="sev-count-footer"></div>
            </div>
        `;
        document.body.appendChild(overlay);
        overlay.addEventListener('click', function(e) {
            if (e.target.id === 'sev-overlay') closePanel();
        });
        document.getElementById('sev-close').addEventListener('click', closePanel);
        document.getElementById('sev-search').addEventListener('input', function(e) {
            renderList(window.__sevEventsCache, e.target.value.toLowerCase());
        });
    }

    function closePanel() {
        document.getElementById('sev-overlay').style.display = 'none';
    }

    function openPanel() {
        buildOverlay();
        var overlay = document.getElementById('sev-overlay');
        overlay.style.display = 'flex';
        document.getElementById('sev-list').innerHTML = '<div id="sev-status">Loading events...</div>';
        pullEvents(function(events) {
            window.__sevEventsCache = events || {};
            renderList(window.__sevEventsCache, '');
        });
    }

    function formatDayKey(dayKey) {
        var d = new Date(dayKey + 'T00:00:00');
        if (isNaN(d.getTime())) {
            return { weekday: '', dateText: dayKey };
        }
        var weekday = d.toLocaleDateString('en-AU', { weekday: 'short' });
        var dateText = d.toLocaleDateString('en-AU', { day: '2-digit', month: 'long', year: 'numeric' });
        return { weekday: weekday, dateText: dateText };
    }

    function renderList(events, filter) {
        var list = document.getElementById('sev-list');
        var footer = document.getElementById('sev-count-footer');
        if (!events || Object.keys(events).length === 0) {
            list.innerHTML = '<div id="sev-status">No events found</div>';
            footer.textContent = '';
            return;
        }
        var html = '';
        var totalEvents = 0;
        var totalDays = 0;

        var sortedKeys = Object.keys(events).sort();

        sortedKeys.forEach(function(dayKey) {
            var dayEvents = events[dayKey];
            if (!Array.isArray(dayEvents)) return;

            var filteredEvents = dayEvents.filter(function(ev) {
                if (!filter) return true;
                var titleText = (ev.title || '').toLowerCase();
                return titleText.includes(filter) || dayKey.toLowerCase().includes(filter);
            });

            if (filteredEvents.length === 0) return;

            var formatted = formatDayKey(dayKey);
            totalDays++;
            html += '<div class="sev-day-group">';
            html += '<div class="sev-day-header">';
            if (formatted.weekday) html += '<span class="sev-weekday">' + formatted.weekday.toUpperCase() + '</span>';
            html += '<span class="sev-date-text">' + formatted.dateText + '</span>';
            html += '</div>';
            filteredEvents.forEach(function(ev) {
                var titleText = ev.title || '(untitled event)';
                totalEvents++;
                html += '<div class="sev-event-row"><span class="sev-event-dot"></span>' + escapeHtml(titleText) + '</div>';
            });
            html += '</div>';
        });

        list.innerHTML = html || '<div id="sev-status">No matches</div>';
        footer.textContent = totalEvents + ' event(s) across ' + totalDays + ' day(s)';
    }

    function escapeHtml(str) {
        var d = document.createElement('div');
        d.textContent = str;
        return d.innerHTML;
    }

    function init() {
        injectStyles();
        buildLauncher();
    }

    setTimeout(init, 800);
})();
