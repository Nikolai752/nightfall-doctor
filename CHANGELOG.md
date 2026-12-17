# История изменений

## v0.1.0 — кандидат в релиз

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
