---
title: '방화벽: 들어오고 나가는 통신 거르기'
---

# 방화벽: 들어오고 나가는 통신 거르기

<LessonMeta level="고급" :minutes="35" prev="VPN의 터널링과 정방향 · 역방향 프록시의 차이를 배웠습니다." />

## 이번에 배울 것

- 방화벽이 무엇을 기준으로 통신을 거르는지: IP · 포트 · 프로토콜 · 방향 · 상태
- 상태 비저장(stateless)과 상태 저장(stateful) 방화벽의 차이
- 네트워크 방화벽 · 호스트 방화벽 · 웹 방화벽(WAF) · IDS/IPS
- 공유기의 NAT가 방화벽처럼 동작하는 이유
- Windows Defender 방화벽의 프로필과 규칙을 PowerShell로 조회하기
- 방화벽 때문에 접속이 안 될 때 확인하는 순서

## 먼저 알아 둘 것

- **포트 번호**와 **TCP 연결 상태**([Part 4](../part4-transport/01-ports))를 알고 있어야 합니다.
- 공유기의 **NAT**가 바깥에서 먼저 들어오는 연결을 받지 못한다는 것([Part 3](../part3-ip/03-private-nat))을 떠올려 둡니다.
- **인바운드**(inbound)는 바깥에서 내 쪽으로 들어오는 방향, **아웃바운드**(outbound)는 내 쪽에서 바깥으로 나가는 방향입니다. 기준은 "연결을 누가 먼저 시작했는가"입니다.

## 비유로 이해하기

방화벽은 **아파트 출입구의 경비실**입니다.

| 경비실 | 방화벽 |
|---|---|
| 출입 명단(입주민, 등록 택배 회사) | 규칙 목록(허용 · 차단할 IP · 포트) |
| 명단에 없으면 기본적으로 출입 금지 | 기본 동작(default action): 인바운드 차단 |
| 입주민이 부른 배달원은 들여보냄 | 내가 먼저 시작한 연결의 응답은 통과(상태 저장) |
| 몇 동 몇 호로 가는지 확인 | 목적지 포트 확인 |
| 규칙은 위에서부터 차례로 확인 | 규칙 우선순위 |

경비실이 소포 **안**의 내용물까지 열어 보지는 않듯이, 일반 방화벽은 주로 패킷의 **겉봉(헤더)** 을 봅니다. 내용물을 검사하는 것은 웹 방화벽이나 IPS 같은 다른 장비의 일입니다.

## 개념 설명

### 방화벽은 어디에 있나

```mermaid
flowchart LR
  inet["인터넷"] --> nfw["네트워크 방화벽<br/>회사 경계 · 공유기"]
  nfw --> waf["웹 방화벽 WAF<br/>웹 서버 앞"]
  waf --> web["웹 서버<br/>호스트 방화벽"]
  nfw --> pc["내 PC<br/>Windows Defender 방화벽"]
```

**방화벽**(firewall)은 미리 정한 규칙에 따라 통신을 **허용하거나 차단하는** 장치 또는 소프트웨어입니다. 그림처럼 여러 곳에 겹겹이 둡니다. 네트워크 경계(회사 인터넷 출입구, 집 공유기)에 있는 **네트워크 방화벽**은 그 안쪽 전체를 보호하고, 각 PC · 서버 안에서 도는 **호스트 방화벽**(Windows Defender 방화벽, Linux의 nftables · iptables 등)은 그 기기 하나를 보호합니다. 웹 서버 앞의 **웹 방화벽**(WAF, Web Application Firewall)은 HTTP 요청 내용까지 보고 SQL 인젝션 같은 공격을 막습니다.

한 겹이 뚫려도 다음 겹이 막아 주도록 여러 층을 두는 것을 **심층 방어**(defense in depth)라고 합니다.

| 종류 | 보는 계층 | 판단 기준 예 |
|---|---|---|
| 패킷 필터 방화벽 | 3 · 4계층 | 출발지 · 목적지 IP, 포트, 프로토콜 |
| 상태 저장 방화벽 | 3 · 4계층 + 연결 상태 | 위 기준 + "내가 시작한 연결의 응답인가" |
| 응용 계층 방화벽 · WAF | 7계층 | URL, HTTP 메서드, 요청 본문의 공격 패턴 |
| IDS · IPS | 여러 계층 | 알려진 공격 패턴(시그니처), 이상 행동. IDS는 탐지 · 알림, IPS는 차단까지 |
| 차세대 방화벽(NGFW) | 여러 계층 | 위 기능 + 앱 식별, 사용자 식별, TLS 검사 등을 한 장비에 묶은 제품군 |

### 규칙은 어떻게 생겼나

방화벽 규칙은 "이런 조건의 패킷은 이렇게 처리하라"를 한 줄씩 적은 목록입니다.

| 순서 | 방향 | 프로토콜 | 출발지 | 목적지 포트 | 동작 |
|---|---|---|---|---|---|
| 1 | 인바운드 | TCP | `192.168.0.0/24` | 3389 | 허용 |
| 2 | 인바운드 | TCP | 모든 곳 | 443 | 허용 |
| 3 | 인바운드 | 모두 | 모든 곳 | 모두 | **차단(기본 동작)** |

대부분의 방화벽은 위에서부터 차례로 조건을 비교해 **처음 맞는 규칙**을 적용합니다. 위 표에서 집 네트워크(`192.168.0.0/24`)에서 오는 원격 데스크톱(3389)과 누구나 접속하는 HTTPS(443)만 허용되고, 나머지 인바운드는 마지막 줄에서 모두 막힙니다. 이렇게 **필요한 것만 열고 나머지는 닫는** 방식을 **기본 거부**(default deny, 화이트리스트 방식)라고 하며, 보안에서 권장하는 원칙입니다.

::: info Windows 방화벽의 우선순위
Windows Defender 방화벽은 "위에서부터 처음 맞는 규칙"이 아니라, 맞는 규칙이 여럿이면 **명시적 차단 규칙이 허용 규칙보다 우선**하는 방식으로 동작하는 것으로 문서화되어 있습니다. 제품마다 우선순위 방식이 다르므로 사용하는 방화벽의 공식 문서를 확인합니다.
:::

### 상태 비저장과 상태 저장

```mermaid
sequenceDiagram
  participant P as 내 PC 192.168.0.10
  participant F as 상태 저장 방화벽
  participant S as 웹 서버 203.0.113.10
  P->>F: SYN 출발 포트 50000, 목적 443
  Note over F: 아웃바운드 허용, 연결 표에 기록
  F->>S: SYN
  S->>F: SYN-ACK 출발 443, 목적 50000
  Note over F: 연결 표와 일치, 응답이므로 통과
  F->>P: SYN-ACK
  S->>F: 아무도 요청 안 한 연결 시도
  Note over F: 연결 표에 없음, 인바운드 차단
```

**상태 비저장**(stateless) 방화벽은 패킷 하나하나를 독립적으로 봅니다. 그러면 내가 웹 서버에 접속할 때 돌아오는 응답(출발 포트 443 → 내 PC의 임시 포트 50000)을 통과시키려면 "인바운드, 출발 포트 443, 목적 포트 1024~65535 허용" 같은 넓은 규칙이 필요해지고, 공격자가 출발 포트를 443으로 꾸며 들어올 틈이 생깁니다.

**상태 저장**(stateful) 방화벽은 그림처럼 **연결 표**(connection table)를 유지합니다. 내 PC가 먼저 보낸 SYN을 기록해 두었다가, 그 연결에 해당하는 응답만 통과시키고 표에 없는 인바운드 시도는 막습니다. 그래서 "인바운드는 기본 차단, 아웃바운드는 기본 허용"만으로도 일반적인 웹 서핑이 문제없이 됩니다. Windows Defender 방화벽과 대부분의 공유기 · 기업 방화벽은 상태 저장 방식입니다. UDP처럼 연결 개념이 없는 프로토콜은 "최근에 나간 패킷의 응답"을 일정 시간 기억하는 방식으로 처리합니다.

### 공유기의 NAT도 방화벽 역할을 한다

집 공유기는 바깥에서 먼저 들어오는 연결을 어느 PC로 보내야 할지 모릅니다(NAT 표에 기록이 없음). 그래서 별도 설정이 없으면 들어오는 연결은 자연히 버려지고, 결과적으로 상태 저장 방화벽과 비슷한 보호 효과가 생깁니다. **포트 포워딩**(port forwarding)은 이 문을 일부러 열어 "바깥의 8080번으로 오는 것은 `192.168.0.10`의 80번으로 보내라"고 정하는 설정입니다. 포트를 열면 그 PC의 서비스가 인터넷 전체에 노출된다는 점을 기억해야 합니다.

다만 NAT는 보안 기능으로 설계된 것이 아니며, IPv6에서는 기기마다 공인 주소를 받으므로 NAT 없이 **방화벽 규칙**이 보호를 맡습니다.

### Windows Defender 방화벽: 프로필

Windows는 네트워크 종류에 따라 **프로필**을 나눠 다른 규칙을 적용합니다.

| 프로필 | 언제 쓰나 |
|---|---|
| 도메인(Domain) | 회사 Active Directory 도메인에 연결되었을 때 |
| 개인(Private) | 집 · 믿을 수 있는 네트워크로 지정했을 때 |
| 공용(Public) | 카페 · 공항 등 믿을 수 없는 네트워크. 가장 엄격 |

현재 프로필 설정을 조회합니다.

```powershell
PS> Get-NetFirewallProfile | Format-Table Name, Enabled, DefaultInboundAction, DefaultOutboundAction
```

```text
Name    Enabled DefaultInboundAction DefaultOutboundAction
----    ------- -------------------- ---------------------
Domain     True                Block                 Allow
Private    True        NotConfigured         NotConfigured
Public     True                Block                 Allow
```

`Enabled True`는 방화벽이 켜져 있다는 뜻입니다. `DefaultInboundAction Block`은 규칙에 없는 인바운드를 막고, `DefaultOutboundAction Allow`는 아웃바운드를 기본 허용한다는 뜻입니다. `NotConfigured`는 그 값을 따로 정하지 않아 Windows 기본값(일반적으로 인바운드 차단 · 아웃바운드 허용)을 따른다는 의미입니다. 지금 연결된 네트워크가 어느 프로필인지는 `Get-NetConnectionProfile`로 확인합니다.

```powershell
PS> Get-NetConnectionProfile | Format-List Name, InterfaceAlias, NetworkCategory
```

```text
Name            : HOME-WIFI
InterfaceAlias  : Wi-Fi
NetworkCategory : Private
```

네트워크 이름은 예시 값입니다. `NetworkCategory`가 `Public`이면 공용 프로필 규칙이 적용됩니다.

### Windows Defender 방화벽: 규칙 조회

켜져 있는 인바운드 허용 규칙을 몇 개만 봅니다.

```powershell
PS> Get-NetFirewallRule -Direction Inbound -Enabled True -Action Allow | Select-Object -First 3 | Format-Table DisplayName, Profile, Action
```

```text
DisplayName                          Profile Action
-----------                          ------- ------
Core Networking - IPv6 (IPv6-In)         Any  Allow
Core Networking - DHCP (DHCP-In)         Any  Allow
Remote Desktop - User Mode (TCP-In)  Private  Allow
```

규칙 이름과 개수는 PC마다 다르며 위 출력은 예시입니다. 규칙에 걸린 포트는 `Get-NetFirewallPortFilter`로 이어서 볼 수 있습니다.

```powershell
PS> Get-NetFirewallRule -DisplayName "Core Networking - DHCP (DHCP-In)" | Get-NetFirewallPortFilter | Format-List Protocol, LocalPort, RemotePort
```

```text
Protocol   : UDP
LocalPort  : 68
RemotePort : 67
```

DHCP 응답(서버 67 → 클라이언트 68)을 받기 위한 규칙임을 알 수 있습니다. GUI로는 `wf.msc`(고급 보안이 포함된 Windows Defender 방화벽)를 실행해 같은 내용을 볼 수 있습니다.

### 규칙을 추가해야 할 때

내 PC에 개발용 웹 서버(예: 포트 8080)를 띄우고 같은 집 네트워크의 휴대폰에서 접속하고 싶다면 인바운드 허용 규칙이 필요합니다. 아래는 **개인 프로필, 집 네트워크 대역에서만** 8080을 허용하는 예입니다. 이 레슨에서는 실행하지 않아도 되며, 실행하려면 관리자 권한 PowerShell이 필요합니다.

```powershell
PS> New-NetFirewallRule -DisplayName "Lab-Web-8080" -Direction Inbound -Protocol TCP -LocalPort 8080 -RemoteAddress 192.168.0.0/24 -Profile Private -Action Allow
```

::: warning 규칙을 추가했다면 반드시 정리합니다
방화벽 규칙은 PC를 다시 켜도 남아 있습니다. 실습이 끝나면 아래 명령으로 지웁니다(관리자 권한 필요). 이름을 정확히 맞춰야 하므로 처음부터 알아보기 쉬운 이름을 붙여 둡니다.

```powershell
PS> Get-NetFirewallRule -DisplayName "Lab-Web-8080"
PS> Remove-NetFirewallRule -DisplayName "Lab-Web-8080"
```

`-RemoteAddress`와 `-Profile`을 빼면 공용 Wi-Fi에서도 누구나 그 포트로 접속할 수 있게 되므로 범위를 좁게 잡습니다. 방화벽을 통째로 끄는 것(`Set-NetFirewallProfile -Enabled False`)은 문제 해결 방법으로 쓰지 않습니다. 회사 PC는 그룹 정책으로 관리되므로 규칙을 바꾸지 말고 IT 부서에 요청합니다.
:::

### 방화벽 때문인지 확인하는 순서

```mermaid
flowchart TD
  a["접속이 안 됨"] --> b["서버 프로그램이 포트를 열고 있나<br/>Get-NetTCPConnection -State Listen"]
  b --> c["같은 PC에서 접속되나<br/>Test-NetConnection 127.0.0.1 -Port"]
  c --> d["다른 PC에서 포트 확인<br/>Test-NetConnection 서버IP -Port"]
  d --> e["중간 방화벽 · 공유기 · 프로필 확인"]
```

그림처럼 아래에서부터 확인합니다. 서버 프로그램이 포트를 열고 있는지(`Listen`), 같은 PC 안에서는 접속되는지, 다른 PC에서 그 포트에 닿는지를 차례로 봅니다. 같은 PC에서는 되는데 다른 PC에서 안 되면 방화벽(호스트 또는 중간 장비)일 가능성이 큽니다.

```powershell
PS> Test-NetConnection 192.168.0.10 -Port 8080
```

```text
WARNING: TCP connect to (192.168.0.10 : 8080) failed

ComputerName           : 192.168.0.10
RemoteAddress          : 192.168.0.10
RemotePort             : 8080
InterfaceAlias         : Wi-Fi
SourceAddress          : 192.168.0.20
PingSucceeded          : True
TcpTestSucceeded       : False
```

`PingSucceeded True`인데 `TcpTestSucceeded False`라면, 기기에는 닿지만 해당 포트가 열려 있지 않거나 방화벽이 막고 있다는 뜻입니다. 방화벽이 ICMP도 막으면 ping 자체가 실패할 수 있으므로, ping 실패만으로 "기기가 꺼져 있다"고 단정하지 않습니다.

방화벽이 막을 때도 두 가지 방식이 있습니다. 조용히 버리는 **drop**은 상대가 응답을 못 받아 시간 초과까지 기다리고, 거부 응답(TCP RST나 ICMP)을 보내는 **reject**는 즉시 실패를 알 수 있습니다. 접속이 "바로 거부"되는지 "한참 기다리다 실패"하는지로 원인을 짐작할 수 있습니다.

## 자주 하는 오해

- **많이 하는 생각**: 방화벽이 있으면 바이러스도 막힌다.
  **실제로는**: 방화벽은 주로 IP · 포트 · 연결 상태를 보고 거릅니다. 허용된 HTTPS 통신으로 내려받은 악성 파일은 방화벽이 아니라 백신 · 다른 보안 장비가 막아야 합니다.
- **많이 하는 생각**: 접속이 안 되면 방화벽을 끄고 확인하면 된다.
  **실제로는**: 방화벽을 끄면 그동안 PC 전체가 노출됩니다. 필요한 포트만 좁은 범위로 허용하고, 확인 후 규칙을 지웁니다.
- **많이 하는 생각**: 아웃바운드는 막을 필요가 없다.
  **실제로는**: 집 PC는 대부분 아웃바운드를 기본 허용하지만, 회사 · 서버 환경에서는 악성 코드가 외부로 정보를 보내는 것을 막기 위해 아웃바운드도 제한하는 경우가 많습니다.
- **많이 하는 생각**: ping이 안 되면 그 기기는 꺼져 있다.
  **실제로는**: Windows 공용 프로필 등은 ICMP 에코 요청을 막는 경우가 있어, 기기가 켜져 있어도 ping이 실패할 수 있습니다.

## 직접 해 보기

**1. ⭐ 내 PC 프로필 확인하기**
`Get-NetFirewallProfile`과 `Get-NetConnectionProfile`로 방화벽이 켜져 있는지, 지금 네트워크가 어느 프로필인지 확인합니다.

::: details 정답 보기
세 프로필 모두 `Enabled True`인 것이 정상입니다. 집 Wi-Fi는 `Private`, 카페 Wi-Fi는 `Public`으로 되어 있는 것이 바람직합니다. 집 네트워크가 `Public`이면 보안상 문제는 없지만 같은 네트워크의 기기끼리 파일 공유 등이 안 될 수 있습니다.
:::

**2. ⭐ 켜진 인바운드 허용 규칙 세기**
켜져 있는 인바운드 허용 규칙이 몇 개인지 셉니다.

::: details 정답 보기
```powershell
PS> (Get-NetFirewallRule -Direction Inbound -Enabled True -Action Allow).Count
```
설치한 프로그램이 많을수록 늘어납니다. 프로그램을 처음 실행할 때 "Windows 보안 경고 · 액세스 허용" 창에서 허용을 누르면 규칙이 자동으로 추가됩니다.
:::

**3. ⭐⭐ 규칙의 포트 알아내기**
`Get-NetFirewallRule`로 이름에 `Remote Desktop`이 들어간 규칙을 찾고, 그 규칙의 로컬 포트를 알아냅니다.

::: details 정답 보기
```powershell
PS> Get-NetFirewallRule -DisplayName "*Remote Desktop*" | Get-NetFirewallPortFilter | Format-Table Protocol, LocalPort
```
TCP · UDP 3389가 나옵니다. Windows 표시 언어가 한국어면 규칙 이름이 `원격 데스크톱`으로 되어 있을 수 있으므로 `-DisplayName "*원격 데스크톱*"`으로 찾습니다. 규칙이 있어도 `Enabled`가 `False`면 적용되지 않습니다.
:::

**4. ⭐⭐ 상태 저장 동작 설명하기**
인바운드 기본 차단인 PC에서 웹 서핑이 되는 이유를 연결 표를 써서 설명합니다.

::: details 정답 보기
내 PC가 먼저 서버로 SYN을 보내면(아웃바운드, 허용) 방화벽이 그 연결(내 IP · 포트, 서버 IP · 포트)을 연결 표에 기록합니다. 서버의 응답 패킷은 인바운드지만 연결 표와 일치하므로 응답으로 판단해 통과시킵니다. 표에 없는 새 인바운드 연결 시도만 기본 동작에 따라 차단됩니다.
:::

**5. ⭐⭐⭐ 접속 실패 원인 좁히기**
같은 집 네트워크의 노트북(`192.168.0.20`)에서 내 PC(`192.168.0.10`)의 8080 개발 서버에 접속이 안 됩니다. 내 PC에서는 `http://localhost:8080`이 잘 열립니다. 원인 후보와 확인 순서를 적습니다.

::: details 정답 보기
(1) 서버가 `127.0.0.1`에만 바인딩되어 있을 수 있습니다. `Get-NetTCPConnection -LocalPort 8080 -State Listen`의 `LocalAddress`가 `127.0.0.1`이면 외부에서 접속할 수 없으므로 `0.0.0.0`(모든 주소)으로 열도록 서버 설정을 바꿉니다. (2) Windows 방화벽 인바운드 규칙이 없을 수 있습니다. 노트북에서 `Test-NetConnection 192.168.0.10 -Port 8080`이 `False`면 범위를 좁힌 허용 규칙을 추가하고, 실습 후 `Remove-NetFirewallRule`로 지웁니다. (3) 네트워크 프로필이 `Public`이라 개인 프로필 규칙이 적용되지 않을 수 있습니다. (4) 공유기의 기기 간 격리(AP isolation, 게스트 Wi-Fi) 설정일 수도 있습니다.
:::

## 확인 퀴즈

**1.** 상태 저장 방화벽이 상태 비저장 방화벽보다 안전한 이유는 무엇입니까?

::: details 정답 보기
연결 표로 "내가 시작한 연결의 응답"만 골라 통과시키므로, 응답을 받기 위해 넓은 인바운드 포트 범위를 열어 둘 필요가 없기 때문입니다.
:::

**2.** Windows 방화벽의 세 가지 프로필은 무엇이며, 카페 Wi-Fi에는 어느 프로필이 알맞습니까?

::: details 정답 보기
도메인 · 개인 · 공용이며, 카페 Wi-Fi에는 공용(Public)이 알맞습니다.
:::

**3.** 일반 방화벽과 WAF의 차이는 무엇입니까?

::: details 정답 보기
일반 방화벽은 주로 IP · 포트 · 연결 상태(3 · 4계층)를 보고, WAF는 HTTP 요청 내용(7계층)을 보고 웹 공격을 막습니다.
:::

**4.** `New-NetFirewallRule`로 만든 실습 규칙을 지우는 명령은 무엇입니까?

::: details 정답 보기
`Remove-NetFirewallRule -DisplayName "규칙 이름"`(관리자 권한 필요)입니다.
:::

## 정리

- 방화벽은 IP · 포트 · 프로토콜 · 방향 · 연결 상태를 기준으로 통신을 허용하거나 차단합니다.
- 기본 거부(필요한 것만 열기)가 원칙이며, 상태 저장 방화벽은 내가 시작한 연결의 응답만 통과시킵니다.
- 네트워크 방화벽 · 호스트 방화벽 · WAF · IDS/IPS를 겹겹이 두는 것이 심층 방어입니다.
- 공유기의 NAT는 부수적으로 인바운드를 막아 주지만 보안 기능으로 설계된 것은 아닙니다.
- `Get-NetFirewallProfile`, `Get-NetFirewallRule`, `Test-NetConnection`으로 상태를 조회하고, 규칙을 추가했다면 반드시 지웁니다.

## 다음 단계

Part 6에서 배운 TLS 핸드셰이크, SNI, TCP 연결을 이제 눈으로 직접 볼 차례입니다. [Part 7. 패킷 분석: Wireshark](../part7-wireshark/)로 넘어갑니다.
