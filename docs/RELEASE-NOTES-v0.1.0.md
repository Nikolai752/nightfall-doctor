# Nightfall Doctor v0.1.0

## 🇷🇺 Русский

Первый публичный выпуск самостоятельного диагностического центра OpenWrt. Nightfall Doctor работает в LuCI без обязательной установки темы Nightfall и не изменяет настройки маршрутизатора.

### Возможности
- 37 проверок в девяти категориях: система, накопители, сеть и маршрутизация, DNS/DHCP, Wi-Fi, Firewall4, VPN, журналы и интеграция.
- Локальная диагностика без намеренных внешних запросов и отдельная сетевая проверка по запросу.
- Интерактивные карточки, пояснения и рекомендации, графики измерений, фильтры, JSON-отчёт.
- История до 30 ручных отчётов в браузере по явному включению.
- Необязательная интеграция с Nightfall Collector: свежесть данных и график задержки за последний час.
- Базовые адаптеры Steer, WireGuard, Podkop, OpenVPN; проверка USB/Overlay, Conntrack, RAM, температуры и журналов.
- Русский и английский интерфейс; работа независимо от темы LuCI.
- Без собственного фонового демона, облачных сервисов или автоматического ремонта.

### Совместимость и испытания

| Платформа | Статус |
| --- | --- |
| OpenWrt 25.12.6 / APK | Установка, удаление, повторная установка, CLI и RPC проверены на реальном роутере |
| OpenWrt 24.10.7 / IPK | SDK-сборка и содержимое пакета проверены; нативная установка ещё не испытана |
| LuCI | Визуальная проверка на ПК, телефоне, с Nightfall и стандартной темой |
| Архитектура | APK noarch / IPK all; без архитектурно-зависимых бинарников, не гарантия всех платформ |

Установленный APK занимает 123 КиБ на испытанном устройстве. Локальная проверка занимала 0,23–0,41 с, сетевая — 2,32–2,70 с; скорость зависит от устройства и сети.

### Установка

Выберите APK для OpenWrt 25.12 или IPK для 24.10. Скачайте соответствующий файл, `SHA256SUMS` и при необходимости `install.sh`. Проверьте сумму до установки. Удалите прежнюю ручную сборку её оригинальным `dev-uninstall.sh`, если она установлена. Пакеты не подписаны доверенным ключом OpenWrt; для локального APK допускается явное разрешение на одну транзакцию после проверки происхождения и контрольной суммы. Не отключайте проверку подписей глобально.

После установки откройте **Статус → Nightfall Doctor**. Подробные инструкции — в [README](https://github.com/Nikolai752/nightfall-doctor/blob/main/README.md).

### Ограничения

Диагностика только чтение; VPN и маршруты — индикаторы состояния, а не проверка фактического маршрута клиента. Короткая ICMP-проба не заменяет длительный мониторинг; отсутствие IPv6 или необязательных компонентов не обязательно означает проблему. Проверка безопасности firewall и автоматический ремонт не входят в этот выпуск. История сохраняется только в выбранном браузере. Нативный IPK, дополнительные платформы и исчерпывающая проверка таймаутов/ACL остаются предметом дальнейших испытаний.

---

## 🇬🇧 English

The first public release of a standalone OpenWrt diagnostic center. Nightfall Doctor works in LuCI without requiring the Nightfall theme and does not change router settings.

### Features
- 37 checks in nine categories: system, storage, network and routing, DNS/DHCP, Wi-Fi, Firewall4, VPN, logs, and integration.
- Local diagnostics without deliberate external requests and separate on-demand network checks.
- Interactive cards, explanations and recommendations, measurement charts, filters, and JSON export.
- Opt-in browser history with up to 30 manual reports.
- Optional Nightfall Collector integration: data freshness and a separate latency chart for the last hour.
- Basic Steer, WireGuard, Podkop and OpenVPN adapters; USB/Overlay, conntrack, RAM, thermal and log checks.
- Russian and English interface, independent of the LuCI theme.
- No dedicated background daemon, cloud dependency, or automatic repairs.

### Compatibility and testing

| Platform | Status |
| --- | --- |
| OpenWrt 25.12.6 / APK | Native installation, removal, reinstallation, CLI and RPC tested |
| OpenWrt 24.10.7 / IPK | SDK build and package contents checked; native installation not yet tested |
| LuCI | Desktop and phone visual checks with Nightfall and the default theme |
| Architecture | APK noarch / IPK all; no architecture-specific executables, not a guarantee of all platforms |

The installed APK occupies 123 KiB on the tested router. Local scans took 0.23–0.41 s and network scans 2.32–2.70 s; timings vary by device and network.

### Installation

Choose APK for OpenWrt 25.12 or IPK for 24.10. Download the matching package, `SHA256SUMS` and optionally `install.sh`. Verify the checksum before installing. Remove any manual development installation with its original `dev-uninstall.sh`. Packages are not signed by a trusted OpenWrt key; explicitly permit a trusted local APK for a single transaction only after verifying its provenance and checksum. Do not disable signature verification globally.

Open **Status → Nightfall Doctor** after installation. See the [English README](https://github.com/Nikolai752/nightfall-doctor/blob/main/README.en.md) for detailed instructions.

### Limitations

Read-only diagnostics; VPN and route checks are status indicators, not proof of actual client routing. A short ICMP probe is not long-term monitoring. Absent IPv6 or optional components may be intentional. Firewall security auditing and automatic repair are outside this release. History is local to the selected browser. Native IPK installation, additional platforms, and comprehensive timeout/ACL testing remain open.
