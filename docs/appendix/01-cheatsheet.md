---
title: 명령어 치트시트
---

# 명령어 치트시트

이 위키에서 쓰는 네트워크 명령을 목적별로 모았습니다. 명령의 자세한 동작과 실제 출력은 "레슨" 열의 링크에서 봅니다.

- 기준 환경은 **Windows 10 · 11의 Windows PowerShell 5.1**입니다. macOS · Linux에서 같은 일을 하는 명령을 옆 열에 적었습니다(배포판 · 버전에 따라 다를 수 있습니다).
- 표의 `example.com`, `192.168.0.10`, `203.0.113.10` 같은 값은 예시입니다. 실제 주소로 바꿔 씁니다.
- PowerShell 5.1에서 `curl`은 `Invoke-WebRequest`의 별칭입니다. 진짜 curl은 **`curl.exe`** 라고 씁니다(Windows 10 1803 이후 기본 포함).
- `Get-Net...`, `Test-NetConnection`, `Resolve-DnsName` 같은 cmdlet은 Windows 8 · Server 2012 이후에 들어 있습니다.
- **⚠ 표시**가 있는 명령은 설정을 바꾸거나 연결을 잠시 끊습니다. 아래 [설정을 바꾸는 명령](#설정을-바꾸는-명령) 절의 주의 사항과 되돌리는 방법을 먼저 읽습니다.
- **(관리자)** 표시가 있는 명령은 PowerShell을 "관리자 권한으로 실행"해야 합니다.

## 내 주소 확인

| 명령 | 하는 일 | macOS · Linux | 레슨 |
|---|---|---|---|
| `ipconfig` | 어댑터별 IPv4 · IPv6 주소, 서브넷 마스크, 기본 게이트웨이 보기 | `ifconfig` / `ip addr` | [실습 도구 준비](../part0-start/03-tools) |
| `ipconfig /all` | MAC 주소, DHCP 서버, DNS 서버, 임대 기간까지 자세히 보기 | `ifconfig -a` / `ip addr` + `resolvectl status` | [공유기가 하는 일](../part3-ip/04-dhcp-router) |
| `Get-NetIPAddress -AddressFamily IPv4` | IPv4 주소와 접두사 길이(`/24`)를 객체로 보기 | `ip -4 addr` | [IP 주소](../part3-ip/01-ipv4) |
| `Get-NetIPAddress -AddressFamily IPv6` | IPv6 주소 보기(링크 로컬 `fe80::` 포함) | `ip -6 addr` | [IPv6 기초](../part3-ip/07-ipv6) |
| `Get-NetIPConfiguration` | 어댑터별 주소 · 게이트웨이 · DNS를 한 번에 요약 | `nmcli device show` | [공유기가 하는 일](../part3-ip/04-dhcp-router) |
| `Get-NetAdapter` | 네트워크 어댑터 목록, 연결 상태, 링크 속도, MAC 주소 | `ip link` / `networksetup -listallhardwareports`(macOS) | [이더넷과 MAC 주소](../part2-link/02-ethernet-mac) |
| `getmac /v` | 어댑터별 MAC 주소만 보기 | `ip link` / `ifconfig en0 ether`(macOS) | [이더넷과 MAC 주소](../part2-link/02-ethernet-mac) |
| `hostname` | 내 컴퓨터 이름 보기 | `hostname` | [실습 도구 준비](../part0-start/03-tools) |
| ⚠ `ipconfig /release` | DHCP로 받은 IPv4 주소 반납(연결이 끊김) | `sudo dhclient -r`(Linux) | [공유기가 하는 일](../part3-ip/04-dhcp-router) |
| ⚠ `ipconfig /renew` | DHCP 서버에서 IPv4 주소 새로 받기 | `sudo dhclient`(Linux) / `sudo ipconfig set en0 DHCP`(macOS) | [공유기가 하는 일](../part3-ip/04-dhcp-router) |

## 연결 확인

| 명령 | 하는 일 | macOS · Linux | 레슨 |
|---|---|---|---|
| `ping example.com` | ICMP 에코 요청을 4번 보내 응답 시간과 손실률 확인 | `ping -c 4 example.com` | [ICMP와 ping · tracert](../part3-ip/06-icmp-ping-tracert) |
| `ping -n 10 example.com` | 보낼 횟수 지정 | `ping -c 10 example.com` | [ICMP와 ping · tracert](../part3-ip/06-icmp-ping-tracert) |
| `ping -t 192.168.0.1` | 멈출 때까지 계속 보내기(`Ctrl+C`로 중지) | `ping 192.168.0.1`(기본이 계속) | [ICMP와 ping · tracert](../part3-ip/06-icmp-ping-tracert) |
| `ping -4 example.com` / `ping -6 example.com` | IPv4 또는 IPv6로만 보내기 | `ping -4` / `ping -6`(또는 `ping6`) | [IPv6 기초](../part3-ip/07-ipv6) |
| `ping -f -l 1472 192.168.0.1` | 쪼개지 않고 1472바이트 보내기(MTU 확인) | `ping -M do -s 1472`(Linux) / `ping -D -s 1472`(macOS) | [ICMP와 ping · tracert](../part3-ip/06-icmp-ping-tracert) |
| `Test-Connection example.com -Count 4` | PowerShell 방식의 ping(결과가 객체) | `ping -c 4` | [ICMP와 ping · tracert](../part3-ip/06-icmp-ping-tracert) |
| `Test-NetConnection example.com -Port 443` | 특정 TCP 포트에 연결되는지 확인(`TcpTestSucceeded`) | `nc -vz example.com 443` | [포트 번호](../part4-transport/01-ports) |
| `Test-NetConnection example.com -InformationLevel Detailed` | 이름 해석 · 경로 · 사용 인터페이스까지 자세히 | `ping` + `dig` + `ip route get` 조합 | ["인터넷이 안 돼요" 진단](../part9-master/02-troubleshooting) |

## 경로

| 명령 | 하는 일 | macOS · Linux | 레슨 |
|---|---|---|---|
| `tracert example.com` | 목적지까지 거치는 라우터(홉)를 차례로 보기 | `traceroute example.com` | [ICMP와 ping · tracert](../part3-ip/06-icmp-ping-tracert) |
| `tracert -d example.com` | 홉의 이름을 찾지 않아 더 빠르게 | `traceroute -n example.com` | [ICMP와 ping · tracert](../part3-ip/06-icmp-ping-tracert) |
| `tracert -h 15 example.com` | 최대 홉 수 지정 | `traceroute -m 15 example.com` | [ICMP와 ping · tracert](../part3-ip/06-icmp-ping-tracert) |
| `pathping example.com` | 경로를 찾은 뒤 홉마다 손실률을 통계로(수 분 걸림) | `mtr example.com`(따로 설치) | [ICMP와 ping · tracert](../part3-ip/06-icmp-ping-tracert) |
| `Test-NetConnection example.com -TraceRoute` | PowerShell 방식의 경로 추적 | `traceroute` | [라우팅](../part3-ip/05-routing) |

## DNS

| 명령 | 하는 일 | macOS · Linux | 레슨 |
|---|---|---|---|
| `nslookup example.com` | 기본 DNS 서버에 이름의 주소 묻기 | `nslookup example.com` / `dig example.com` | [DNS 레코드와 nslookup](../part5-application/02-dns-records) |
| `nslookup example.com 1.1.1.1` | 지정한 DNS 서버에 묻기 | `dig @1.1.1.1 example.com` | [DNS 레코드와 nslookup](../part5-application/02-dns-records) |
| `nslookup -type=MX example.com` | 레코드 종류 지정(A, AAAA, MX, TXT, NS, CNAME) | `dig MX example.com` | [DNS 레코드와 nslookup](../part5-application/02-dns-records) |
| `Resolve-DnsName example.com` | PowerShell 방식의 DNS 조회(결과가 객체) | `dig example.com` | [DNS 레코드와 nslookup](../part5-application/02-dns-records) |
| `Resolve-DnsName example.com -Type AAAA` | IPv6 주소(AAAA 레코드) 조회 | `dig AAAA example.com` | [DNS 레코드와 nslookup](../part5-application/02-dns-records) |
| `Resolve-DnsName example.com -Server 1.1.1.1` | 지정한 DNS 서버에 묻기 | `dig @1.1.1.1 example.com` | [DNS 레코드와 nslookup](../part5-application/02-dns-records) |
| `Resolve-DnsName example.com -DnsOnly` | hosts 파일 · 캐시를 건너뛰고 DNS에만 묻기 | `dig example.com` | [DNS 흐름](../part5-application/01-dns-flow) |
| `Get-DnsClientServerAddress` | 어댑터별로 설정된 DNS 서버 주소 보기 | `resolvectl status` / `scutil --dns`(macOS) | [DNS 흐름](../part5-application/01-dns-flow) |
| `ipconfig /displaydns` | 내 PC의 DNS 캐시 내용 보기 | `resolvectl statistics`(Linux, 내용은 안 보임) | [DNS 흐름](../part5-application/01-dns-flow) |
| ⚠ `ipconfig /flushdns` | 내 PC의 DNS 캐시 비우기 | `resolvectl flush-caches`(Linux) / `sudo dscacheutil -flushcache`(macOS) | [DNS 흐름](../part5-application/01-dns-flow) |
| ⚠ `Clear-DnsClientCache` | PowerShell 방식의 DNS 캐시 비우기 | 위와 같음 | [DNS 흐름](../part5-application/01-dns-flow) |
| `Get-Content C:\Windows\System32\drivers\etc\hosts` | hosts 파일(이름 → 주소 직접 지정) 보기 | `cat /etc/hosts` | [DNS 흐름](../part5-application/01-dns-flow) |

## HTTP

| 명령 | 하는 일 | macOS · Linux | 레슨 |
|---|---|---|---|
| `curl.exe https://example.com` | 응답 본문 받기 | `curl https://example.com` | [HTTP 요청과 응답](../part5-application/03-http-basics) |
| `curl.exe -I https://example.com` | 응답 헤더만 받기(HEAD 요청) | `curl -I` | [HTTP 메서드 · 상태 코드 · 헤더](../part5-application/04-http-methods-status) |
| `curl.exe -i https://example.com` | 응답 헤더와 본문을 함께 보기 | `curl -i` | [HTTP 요청과 응답](../part5-application/03-http-basics) |
| `curl.exe -v https://example.com` | 연결 · TLS · 보낸 요청 헤더 · 받은 응답 헤더를 모두 보기 | `curl -v` | [HTTP 요청과 응답](../part5-application/03-http-basics) |
| `curl.exe -L http://example.com` | 3xx 리다이렉트를 따라가기 | `curl -L` | [HTTP 메서드 · 상태 코드 · 헤더](../part5-application/04-http-methods-status) |
| `curl.exe -s -o NUL -w "%{http_code}" https://example.com` | 상태 코드 숫자만 출력 | `curl -s -o /dev/null -w "%{http_code}"` | [HTTP 메서드 · 상태 코드 · 헤더](../part5-application/04-http-methods-status) |
| `curl.exe -H "Accept: application/json" https://example.com` | 요청 헤더 추가 | `curl -H` | [HTTP 메서드 · 상태 코드 · 헤더](../part5-application/04-http-methods-status) |
| `curl.exe -X POST -d "name=hanbit" https://example.com/form` | POST로 데이터 보내기 | `curl -X POST -d` | [HTTP 메서드 · 상태 코드 · 헤더](../part5-application/04-http-methods-status) |
| `curl.exe -c cookies.txt -b cookies.txt https://example.com` | 쿠키를 파일에 저장하고 다음 요청에 보내기 | `curl -c -b` | [쿠키와 세션](../part5-application/05-cookie-session) |
| `curl.exe --http1.1 -v https://example.com` / `--http2` | HTTP 버전을 정해 요청 | 같음 | [HTTP 요청과 응답](../part5-application/03-http-basics) |
| `curl.exe -v --resolve example.com:443:203.0.113.10 https://example.com` | DNS를 거치지 않고 지정한 IP로 접속(SNI는 그대로) | 같음 | [HTTPS와 SNI](../part6-security/04-https-sni) |
| `curl.exe http://localhost:8000` | 내 PC에서 띄운 웹 서버에 요청 | 같음 | [내 PC에 웹 서버 띄우기](../part9-master/03-local-web-server) |
| `Invoke-WebRequest https://example.com -UseBasicParsing` | PowerShell 방식의 HTTP 요청(`StatusCode`, `Headers` 속성) | `curl` | [HTTP 요청과 응답](../part5-application/03-http-basics) |

## 연결 · 포트

| 명령 | 하는 일 | macOS · Linux | 레슨 |
|---|---|---|---|
| `netstat -an` | 모든 연결과 대기 포트를 숫자로 보기 | `netstat -an` / `ss -tuan` | [내 PC의 연결 보기](../part4-transport/05-netstat) |
| `netstat -ano` | 위에 더해 프로세스 ID(PID)까지 | `ss -tuanp` | [내 PC의 연결 보기](../part4-transport/05-netstat) |
| `netstat -anb` (관리자) | 연결별 프로그램 이름까지 | `sudo ss -tuanp` / `sudo lsof -i -P` | [내 PC의 연결 보기](../part4-transport/05-netstat) |
| `netstat -s` | 프로토콜별 통계(재전송 수 등) | `netstat -s` | [TCP의 신뢰성](../part4-transport/03-tcp-reliability) |
| `Get-NetTCPConnection -State Listen` | 연결을 기다리는(LISTEN) TCP 포트 보기 | `ss -tln` / `lsof -iTCP -sTCP:LISTEN`(macOS) | [내 PC의 연결 보기](../part4-transport/05-netstat) |
| `Get-NetTCPConnection -State Established` | 연결된 TCP 세션 보기 | `ss -tn state established` | [내 PC의 연결 보기](../part4-transport/05-netstat) |
| `Get-NetTCPConnection -RemotePort 443` | 상대 포트가 443인 연결만 | `ss -tn dport = :443` | [내 PC의 연결 보기](../part4-transport/05-netstat) |
| `Get-NetUDPEndpoint` | 열려 있는 UDP 포트 보기 | `ss -uan` | [UDP](../part4-transport/04-udp) |
| `Get-Process -Id 1234` | PID로 프로그램 이름 찾기 | `ps -p 1234` | [내 PC의 연결 보기](../part4-transport/05-netstat) |
| `Get-NetTCPConnection -State Listen \| Sort-Object LocalPort` | 대기 포트를 번호순으로 정렬 | `ss -tln \| sort` | [자주 쓰는 포트 번호표](./02-ports) |

## ARP

| 명령 | 하는 일 | macOS · Linux | 레슨 |
|---|---|---|---|
| `arp -a` | ARP 캐시(IP 주소 → MAC 주소 대응표) 보기 | `arp -a` / `ip neigh` | [ARP](../part2-link/05-arp) |
| `arp -a -N 192.168.0.10` | 특정 인터페이스의 ARP 캐시만 보기 | `ip neigh show dev eth0` | [ARP](../part2-link/05-arp) |
| `Get-NetNeighbor -AddressFamily IPv4` | PowerShell 방식의 ARP 캐시 보기(상태 포함) | `ip -4 neigh` | [ARP](../part2-link/05-arp) |
| `Get-NetNeighbor -AddressFamily IPv6` | IPv6 이웃 캐시(NDP) 보기 | `ip -6 neigh` / `ndp -a`(macOS) | [IPv6 기초](../part3-ip/07-ipv6) |
| ⚠ `arp -d *` (관리자) | ARP 캐시 비우기(필요하면 다시 채워짐) | `sudo ip neigh flush all` / `sudo arp -a -d`(macOS) | [ARP](../part2-link/05-arp) |

## 라우팅

| 명령 | 하는 일 | macOS · Linux | 레슨 |
|---|---|---|---|
| `route print` | 라우팅 표(IPv4 · IPv6) 보기 | `netstat -rn` / `ip route` | [라우팅](../part3-ip/05-routing) |
| `route print -4` | IPv4 라우팅 표만 보기 | `ip -4 route` / `netstat -rn -f inet`(macOS) | [라우팅](../part3-ip/05-routing) |
| `Get-NetRoute -AddressFamily IPv4` | PowerShell 방식의 라우팅 표 | `ip -4 route` | [라우팅](../part3-ip/05-routing) |
| `Find-NetRoute -RemoteIPAddress 203.0.113.10` | 이 주소로 보낼 때 어떤 경로 · 출발 주소를 쓰는지 | `ip route get 203.0.113.10` / `route get 203.0.113.10`(macOS) | [라우팅](../part3-ip/05-routing) |
| ⚠ `route add 10.0.0.0 mask 255.0.0.0 192.168.0.1` (관리자) | 경로 추가(재부팅하면 사라짐, `-p`를 붙이면 영구) | `sudo ip route add 10.0.0.0/8 via 192.168.0.1` | [라우팅](../part3-ip/05-routing) |
| ⚠ `route delete 10.0.0.0` (관리자) | 경로 삭제 | `sudo ip route del 10.0.0.0/8` | [라우팅](../part3-ip/05-routing) |

## Wi-Fi

| 명령 | 하는 일 | macOS · Linux | 레슨 |
|---|---|---|---|
| `netsh wlan show interfaces` | 지금 연결된 SSID, 신호 세기, 채널, 무선 방식, 속도 | `iw dev wlan0 link`(Linux) / `system_profiler SPAirPortDataType`(macOS) | [Wi-Fi 기초](../part2-link/04-wifi) |
| `netsh wlan show networks mode=bssid` | 주변 Wi-Fi 목록과 채널 · 신호 · 보안 방식 | `nmcli dev wifi list` | [Wi-Fi 기초](../part2-link/04-wifi) |
| `netsh wlan show profiles` | 저장된 Wi-Fi 프로필 목록 | `nmcli connection show` | [Wi-Fi 기초](../part2-link/04-wifi) |
| `netsh wlan show drivers` | 무선 랜카드가 지원하는 무선 방식 · 보안 방식 | `iw list` | [Wi-Fi 기초](../part2-link/04-wifi) |

## 방화벽 조회

여기 있는 명령은 **보기만** 합니다. 규칙을 바꾸는 명령은 [방화벽](../part6-security/06-firewall) 레슨의 주의 사항과 함께 봅니다.

| 명령 | 하는 일 | macOS · Linux | 레슨 |
|---|---|---|---|
| `Get-NetFirewallProfile` | 도메인 · 개인 · 공용 프로필별 방화벽 켜짐 여부와 기본 동작 | `sudo ufw status`(Ubuntu) / `socketfilterfw --getglobalstate`(macOS) | [방화벽](../part6-security/06-firewall) |
| `netsh advfirewall show allprofiles` | 위와 같은 내용을 netsh로 | `sudo ufw status verbose` | [방화벽](../part6-security/06-firewall) |
| `Get-NetConnectionProfile` | 지금 네트워크가 개인 · 공용 중 어느 프로필인지 | `nmcli connection show --active` | [방화벽](../part6-security/06-firewall) |
| `Get-NetFirewallRule -Enabled True -Direction Inbound` | 켜져 있는 인바운드 규칙 목록 | `sudo nft list ruleset` / `sudo iptables -L -n` | [방화벽](../part6-security/06-firewall) |
| `Get-NetFirewallRule -DisplayName "규칙 이름" \| Get-NetFirewallPortFilter` | 규칙이 허용하는 프로토콜 · 포트 보기 | `sudo ufw status numbered` | [방화벽](../part6-security/06-firewall) |

## Wireshark 표시 필터

Wireshark 화면 위쪽 필터 막대에 입력합니다. 캡처는 **내 PC · 내 네트워크에서만** 합니다.

| 필터 | 보여 주는 것 | 레슨 |
|---|---|---|
| `dns` | DNS 질의와 응답 | [DNS와 HTTP 캡처](../part7-wireshark/03-dns-http-capture) |
| `http` | 암호화되지 않은 HTTP 요청 · 응답 | [DNS와 HTTP 캡처](../part7-wireshark/03-dns-http-capture) |
| `http.request.method == "POST"` | HTTP POST 요청만 | [DNS와 HTTP 캡처](../part7-wireshark/03-dns-http-capture) |
| `tls` | TLS 레코드 전체 | [TLS 캡처 읽기](../part7-wireshark/05-tls-capture) |
| `tls.handshake.type == 1` | Client Hello만 | [TLS 캡처 읽기](../part7-wireshark/05-tls-capture) |
| `tls.handshake.extensions_server_name contains "example"` | SNI에 `example`이 들어간 Client Hello | [TLS 캡처 읽기](../part7-wireshark/05-tls-capture) |
| `tcp.port == 443` | 출발 또는 목적지 TCP 포트가 443 | [캡처 필터와 표시 필터](../part7-wireshark/02-filters) |
| `udp.port == 53` | 출발 또는 목적지 UDP 포트가 53 | [캡처 필터와 표시 필터](../part7-wireshark/02-filters) |
| `ip.addr == 192.168.0.10` | 출발 또는 목적지 IP가 이 주소 | [캡처 필터와 표시 필터](../part7-wireshark/02-filters) |
| `ip.src == 192.168.0.10 && tcp` | 이 주소에서 나간 TCP | [캡처 필터와 표시 필터](../part7-wireshark/02-filters) |
| `tcp.flags.syn == 1 && tcp.flags.ack == 0` | 연결을 시작하는 SYN만 | [TCP 캡처 읽기](../part7-wireshark/04-tcp-capture) |
| `tcp.analysis.retransmission` | 재전송된 TCP 세그먼트 | [TCP 캡처 읽기](../part7-wireshark/04-tcp-capture) |
| `tcp.analysis.flags` | 재전송 · 중복 ACK 등 Wireshark가 문제로 표시한 TCP | [TCP 캡처 읽기](../part7-wireshark/04-tcp-capture) |
| `tcp.stream eq 3` | 3번 TCP 스트림(연결 하나)만 | [TCP 캡처 읽기](../part7-wireshark/04-tcp-capture) |
| `arp` | ARP 요청 · 응답 | [캡처 필터와 표시 필터](../part7-wireshark/02-filters) |
| `icmp` | ping · tracert가 쓰는 ICMP | [캡처 필터와 표시 필터](../part7-wireshark/02-filters) |
| `dhcp` | DHCP(Wireshark 3.0 이전 버전은 `bootp`) | [캡처 필터와 표시 필터](../part7-wireshark/02-filters) |
| `!(arp \|\| dns)` | ARP와 DNS를 뺀 나머지 | [캡처 필터와 표시 필터](../part7-wireshark/02-filters) |
| `frame.len > 1000` | 1000바이트보다 큰 프레임 | [캡처 필터와 표시 필터](../part7-wireshark/02-filters) |

::: tip 캡처 필터는 문법이 다릅니다
캡처를 **시작하기 전에** 거르는 캡처 필터는 BPF 문법을 씁니다. 예: `host 192.168.0.10`, `port 53`, `tcp port 443`, `not arp`. 표시 필터(`ip.addr == ...`)와 섞어 쓰면 오류가 납니다. → [캡처 필터와 표시 필터](../part7-wireshark/02-filters)
:::

## 설정을 바꾸는 명령

::: warning ⚠ 표시 명령을 쓰기 전에
- **`ipconfig /release`** 를 치면 그 순간 IPv4 연결이 끊깁니다. 원격 데스크톱 · SSH로 접속한 PC에서는 치지 않습니다. 되돌리려면 바로 `ipconfig /renew`를 칩니다. 주소를 다시 받지 못하면 랜선을 뽑았다 꽂거나 Wi-Fi를 껐다 켜고, 그래도 안 되면 재부팅합니다.
- **`ipconfig /renew`** 는 주소가 바뀔 수 있습니다. 진행 중인 다운로드 · 화상 회의가 끊길 수 있습니다.
- **`ipconfig /flushdns`**, **`Clear-DnsClientCache`**, **`arp -d`** 는 캐시만 비웁니다. 지운 내용은 다음 통신 때 다시 채워지므로 따로 되돌릴 필요는 없지만, 잠깐 첫 접속이 느려질 수 있습니다.
- **`route add`** 를 잘못 넣으면 일부 또는 전체 통신이 엉뚱한 곳으로 갑니다. 추가하기 전에 `route print`로 원래 표를 저장해 두고(`route print > route-backup.txt`), 문제가 생기면 `route delete 대상`으로 지웁니다. `-p`(영구) 옵션은 재부팅 뒤에도 남으므로 연습할 때는 붙이지 않습니다.
- 회사 · 학교 PC는 관리자가 정한 설정이 있을 수 있습니다. 설정을 바꾸는 명령은 담당자에게 먼저 확인합니다.
:::
