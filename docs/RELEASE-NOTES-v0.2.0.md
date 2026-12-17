# Nightfall Doctor v0.2.0 — Advanced Diagnostics

## 🇷🇺 Русский

Второй выпуск расширяет Nightfall Doctor с 37 до 55 проверок. Цель — не только сообщить статус, но и показать измеренные значения, связанные признаки и границы каждой проверки. Приложение по-прежнему самостоятельное, только для чтения, без собственного фонового демона.

### Новое

- Четыре вкладки во всех 55 подробных окнах: **Детали, История, Анализ, Техническое**.
- Дополнительные числовые поля: общий и доступный объём RAM, накопители и Swap, количество ядер и доступных датчиков, лимит и записи Conntrack, число активных/обнаруженных экземпляров DNS/DHCP и VPN-служб, радиомодулей и выходов Steer; данные появляются только если их действительно удалось прочитать.
- Связанные результаты из выбранного отчёта, технический источник, пояснение результата и рекомендации. Старые отчёты не пересчитываются из новых показаний.
- Логический обзор подключения: WAN, маршрут IPv4, шлюз, внешний ICMP и DNS. Не является трассировкой клиентского трафика.
- Восемь новых проверок:

| Проверка | Что измеряется |
| --- | --- |
| Доступность шлюза | До трёх ICMP-запросов до единственного явно указанного IPv4 next-hop в основной таблице; RTT и число ответов, потери. Отсутствие ответов может быть следствием фильтрации ICMP. |
| Системное время | Часы роутера, ориентировочная правдоподобность даты и доступные счётчики sysntpd. Точность и NTP-синхронизация не доказываются. |
| Время работы | Uptime текущей загрузки ядра; без выдуманной истории перезагрузок. |
| Разброс задержки | Средняя абсолютная разница RTT соседних ответов в существующей короткой ICMP-пробе; не долгосрочный джиттер. |
| MTU WAN | Настроенный MTU сообщённого netifd устройства L3; MTU пути не измеряется. |
| Ошибки и потери интерфейсов | Накопленные RX/TX ошибки и drops видимых интерфейсов кроме loopback, включая виртуальные. Это не текущий процент потерь. |
| Время ответа DNS | Длительность существующего успешного запроса example.com, с учётом накладных расходов и кэша. |
| Ethernet | Количество наблюдаемых активных физических соединений, минимальная сообщённая скорость и число half-duplex при наличии всех нужных данных. Неподключённые порты не считаются неисправностью. |

### Совместимость и безопасность

- Целевые OpenWrt 25.12 (APK) и 24.10 (IPK), LuCI, rpcd; без архитектурно-зависимых бинарников.
- Локальная диагностика не отправляет намеренных сетевых запросов. Активные проверки — только по запросу и с ограничением времени.
- Сохранённые в браузере отчёты 0.1.0/0.1.0-dev открываются с исходными 37 результатами. Новые отчёты содержат 55. История по желанию пользователя, максимум 30 отчётов.
- Прежние четыре RPC-метода и ACL. JSON включает только разрешённые числовые детали, без адресов, имён устройств, ключей, сырых журналов или настроек.
- Никаких изменений Nightfall OpenWrt, Steer, конфигурации сети, firewall или системных пакетов во время диагностики.
- Аппаратная проверка v0.2.0, особенно нативного IPK, Safari и предельных таймаутов RPC, должна быть подтверждена отдельно. Результаты испытаний v0.1.0 не являются результатами v0.2.0.

### Установка и обновление

Выберите APK или IPK и проверьте опубликованный SHA256SUMS. Используйте локальный пакет соответствующей версии через пакетный менеджер либо install.sh. Не отключайте проверку подписей глобально. Перед тестовым обновлением сохраните предыдущий пакет для возврата. Откройте **Статус → Nightfall Doctor**.

---

## 🇬🇧 English

The second release expands Nightfall Doctor from 37 to 55 checks. Every card can explain the recorded evidence rather than just display a status. Doctor remains a standalone, read-only LuCI application without a background daemon.

### Added

- Four detail panes in all 55 checks: **Details, History, Analysis, Technical**.
- Additional measured numeric evidence for RAM, storage, swap, CPUs, thermal sensors, conntrack, service instances, wireless radios and Steer outputs where readable.
- Related checks from the selected report, technical data sources, findings and recommendations. Old reports are not silently remeasured.
- Logical connection overview: WAN, IPv4 route, gateway, public ICMP and DNS. It is not a client traceroute.
- Eight new checks: bounded gateway reachability, clock plausibility and available sysntpd instance counts, current kernel uptime, mean absolute RTT change between consecutive ICMP replies, configured WAN L3 MTU, cumulative interface RX/TX errors and drops, elapsed successful DNS lookup, and observable Ethernet links with available aggregate speed/duplex evidence.

### Compatibility and limitations

Target releases remain OpenWrt 25.12 (APK) and 24.10 (IPK), LuCI and rpcd. No architecture-specific executables. Local scans make no deliberate network probes; network checks are explicit and bounded. A gateway may filter ICMP. Clock plausibility does not establish NTP synchronization; WAN MTU is not path MTU; cumulative counters are not live packet loss; a three-packet variation measure is not long-term jitter. Some Ethernet drivers do not expose physical link information.

Existing opt-in browser archives from 0.1.0/0.1.0-dev keep their original 37 checks; new reports contain 55, up to 30 saved reports. The four fixed RPC methods and read ACL remain unchanged. Export contains allowlisted numeric measurements only, without addresses, device identifiers, VPN keys, raw logs or configuration dumps. There are no configuration changes, background processes or automatic repairs. Actual v0.2.0 device validation, native IPK installation, Safari and worst-case RPC timeout/concurrency testing remain separate gates.

### Install / upgrade

Choose the correct local package and verify SHA256SUMS. Use the matching package manager or install.sh, keep the previous package for rollback, and never disable signature checks globally. Open **Status → Nightfall Doctor**.


Дополнительные 10 локальных проверок: задачи ядра, ожидание I/O, OOM, изменённые страницы памяти, использование файловых дескрипторов ядра, TCP-сокеты, повторные передачи TCP, TCP ListenDrops, пересылка IPv4 и IPv6. Накопительные счётчики не доказывают текущую неисправность; в истории сохраняется и ранний тестовый отчёт из 45 проверок.

Ten additional local checks: kernel tasks, blocked tasks, OOM kills, dirty memory, kernel file handle usage, local TCP sockets, TCP retransmissions, TCP ListenDrops, IPv4 and IPv6 forwarding. Cumulative counters do not establish current faults. Earlier 45-check development reports are accepted only in saved history.
