---
title: 자주 쓰는 포트 번호표
---

# 자주 쓰는 포트 번호표

포트 번호(port number)는 한 컴퓨터 안에서 **어느 프로그램에게 가는 통신인지** 구분하는 0~65535 사이의 숫자입니다. IP 주소가 건물 주소라면 포트 번호는 호실 번호입니다. 개념은 [포트 번호](../part4-transport/01-ports) 레슨에서 배웁니다.

- 아래 번호는 IANA(Internet Assigned Numbers Authority, 인터넷 번호 자원을 관리하는 기관)에 등록된 **관례상의 기본값**입니다. 서버 관리자는 다른 번호를 쓸 수 있고, 포트 번호만 보고 그 통신이 무엇인지 확정할 수는 없습니다.
- 공식 등록 목록은 IANA의 "Service Name and Transport Protocol Port Number Registry"에서 확인합니다. → [참고 자료](./05-references)
- "TCP/UDP"는 둘 다 등록되어 있다는 뜻입니다. 실제로 주로 쓰는 쪽을 "용도" 열에 적었습니다.

## 포트 번호 범위

| 범위 | 이름 | 설명 |
|---|---|---|
| 0~1023 | 잘 알려진 포트(well-known ports, 시스템 포트) | HTTP(80), HTTPS(443)처럼 널리 쓰는 서비스용. Linux · macOS에서는 이 범위에서 대기하려면 보통 관리자 권한이 필요합니다 |
| 1024~49151 | 등록된 포트(registered ports, 사용자 포트) | MySQL(3306), RDP(3389)처럼 특정 프로그램이 IANA에 등록해 쓰는 번호 |
| 49152~65535 | 동적 · 사설 포트(dynamic/private ports, 임시 포트) | 내 PC가 서버에 접속할 때 **출발 포트**로 잠깐 골라 쓰는 번호. Windows Vista 이후 기본값이 이 범위입니다 |

::: info 임시 포트 범위는 운영체제마다 다릅니다
Windows는 IANA 권고대로 49152~65535를 기본으로 씁니다. Linux는 배포판에 따라 32768~60999 같은 다른 범위를 쓰는 경우가 많습니다. Windows에서는 `netsh int ipv4 show dynamicport tcp`, Linux에서는 `cat /proc/sys/net/ipv4/ip_local_port_range`로 확인합니다.
:::

## 잘 알려진 포트

| 포트 | 프로토콜 | TCP/UDP | 용도 | 레슨 |
|---|---|---|---|---|
| 20, 21 | FTP(File Transfer Protocol) | TCP | 파일 전송. 21은 명령, 20은 데이터(능동 모드). 암호화하지 않으므로 지금은 SFTP · FTPS를 권합니다 | [그 밖의 프로토콜](../part5-application/06-other-protocols) |
| 22 | SSH(Secure Shell) | TCP | 원격 접속 · 명령 실행. SFTP · SCP 파일 전송도 이 포트를 씁니다 | [그 밖의 프로토콜](../part5-application/06-other-protocols) |
| 23 | Telnet | TCP | 옛 원격 접속. 암호화하지 않아 비밀번호가 그대로 보입니다 | [그 밖의 프로토콜](../part5-application/06-other-protocols) |
| 25 | SMTP(Simple Mail Transfer Protocol) | TCP | 메일 서버끼리 메일 전달. 가정용 회선에서는 ISP가 막아 두는 경우가 많습니다 | [그 밖의 프로토콜](../part5-application/06-other-protocols) |
| 53 | DNS(Domain Name System) | UDP, TCP | 이름 → 주소 조회. 보통 UDP, 응답이 크거나 영역 전송이면 TCP | [DNS](../part5-application/01-dns-flow) |
| 67, 68 | DHCP(Dynamic Host Configuration Protocol) | UDP | 주소 자동 할당. 67은 서버, 68은 클라이언트 | [공유기가 하는 일](../part3-ip/04-dhcp-router) |
| 80 | HTTP(HyperText Transfer Protocol) | TCP | 암호화하지 않은 웹 | [HTTP 요청과 응답](../part5-application/03-http-basics) |
| 110 | POP3(Post Office Protocol 3) | TCP | 메일 내려받기(암호화 없음) | [그 밖의 프로토콜](../part5-application/06-other-protocols) |
| 123 | NTP(Network Time Protocol) | UDP | 시계 맞추기 | [UDP](../part4-transport/04-udp) |
| 143 | IMAP(Internet Message Access Protocol) | TCP | 서버에 둔 메일 읽기(암호화 없음) | [그 밖의 프로토콜](../part5-application/06-other-protocols) |
| 161, 162 | SNMP(Simple Network Management Protocol) | UDP | 네트워크 장비 상태 조회(161), 장비가 보내는 알림(162) | [UDP](../part4-transport/04-udp) |
| 389 | LDAP(Lightweight Directory Access Protocol) | TCP | 사용자 · 조직 정보 디렉터리 조회. 암호화 버전 LDAPS는 636 | [포트 번호](../part4-transport/01-ports) |
| 443 | HTTPS(HTTP over TLS) | TCP, UDP | 암호화한 웹. HTTP/3(QUIC)은 UDP 443을 씁니다 | [HTTPS와 SNI](../part6-security/04-https-sni) |
| 445 | SMB(Server Message Block) | TCP | Windows 파일 · 프린터 공유. 인터넷에 열어 두면 위험해 ISP가 막는 경우가 많습니다 | [방화벽](../part6-security/06-firewall) |
| 465 | SMTPS(SMTP over TLS) | TCP | 메일 프로그램이 메일을 보낼 때(처음부터 TLS) | [그 밖의 프로토콜](../part5-application/06-other-protocols) |
| 587 | SMTP 제출(submission) | TCP | 메일 프로그램이 메일을 보낼 때(STARTTLS로 암호화 전환) | [그 밖의 프로토콜](../part5-application/06-other-protocols) |
| 853 | DoT(DNS over TLS) | TCP | 암호화한 DNS | [프라이버시 기술](../part8-internet/04-privacy-tech) |
| 993 | IMAPS(IMAP over TLS) | TCP | 암호화한 IMAP | [그 밖의 프로토콜](../part5-application/06-other-protocols) |
| 995 | POP3S(POP3 over TLS) | TCP | 암호화한 POP3 | [그 밖의 프로토콜](../part5-application/06-other-protocols) |
| 1194 | OpenVPN | UDP, TCP | OpenVPN 기본 포트 | [VPN과 프록시](../part6-security/05-vpn-proxy) |
| 1433 | Microsoft SQL Server | TCP | MSSQL 데이터베이스 기본 포트 | [포트 번호](../part4-transport/01-ports) |
| 1521 | Oracle Database | TCP | Oracle 리스너 기본 포트 | [포트 번호](../part4-transport/01-ports) |
| 3306 | MySQL · MariaDB | TCP | MySQL 데이터베이스 기본 포트 | [포트 번호](../part4-transport/01-ports) |
| 3389 | RDP(Remote Desktop Protocol) | TCP, UDP | Windows 원격 데스크톱 | [방화벽](../part6-security/06-firewall) |
| 5432 | PostgreSQL | TCP | PostgreSQL 데이터베이스 기본 포트 | [포트 번호](../part4-transport/01-ports) |
| 5353 | mDNS(Multicast DNS) | UDP | 같은 네트워크 안에서 `이름.local` 찾기(프린터 · 스피커 등) | [UDP](../part4-transport/04-udp) |
| 6379 | Redis | TCP | Redis 기본 포트 | [포트 번호](../part4-transport/01-ports) |
| 8080 | HTTP 대체(관례) | TCP | 개발 서버 · 프록시 · 관리 화면이 흔히 쓰는 번호(IANA 등록 이름은 http-alt) | [내 PC에 웹 서버 띄우기](../part9-master/03-local-web-server) |
| 8443 | HTTPS 대체(관례) | TCP | 관리 화면 · 테스트용 HTTPS가 흔히 쓰는 번호 | [포트 번호](../part4-transport/01-ports) |
| 51820 | WireGuard(관례) | UDP | WireGuard VPN에서 흔히 쓰는 번호(IANA 공식 등록은 아님) | [VPN과 프록시](../part6-security/05-vpn-proxy) |

::: tip 3000, 5173, 8000은?
`3000`(Node.js 개발 서버), `5173`(Vite), `8000`(Python `http.server`) 같은 번호는 개발 도구가 기본값으로 쓰는 관례입니다. IANA에 그 용도로 등록된 번호는 아닙니다.
:::

## 내 PC에서 대기 중인 포트 확인하기

서버 프로그램은 특정 포트에서 연결을 **기다립니다**(LISTEN). 내 PC에서 어떤 포트가 열려 있는지 보는 방법입니다. 자세한 읽는 법은 [내 PC의 연결 보기](../part4-transport/05-netstat) 레슨에서 배웁니다.

```powershell
PS> Get-NetTCPConnection -State Listen | Sort-Object LocalPort | Select-Object LocalAddress, LocalPort, OwningProcess
```

```text
LocalAddress LocalPort OwningProcess
------------ --------- -------------
0.0.0.0            135          1088
0.0.0.0            445             4
127.0.0.1         8000         12345
...
```

위 출력은 예시이며 일부를 줄였습니다. `LocalAddress`가 `0.0.0.0`이면 모든 주소에서, `127.0.0.1`이면 내 PC 안에서만 접속을 받습니다. `OwningProcess`는 프로세스 ID이므로, 어떤 프로그램인지는 아래처럼 찾습니다.

```powershell
PS> Get-Process -Id 12345
```

| 하고 싶은 일 | Windows | macOS · Linux |
|---|---|---|
| 대기 중인 TCP 포트 | `Get-NetTCPConnection -State Listen` 또는 `netstat -an \| findstr LISTENING` | `ss -tln`(Linux) / `lsof -iTCP -sTCP:LISTEN -P`(macOS) |
| 열린 UDP 포트 | `Get-NetUDPEndpoint` | `ss -uln` |
| 포트와 프로그램 이름 함께 | `netstat -anb`(관리자) | `sudo ss -tlnp` / `sudo lsof -i -P` |
| 특정 포트를 쓰는 프로그램 | `Get-NetTCPConnection -LocalPort 8000` → `Get-Process -Id PID` | `lsof -i :8000` |
| 다른 컴퓨터의 포트에 연결되는지 | `Test-NetConnection 192.168.0.20 -Port 22` | `nc -vz 192.168.0.20 22` |

::: warning 남의 컴퓨터 포트를 훑지 않습니다
포트 스캔 도구로 내가 관리하지 않는 서버 · 네트워크의 포트를 훑는 것은 공격 준비로 오해받을 수 있고, 법적 문제가 될 수 있습니다. 실습은 **내 PC와 내 네트워크에서만** 합니다. 구체적인 법적 판단이 필요하면 전문가에게 확인합니다.
:::
