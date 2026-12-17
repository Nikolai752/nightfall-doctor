# Nightfall Doctor v0.3.0 — Advanced Network & Security

## 🇷🇺 Русский

**Предварительный выпуск: 100 диагностик в девяти категориях.** Добавлено 25 локальных наблюдений, сохранены 75 предыдущих проверок и история отчётов 37/45/55/75.

| Раздел | Новое |
|---|---|
| Система | PSI CPU, памяти и I/O, энтропия |
| Накопители | Записи diskstats, чтения, записи, незавершённые операции |
| Wi-Fi | Слабые подключения (ориентир −75 дБм), накопительные TX retries |
| Firewall и безопасность | TCP 22/80/443, miniupnpd, явная политика input ACCEPT зоны wan, настроенные redirect |
| VPN | Неактивные выходы Steer, пиры и недавние handshake WireGuard, экземпляры Podkop и Zapret |
| Журналы | Недавние строки OOM и сетевых таймаутов |
| Интеграции | Записи DNS Observer, наличие модуля хранилища Telegram |

**Установка с GitHub:** скачайте официальный install.sh, затем запустите `sh install.sh --allow-unsigned --github v0.3.0` для проверенного APK или `sh install.sh --github v0.3.0` для IPK. Установщик выбирает формат, скачивает пакет и SHA256SUMS через HTTPS, сверяет контрольную сумму и устанавливает пакет. Требуются curl, доверенные CA, LuCI и rpcd. Не отключает глобальную проверку подписей; контрольная сумма не заменяет независимую подпись. Без фоновых обновлений.

**Ограничения:** новые проверки ещё не испытаны на физическом роутере. CI и сборка SDK — обязательные контрольные точки публикации. PSI зависит от ядра, diskstats может учитывать разделы повторно, Wi-Fi требует полных данных максимум четырёх AP, счётчики не являются скоростью/долей ошибок, локальные порты и правила не доказывают WAN-доступ, handshake не доказывает прохождение трафика. Telegram проверяет наличие компонента, не доступность API. RPC/ACL неизменны, сырые данные не экспортируются.

## 🇬🇧 English

**Prerelease: 100 checks in nine categories.** Adds 25 passive observations: CPU/memory/I/O PSI and entropy; diskstats rows, reads, writes and in-flight I/O; weak Wi-Fi associations and cumulative retries; TCP 22/80/443, miniupnpd, configured WAN input ACCEPT and redirects; inactive Steer outputs, WireGuard peers/recent handshakes, Podkop/Zapret instances; OOM and network timeout log lines; DNS Observer entries and Telegram storage helper presence.

Existing checks and 37/45/55/75-check archives remain supported. Explicit GitHub installer downloads the matching APK/IPK and SHA256SUMS over HTTPS, verifies the exact package checksum, then installs it. Use `sh install.sh --allow-unsigned --github v0.3.0` for a trusted-by-checksum APK or `sh install.sh --github v0.3.0` for IPK. Requires curl and trusted CA certificates. No global trust changes or background updates. A checksum is not an independent publisher signature.

New hardware validation is pending. CI and SDK builds gate publication. Observations are bounded and read-only; kernel/driver differences can produce unknown results. Local listeners do not establish exposure; VPN counters do not establish traffic paths; diskstats may overlap partition counters. RPC/ACL unchanged, no raw identifiers/configuration exported.

Дополнительно: детализация неразрешённых соседей по IPv4/IPv6 и FAILED/INCOMPLETE; счётчик OOM из vmstat не подменяется ограниченным журналом. / Unresolved neighbors now have separate IPv4/IPv6 FAILED/INCOMPLETE details; the lifetime OOM counter is never substituted with recent log lines.
