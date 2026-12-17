'use strict';
'require view';
'require rpc';

// SPDX-License-Identifier: Apache-2.0
var localScan = rpc.declare({ object: 'luci.nightfall-doctor', method: 'scan' });
var networkScan = rpc.declare({ object: 'luci.nightfall-doctor', method: 'scan_network' });

var labels = {
    dnsmasq: 'dnsmasq service (DNS/DHCP)', odhcpd: 'odhcpd service (DHCPv6/RA)', wireless: 'Wi-Fi radio state',
    storage: 'Writable flash', memory: 'Available memory',
    route4: 'IPv4 default route', route6: 'IPv6 default route',
    packages: 'Package manager', ubus: 'ubus utility',
    ping: 'Public IPv4 ping', dns: 'DNS lookup',
    wan: 'WAN interface', lan: 'LAN interface', firewall: 'Firewall4 table'
};
var statuses = {
    ok: 'OK', warning: 'Warning', critical: 'Critical',
    unknown: 'Unknown', skipped: 'Not checked'
};
var messages = {
    service_tools_unavailable: 'ubus or jsonfilter is unavailable; service state was not checked.',
    service_unavailable: 'No readable registered service instances. This service may be absent, disabled or replaced by another implementation.',
    service_running: 'All reported service instances are running according to procd. DNS and DHCP functionality is not established by this check.',
    service_stopped: 'All reported service instances are stopped. Inspect the service and logs if it is expected to run.',
    service_partial: 'Some reported service instances are stopped. Check whether this is intentional.',
    wireless_tools_unavailable: 'ubus or jsonfilter is unavailable; radio state was not checked.',
    wireless_unavailable: 'No readable radio states. The device may have no Wi-Fi or use another implementation.',
    wireless_all_up: 'All reported radios are up according to netifd. Access point and client connectivity are not tested.',
    wireless_all_down: 'All reported radios are down. Wi-Fi may be intentionally disabled; inspect wireless settings if needed.',
    wireless_mixed: 'Some reported radios are up and others are down. Check whether this matches your configuration.',
    interface_tools_unavailable: 'ubus or jsonfilter is unavailable; interface state was not checked.',
    interface_unavailable: 'The standard logical interface is missing or its state cannot be read. Check the interface name in Network → Interfaces.',
    interface_up: 'The logical interface is up according to netifd. This does not prove connectivity.',
    interface_down: 'The logical interface is down. Check its configuration and physical link if this interface is expected to be active.',
    firewall_tools_unavailable: 'nft or timeout is unavailable; firewall table was not checked.',
    firewall_unavailable: 'The nftables table list could not be read. Inspect firewall service and permissions.',
    fw4_present: 'The standard inet fw4 table exists. Rules and security policy have not been audited.',
    fw4_absent: 'The standard inet fw4 table is absent. Check whether Firewall4 or a custom firewall is intended.',
    overlay_kib: 'Free space on /overlay. Below 5 MiB: warning; below 2 MiB: critical.',
    overlay_unavailable: 'Separate /overlay mount not detected or unreadable; inspect the writable filesystem manually.',
    memory_kib: 'MemAvailable. Below 16 MiB: warning; below 8 MiB: critical. Thresholds are indicative.',
    memory_unavailable: 'MemAvailable is not readable.',
    default_present: 'A default route exists in the main routing table. This does not prove connectivity.',
    default_absent: 'No default route in the main table. This can be intentional with IPv6 disabled or policy routing.',
    route_unavailable: 'Routing table could not be read.',
    apk_present: 'apk executable detected; package database not checked.',
    opkg_present: 'opkg executable detected; package database not checked.',
    package_manager_unknown: 'Neither apk nor opkg was detected.',
    ubus_present: 'ubus executable detected; daemon health not checked.',
    ubus_unavailable: 'ubus executable not detected.',
    active_disabled: 'Run network checks to test this item.',
    ping_reply: 'ICMP reply received by the router from 1.1.1.1.',
    ping_no_reply: 'No successful ICMP reply. ICMP may be blocked; this alone does not establish an outage.',
    dns_reply: 'The default resolver returned a successful lookup for example.com.',
    dns_no_reply: 'Lookup failed or timed out; inspect DNS configuration.',
    probe_unavailable: 'Required probe tools or timeout utility not detected.'
};
var own = function(o, k) { return Object.prototype.hasOwnProperty.call(o, k); };

// Each check accepts only its own known codes and matching status/value shape.
// Numeric measurements are bounded by the shell scanner's decimal contract.
var interfaceRules = { interface_up: ['ok'], interface_down: ['warning'], interface_unavailable: ['unknown'], interface_tools_unavailable: ['unknown'] };
var serviceRules = { service_running: ['ok'], service_stopped: ['warning'], service_partial: ['warning'], service_unavailable: ['unknown'], service_tools_unavailable: ['unknown'] };
var rules = {
    dnsmasq: serviceRules, odhcpd: serviceRules,
    wireless: { wireless_all_up: ['ok'], wireless_all_down: ['unknown'], wireless_mixed: ['unknown'], wireless_unavailable: ['unknown'], wireless_tools_unavailable: ['unknown'] },
    wan: interfaceRules, lan: interfaceRules,
    firewall: { fw4_present: ['ok'], fw4_absent: ['warning'], firewall_unavailable: ['unknown'], firewall_tools_unavailable: ['unknown'] },
    storage: { overlay_kib: ['ok', 'warning', 'critical'], overlay_unavailable: ['unknown'] },
    memory: { memory_kib: ['ok', 'warning', 'critical'], memory_unavailable: ['unknown'] },
    route4: { default_present: ['ok'], default_absent: ['warning'], route_unavailable: ['unknown'] },
    route6: { default_present: ['ok'], default_absent: ['warning'], route_unavailable: ['unknown'] },
    packages: { apk_present: ['ok'], opkg_present: ['ok'], package_manager_unknown: ['unknown'] },
    ubus: { ubus_present: ['ok'], ubus_unavailable: ['unknown'] },
    ping: { ping_reply: ['ok'], ping_no_reply: ['warning'], probe_unavailable: ['unknown'], active_disabled: ['skipped'] },
    dns: { dns_reply: ['ok'], dns_no_reply: ['warning'], probe_unavailable: ['unknown'], active_disabled: ['skipped'] }
};
function validateReport(data) {
    if (!data || data.schema !== 1 || data.version !== '0.1.0-dev' || typeof data.active !== 'boolean' ||
        !Array.isArray(data.checks) || data.checks.length !== Object.keys(rules).length)
        throw new Error('Invalid diagnostic response');
    var seen = new Set();
    var checks = data.checks.map(function(c) {
        if (!c || !own(rules, c.id) || seen.has(c.id) || !own(rules[c.id], c.code) ||
            rules[c.id][c.code].indexOf(c.status) < 0)
            throw new Error('Invalid diagnostic check');
        seen.add(c.id);
        var measured = c.code === 'overlay_kib' || c.code === 'memory_kib';
        // Some ubus JSON bridges omit unspecified fields; normalize only an absent
        // value of a non-measurement. Never pass arbitrary RPC fields to export.
        if (measured ? (!Number.isSafeInteger(c.value) || c.value < 0 || c.value > 9999999999) :
            (c.value != null))
            throw new Error('Invalid diagnostic measurement');
        if ((c.id === 'ping' || c.id === 'dns') && ((c.status === 'skipped') === data.active))
            throw new Error('Inconsistent diagnostic mode');
        return { id: c.id, status: c.status, code: c.code, value: measured ? c.value : null };
    });
    return { schema: 1, version: '0.1.0-dev', active: data.active, checks: checks };
}

// Built-in locale for the manual installer; verified against the PO in CI.
var russian = {
  "A default route exists in the main routing table. This does not prove connectivity.": "В основной таблице есть маршрут по умолчанию. Это не подтверждает доступность интернета.",
  "All checks": "Все проверки",
  "All reported radios are down. Wi-Fi may be intentionally disabled; inspect wireless settings if needed.": "Все обнаруженные радиомодули неактивны. Wi-Fi может быть намеренно отключён; при необходимости проверьте настройки беспроводной сети.",
  "All reported radios are up according to netifd. Access point and client connectivity are not tested.": "По данным netifd все обнаруженные радиомодули активны. Работа точек доступа и подключение клиентов не проверены.",
  "All reported service instances are running according to procd. DNS and DHCP functionality is not established by this check.": "По данным procd все обнаруженные экземпляры службы работают. Это не подтверждает работоспособность DNS и DHCP.",
  "All reported service instances are stopped. Inspect the service and logs if it is expected to run.": "Все обнаруженные экземпляры службы остановлены. Если служба должна работать, проверьте её состояние и журнал.",
  "Attention required": "Требуется внимание",
  "Available memory": "Доступная оперативная память",
  "Check": "Проверка",
  "Completed checks": "Выполненные проверки",
  "Coverage is limited to the checks in this report; it is not a security or connectivity guarantee.": "Оценка относится только к проверкам в этом отчёте и не гарантирует безопасность или доступность интернета.",
  "Critical": "Критично",
  "Critical issues detected": "Обнаружены критические проблемы",
  "DNS and DHCP": "DNS и DHCP",
  "DNS lookup": "Проверка DNS",
  "Details": "Подробности",
  "Diagnostic result": "Результат диагностики",
  "Diagnostic summary": "Сводка диагностики",
  "Diagnostics failed. Check rpcd and permissions.": "Диагностика не удалась. Проверьте rpcd и права доступа.",
  "Diagnostics incomplete": "Диагностика неполная",
  "Download JSON": "Скачать JSON",
  "Firewall": "Межсетевой экран",
  "Firewall4 table": "Таблица Firewall4",
  "Free space on /overlay. Below 5 MiB: warning; below 2 MiB: critical.": "Свободное место в /overlay. Менее 5 МиБ — предупреждение, менее 2 МиБ — критично.",
  "Health overview": "Состояние роутера",
  "ICMP reply received by the router from 1.1.1.1.": "Роутер получил ответ ICMP от 1.1.1.1.",
  "IPv4 default route": "Маршрут IPv4 по умолчанию",
  "IPv6 default route": "Маршрут IPv6 по умолчанию",
  "Issues and warnings": "Проблемы и предупреждения",
  "LAN interface": "Интерфейс LAN",
  "Language": "Язык",
  "Last scan": "Последняя проверка",
  "Local checks": "Локальная диагностика",
  "Local mode": "Локальный режим",
  "Lookup failed or timed out; inspect DNS configuration.": "DNS-запрос не удался или истекло время ожидания. Проверьте настройки DNS.",
  "MemAvailable is not readable.": "Не удалось прочитать MemAvailable.",
  "MemAvailable. Below 16 MiB: warning; below 8 MiB: critical. Thresholds are indicative.": "MemAvailable. Менее 16 МиБ — предупреждение, менее 8 МиБ — критично. Пороги ориентировочные.",
  "MiB": "МиБ",
  "Neither apk nor opkg was detected.": "Не обнаружены ни apk, ни opkg.",
  "Network and routing": "Сеть и маршрутизация",
  "Network checks": "Сетевая диагностика",
  "Network mode": "Сетевой режим",
  "No default route in the main table. This can be intentional with IPv6 disabled or policy routing.": "В основной таблице нет маршрута по умолчанию. Это может быть нормой при отключённом IPv6 или маршрутизации по правилам.",
  "No issues detected in completed checks": "В выполненных проверках проблем не обнаружено",
  "No matching checks": "Нет проверок, соответствующих фильтру.",
  "No readable radio states. The device may have no Wi-Fi or use another implementation.": "Нет доступных состояний радиомодулей. Устройство может не иметь Wi-Fi или использовать другую реализацию.",
  "No readable registered service instances. This service may be absent, disabled or replaced by another implementation.": "Нет доступных зарегистрированных экземпляров службы. Она может отсутствовать, быть отключена или заменена другой реализацией.",
  "No successful ICMP reply. ICMP may be blocked; this alone does not establish an outage.": "Ответ ICMP не получен. ICMP может блокироваться; это не доказывает отсутствие интернета.",
  "Not checked": "Не проверено",
  "Not run yet": "Диагностика ещё не запускалась",
  "OK": "Норма",
  "Package manager": "Менеджер пакетов",
  "Public IPv4 ping": "Проверка IPv4 (ping)",
  "Read only": "Без изменения настроек",
  "Read-only diagnostics. Local checks do not contact external hosts. Network checks send a ping to 1.1.1.1 and resolve example.com from the router.": "Диагностика без изменения настроек. Локальные проверки не обращаются к внешним узлам. Сетевая проверка отправляет ping на 1.1.1.1 и разрешает example.com с роутера.",
  "Required probe tools or timeout utility not detected.": "Не обнаружены необходимые утилиты проверки или timeout.",
  "Router diagnostics": "Диагностический центр роутера",
  "Routing table could not be read.": "Не удалось прочитать таблицу маршрутизации.",
  "Run network checks to test this item.": "Запустите сетевую диагностику для этой проверки.",
  "Running diagnostics…": "Выполняется диагностика…",
  "Select a diagnostic mode.": "Выберите режим диагностики.",
  "Select filter": "Фильтр результатов",
  "Separate /overlay mount not detected or unreadable; inspect the writable filesystem manually.": "Отдельное монтирование /overlay не найдено или недоступно. Проверьте записываемую файловую систему вручную.",
  "Some reported radios are up and others are down. Check whether this matches your configuration.": "Часть обнаруженных радиомодулей активна, часть неактивна. Уточните, соответствует ли это настройкам.",
  "Some reported service instances are stopped. Check whether this is intentional.": "Часть обнаруженных экземпляров службы остановлена. Уточните, предусмотрено ли это настройками.",
  "Start local or network diagnostics to see results.": "Запустите локальную или сетевую диагностику, чтобы увидеть результаты.",
  "Status": "Статус",
  "System and storage": "Система и накопители",
  "The default resolver returned a successful lookup for example.com.": "Системный DNS-резолвер успешно разрешил example.com.",
  "The logical interface is down. Check its configuration and physical link if this interface is expected to be active.": "Логический интерфейс неактивен. Проверьте его настройки и физическое подключение, если он должен работать.",
  "The logical interface is up according to netifd. This does not prove connectivity.": "По данным netifd логический интерфейс активен. Это не доказывает доступность сети.",
  "The nftables table list could not be read. Inspect firewall service and permissions.": "Не удалось прочитать список таблиц nftables. Проверьте службу межсетевого экрана и права доступа.",
  "The standard inet fw4 table exists. Rules and security policy have not been audited.": "Стандартная таблица inet fw4 существует. Правила и политика безопасности не проверялись.",
  "The standard inet fw4 table is absent. Check whether Firewall4 or a custom firewall is intended.": "Стандартная таблица inet fw4 отсутствует. Уточните, используется ли Firewall4 или собственный межсетевой экран.",
  "The standard logical interface is missing or its state cannot be read. Check the interface name in Network → Interfaces.": "Стандартный логический интерфейс отсутствует или его состояние недоступно. Проверьте имя в разделе «Сеть → Интерфейсы».",
  "Total checks": "Всего проверок",
  "Unknown": "Неизвестно",
  "Unverified": "Неопределённые и пропущенные",
  "WAN interface": "Интерфейс WAN",
  "Warning": "Предупреждение",
  "Wi-Fi radio state": "Состояние радиомодулей Wi-Fi",
  "Wireless": "Беспроводная сеть",
  "Writable flash": "Свободное место во флеш-памяти",
  "apk executable detected; package database not checked.": "Обнаружен apk. База пакетов не проверялась.",
  "dnsmasq service (DNS/DHCP)": "Служба dnsmasq (DNS/DHCP)",
  "nft or timeout is unavailable; firewall table was not checked.": "Утилита nft или timeout недоступна; таблица межсетевого экрана не проверена.",
  "odhcpd service (DHCPv6/RA)": "Служба odhcpd (DHCPv6/RA)",
  "opkg executable detected; package database not checked.": "Обнаружен opkg. База пакетов не проверялась.",
  "ubus executable detected; daemon health not checked.": "Обнаружена утилита ubus. Состояние службы не проверялось.",
  "ubus executable not detected.": "Утилита ubus не обнаружена.",
  "ubus or jsonfilter is unavailable; interface state was not checked.": "Утилита ubus или jsonfilter недоступна; состояние интерфейса не проверено.",
  "ubus or jsonfilter is unavailable; radio state was not checked.": "Утилита ubus или jsonfilter недоступна; состояние радиомодулей не проверено.",
  "ubus or jsonfilter is unavailable; service state was not checked.": "Утилита ubus или jsonfilter недоступна; состояние службы не проверено.",
  "ubus utility": "Утилита ubus"
};

var groups = [
    { title: 'System and storage', ids: ['storage', 'memory', 'packages', 'ubus'] },
    { title: 'Network and routing', ids: ['wan', 'lan', 'route4', 'route6', 'ping'] },
    { title: 'DNS and DHCP', ids: ['dns', 'dnsmasq', 'odhcpd'] },
    { title: 'Wireless', ids: ['wireless'] },
    { title: 'Firewall', ids: ['firewall'] }
];
var statusOrder = ['ok', 'warning', 'critical', 'unknown', 'skipped'];
var icons = { ok: '✓', warning: '!', critical: '✕', unknown: '?', skipped: '–' };
function summarize(report) {
    var counts = { ok: 0, warning: 0, critical: 0, unknown: 0, skipped: 0 };
    if (!report) return { counts: counts, completed: 0, state: 'unknown', title: 'Not run yet' };
    report.checks.forEach(function(c) { counts[c.status]++; });
    var completed = counts.ok + counts.warning + counts.critical;
    if (counts.critical) return { counts: counts, completed: completed, state: 'critical', title: 'Critical issues detected' };
    if (counts.warning) return { counts: counts, completed: completed, state: 'warning', title: 'Attention required' };
    if (counts.unknown || counts.skipped) return { counts: counts, completed: completed, state: 'unknown', title: 'Diagnostics incomplete' };
    return { counts: counts, completed: completed, state: 'ok', title: 'No issues detected in completed checks' };
}
function matches(c, filter) {
    if (filter === 'issues') return c.status === 'warning' || c.status === 'critical';
    if (filter === 'unverified') return c.status === 'unknown' || c.status === 'skipped';
    return true;
}
function initialLanguage() {
    try { return window.localStorage.getItem('nightfall-doctor-language') === 'en' ? 'en' : 'ru'; }
    catch (e) { return 'ru'; }
}

return view.extend({
    handleSaveApply: null, handleSave: null, handleReset: null,
    render: function() {
        var language = initialLanguage(), report = null, filter = 'all', phase = 'idle', stamp = null;
        function tr(s) { return language === 'ru' && own(russian, s) ? russian[s] : s; }
        var result = E('div', { 'class': 'nfd-results', 'aria-live': 'polite' }, []);
        var heading = E('p', { 'class': 'nfd-subtitle' }, '');
        var readonly = E('span', { 'class': 'nfd-readonly' }, '');
        var intro = E('p', { 'class': 'nfd-muted' }, '');
        var local = E('button', { 'class': 'btn cbi-button cbi-button-action', 'type': 'button', 'data-action': 'local' }, '');
        var network = E('button', { 'class': 'btn cbi-button', 'type': 'button', 'data-action': 'network' }, '');
        var download = E('button', { 'class': 'btn cbi-button', 'type': 'button', 'disabled': true, 'data-action': 'download' }, '');
        var languageLabel = E('span', {}, '');
        var languageSelect = E('select', { 'data-action': 'language' }, [
            E('option', { value: 'ru' }, 'Русский'), E('option', { value: 'en' }, 'English')
        ]);
        languageSelect.value = language;
        var filterLabel = E('span', {}, '');
        var filterAll = E('option', { value: 'all' }, '');
        var filterIssues = E('option', { value: 'issues' }, '');
        var filterUnverified = E('option', { value: 'unverified' }, '');
        var filterSelect = E('select', { 'data-action': 'filter', disabled: true }, [filterAll, filterIssues, filterUnverified]);
        filterSelect.value = filter;
        var root = E('div', { 'class': 'nfd', lang: language }, [
            E('link', { rel: 'stylesheet', href: L.resource('view/nightfall-doctor/dashboard.css') }),
            E('div', { 'class': 'nfd-header' }, [
                E('div', { 'class': 'nfd-brand' }, [
                    E('img', { 'class': 'nfd-logo', src: L.resource('view/nightfall-doctor/logo.svg'), alt: '', width: 56, height: 56 }),
                    E('div', {}, [E('h2', {}, 'Nightfall Doctor'), heading, readonly])
                ]),
                E('label', { 'class': 'nfd-field' }, [languageLabel, languageSelect])
            ]),
            intro,
            E('div', { 'class': 'nfd-actions' }, [local, network, download]),
            E('div', { 'class': 'nfd-toolbar' }, [E('label', { 'class': 'nfd-field' }, [filterLabel, filterSelect])]),
            result
        ]);
        function renderChrome() {
            root.setAttribute('lang', language);
            heading.textContent = tr('Router diagnostics');
            readonly.textContent = tr('Read only');
            intro.textContent = tr('Read-only diagnostics. Local checks do not contact external hosts. Network checks send a ping to 1.1.1.1 and resolve example.com from the router.');
            local.textContent = tr('Local checks');
            network.textContent = tr('Network checks');
            download.textContent = tr('Download JSON');
            languageLabel.textContent = tr('Language');
            filterLabel.textContent = tr('Select filter');
            filterAll.textContent = tr('All checks');
            filterIssues.textContent = tr('Issues and warnings');
            filterUnverified.textContent = tr('Unverified');
            local.disabled = network.disabled = phase === 'running';
            download.disabled = filterSelect.disabled = !report || phase === 'running';
        }
        function renderResults() {
            var stats = summarize(report);
            var total = Object.keys(rules).length;
            var health = E('div', { 'class': 'nfd-panel nfd-health nfd-' + stats.state }, [
                E('div', { 'class': 'nfd-health-main' }, [
                    E('span', { 'class': 'nfd-muted' }, tr('Health overview')),
                    E('h3', { 'data-health': stats.state }, icons[stats.state] + ' ' + tr(stats.title)),
                    E('p', { 'class': 'nfd-muted' }, tr('Coverage is limited to the checks in this report; it is not a security or connectivity guarantee.'))
                ]),
                E('div', { 'class': 'nfd-coverage' }, [
                    E('strong', {}, stats.completed + ' / ' + total),
                    E('span', { 'class': 'nfd-muted' }, tr('Completed checks')),
                    E('div', { 'class': 'nfd-progress', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': total, 'aria-valuenow': stats.completed, 'aria-label': tr('Completed checks') }, [
                        E('div', { 'class': 'nfd-progress-fill', style: 'width:' + (total ? stats.completed * 100 / total : 0) + '%' })
                    ])
                ])
            ]);
            var cards = E('div', { 'class': 'nfd-cards', 'aria-label': tr('Diagnostic summary') }, statusOrder.map(function(status) {
                return E('div', { 'class': 'nfd-panel nfd-stat nfd-' + status }, [
                    E('span', { 'class': 'nfd-stat-label' }, icons[status] + ' ' + tr(statuses[status])),
                    E('strong', { 'data-count': status }, report ? String(stats.counts[status]) : '—')
                ]);
            }));
            var content = [health, cards];
            if (phase === 'running') content.push(E('div', { 'class': 'nfd-panel nfd-notice', role: 'status' }, tr('Running diagnostics…')));
            else if (phase === 'error') content.push(E('div', { 'class': 'nfd-panel nfd-notice nfd-critical', role: 'alert' }, tr('Diagnostics failed. Check rpcd and permissions.')));
            else if (!report) content.push(E('div', { 'class': 'nfd-panel nfd-notice' }, tr('Start local or network diagnostics to see results.')));
            else {
                content.push(E('p', { 'class': 'nfd-muted nfd-meta' }, tr('Last scan') + ': ' +
                    stamp.toLocaleString(language === 'ru' ? 'ru-RU' : 'en-US') + ' · ' + tr(report.active ? 'Network mode' : 'Local mode')));
                var shown = 0;
                groups.forEach(function(group) {
                    var items = group.ids.map(function(id) { return report.checks.find(function(c) { return c.id === id; }); }).filter(function(c) { return c && matches(c, filter); });
                    if (!items.length) return;
                    shown += items.length;
                    content.push(E('div', { 'class': 'nfd-panel nfd-group' }, [
                        E('h3', {}, tr(group.title)),
                        E('div', { 'class': 'nfd-rows nfd-rows-' + items.length }, items.map(function(c) {
                            var value = c.value === null ? '' : (c.value / 1024).toFixed(1) + ' ' + tr('MiB');
                            var children = [
                                E('div', { 'class': 'nfd-check-title' }, [
                                    E('strong', {}, tr(labels[c.id])),
                                    E('span', { 'class': 'nfd-badge nfd-' + c.status }, icons[c.status] + ' ' + tr(statuses[c.status]))
                                ]),
                                E('p', {}, tr(messages[c.code]))
                            ];
                            if (value) children.push(E('div', { 'class': 'nfd-value' }, value));
                            return E('div', { 'class': 'nfd-check', 'data-check': c.id }, children);
                        }))
                    ]));
                });
                if (!shown) content.push(E('div', { 'class': 'nfd-panel nfd-notice' }, tr('No matching checks')));
            }
            result.replaceChildren.apply(result, content);
            result.setAttribute('aria-busy', phase === 'running' ? 'true' : 'false');
            renderChrome();
        }
        function run(scan, active) {
            if (phase === 'running') return;
            phase = 'running'; report = null; stamp = null;
            renderResults();
            return Promise.resolve().then(scan).then(function(data) {
                var checked = validateReport(data);
                if (checked.active !== active) throw new Error('Unexpected diagnostic mode');
                report = checked; stamp = new Date(); phase = 'done';
                renderResults();
            }).catch(function() {
                report = null; stamp = null; phase = 'error';
                renderResults();
            });
        }
        local.addEventListener('click', function() { run(localScan, false); });
        network.addEventListener('click', function() { run(networkScan, true); });
        filterSelect.addEventListener('change', function() {
            filter = ['all', 'issues', 'unverified'].indexOf(filterSelect.value) >= 0 ? filterSelect.value : 'all';
            renderResults();
        });
        languageSelect.addEventListener('change', function() {
            language = languageSelect.value === 'en' ? 'en' : 'ru';
            try { window.localStorage.setItem('nightfall-doctor-language', language); } catch (e) {}
            renderResults();
        });
        download.addEventListener('click', function() {
            if (!report || phase !== 'done') return;
            var url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2) + '\n'], { type: 'application/json' }));
            var a = E('a', { href: url, download: 'nightfall-doctor.json' });
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(function() { URL.revokeObjectURL(url); }, 1000);
        });
        renderResults();
        return root;
    }
});
