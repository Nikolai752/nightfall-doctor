# История изменений

## v0.3.0 — Advanced Network & Security

### Русский
- **Добавлено:** 25 локальных проверок (100 всего): PSI, энтропия, diskstats, Wi-Fi, локальные сокеты, политики WAN, VPN, журналы и интеграции.
- **Улучшено:** детализация IPv4/IPv6 FAILED/INCOMPLETE в карточке соседей.
- **Добавлено:** автоматическая загрузка APK/IPK и SHA256SUMS с официального GitHub и установка по явной команде `install.sh --github [vX.Y.Z]`.
- **Совместимость:** сохранены отчёты 37/45/55/75, прежний RPC/ACL, отсутствие фоновых процессов.
- **Ограничения:** новая версия публикуется как предварительная до аппаратной проверки. Сокеты и конфигурация не доказывают внешнюю доступность; VPN-счётчики не доказывают прохождение трафика.

### English
- **Added:** 25 passive checks (100 total): PSI, entropy, diskstats, Wi-Fi, listeners, WAN policy, VPN, logs and integrations.
- **Added:** explicit `install.sh --github [vX.Y.Z]` automatic download, SHA-256 verification and installation from the official GitHub release.
- **Compatibility:** archived 37/45/55/75-check reports retained; RPC/ACL unchanged; no background processes.
- **Limitations:** prerelease pending hardware verification; local listeners, configuration and VPN counters are not connectivity tests.

---

## v0.2.0 — 17.12.2026

### Русский

- **Добавлено:** 38 новых проверок: 8 базовых, 10 системных/TCP и 20 Wi-Fi, DNS/DHCP и маршрутизации. Всего 75 в девяти категориях.
- **Добавлено:** четыре вкладки подробного окна, числовые детали, связанные проверки, источники измерений, логический обзор подключения.
- **Улучшено:** обработка ответов BusyBox ping, раздельное отображение накопленных счётчиков и текущего статуса, перенос длинных названий на мобильных экранах.
- **Совместимость:** старые сохранённые 37-пунктовые отчёты не переписываются; новые сведения строго валидируются, без новых RPC-методов и сырых данных.
- **Ограничения:** MTU пути, точная синхронизация NTP, фактический VPN-маршрут и длительный джиттер не проверяются; APK и 75 CLI-результатов подтверждены на OpenWrt 25.12.6; нативный IPK и новый UI на устройстве ещё не проверены.

### English

- **Added:** 38 new checks: 8 baseline, 10 system/TCP and 20 Wi-Fi, DNS/DHCP and routing checks. 75 checks in nine categories.
- **Added:** four detail panes, recorded numeric evidence, related checks, technical sources and logical connection overview.
- **Improved:** BusyBox ping reply parsing, distinction between cumulative counters and live status, mobile wrapping.
- **Compatibility:** existing 37-check browser archives remain intact; new fields are allowlisted without new RPC methods or raw data.
- **Limitations:** no path MTU, verified NTP synchronization, actual VPN path or long-term jitter testing. APK upgrade and all 75 CLI results confirmed on OpenWrt 25.12.6; native IPK and real-device UI remain unverified.

---

## v0.1.0 — 17.12.2026

### Русский

#### Добавлено
- Самостоятельный диагностический центр LuCI, 37 проверок в девяти категориях.
- Русский интерфейс по умолчанию, английский язык, адаптивные карточки, подробные окна, фильтрация, рекомендации и JSON.
- Диагностика системы, накопителей, DNS/DHCP, сети, Wi-Fi, Firewall4, VPN и журналов.
- Измерение задержки и потерь, интерактивные графики, история до 30 ручных отчётов в браузере.
- Необязательная интеграция с историей Nightfall Collector.

#### Исправлено
- Совместимость с боковой панелью Nightfall, отсутствие текстовых null.
- Чтение Conntrack на BusyBox, отсутствие необоснованного предупреждения IPv6.
- Проверка возможностей inode на UBIFS и резервное чтение stat.
- Отдельный учёт неприменимых проверок, удобные единицы объёма и уточнение результатов.
- Безопасная разбивка ошибок журнала по фиксированным категориям.
- Исключение обычных записей запуска crond из счётчика ошибок; предупреждения Steer остаются видимыми.
- Ограничение времени чтения файловых систем и таблиц маршрутов; при отсутствии timeout — неопределённый результат.

#### Ограничения
- Не изменяет настройки и не запускает фоновый сборщик.
- VPN, наличие маршрутов и служб — диагностические признаки, а не гарантия фактической доступности.
- APK испытан на OpenWrt 25.12.6; IPK собран для 24.10.7, аппаратное испытание IPK ещё предстоит.

---

### English

#### Added
- Standalone LuCI diagnostic center with 37 checks in nine categories.
- Russian by default and English interface, responsive cards, detail dialogs, filters, recommendations and JSON export.
- System, storage, DNS/DHCP, network, Wi-Fi, Firewall4, VPN and log diagnostics.
- Latency and packet loss measurements, interactive charts and up to 30 manual reports stored in the browser when enabled.
- Optional integration with Nightfall Collector history.

#### Fixed
- Compatibility with the Nightfall sidebar and removal of literal null values.
- Conntrack reads on BusyBox and misleading warnings about an absent IPv6 default route.
- Inode capability detection on UBIFS with a stat fallback.
- Separate accounting for non-applicable checks, readable storage units and clearer findings.
- Privacy-preserving log breakdown into fixed categories.
- Routine crond launch records excluded from error counts; Steer warnings remain visible.
- Bounded filesystem and routing queries; missing timeout yields an unknown result.

#### Limitations
- Does not change router settings or run a background collector.
- VPN, routes and service status are diagnostic indicators, not guarantees of end-to-end connectivity.
- APK tested on OpenWrt 25.12.6; IPK built for 24.10.7 but native IPK testing is still pending.

Дополнительные 10 локальных проверок: задачи ядра, ожидание I/O, OOM, изменённые страницы памяти, использование файловых дескрипторов ядра, TCP-сокеты, повторные передачи TCP, TCP ListenDrops, пересылка IPv4 и IPv6. Накопительные счётчики не доказывают текущую неисправность; в истории сохраняется и ранний тестовый отчёт из 45 проверок.

Ten additional local checks: kernel tasks, blocked tasks, OOM kills, dirty memory, kernel file handle usage, local TCP sockets, TCP retransmissions, TCP ListenDrops, IPv4 and IPv6 forwarding. Cumulative counters do not establish current faults. Earlier 45-check development reports are accepted only in saved history.

Ещё 20 приоритетных локальных проверок: 7 Wi-Fi (отключённые и переходные радио, AP/STA, рабочие частоты, подключения станций, ширина канала), 6 DNS/DHCP (UDP/TCP DNS, DHCPv4/v6 сокеты, действующие и истёкшие аренды), 7 маршрутизации (основные таблицы и policy rules IPv4/IPv6, не разрешённые соседи, адреса WAN). Только агрегаты; без внешних запросов, сканирования эфира или выгрузки идентификаторов. При отсутствии инструментов, неполных данных или альтернативной конфигурации не делается вывод о неисправности. Сохранённые тестовые отчёты из 45 и 55 пунктов сохраняют исходное содержимое.

Twenty further passive priority checks: seven Wi-Fi (disabled/pending radios, AP/STA interfaces, operating frequencies, station associations, width), six DNS/DHCP (DNS UDP/TCP sockets, DHCPv4/v6 sockets, current/expired leases), seven routing (IPv4/IPv6 main tables and policy rules, unresolved neighbors, WAN address counts). Aggregate-only, no external probes, RF scan or identifier export. Missing tools or partial evidence are not treated as faults. Saved 45- and 55-check development reports retain their original contents.
