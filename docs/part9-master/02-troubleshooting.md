---
title: '"인터넷이 안 돼요" 단계별 진단'
---

# "인터넷이 안 돼요" 단계별 진단

<LessonMeta level="마스터" :minutes="50" prev="URL 입력부터 화면 표시까지 DNS · TCP · TLS · HTTP 흐름을 계층별로 엮고, curl.exe로 단계별 시간을 재 봤습니다." />

## 이번에 배울 것

- "인터넷이 안 돼요"를 **아래 계층부터** 좁혀 가는 진단 순서
- 단계마다 쓰는 명령과 정상 · 비정상 출력 읽기: `Get-NetAdapter`, `ipconfig`, `ping`, `nslookup`, `curl.exe`, `Test-NetConnection`
- APIPA 주소(`169.254.x.x`)가 뜻하는 것
- `ipconfig /flushdns`를 언제, 왜 쓰는지
- 증상 → 원인 후보 표로 빠르게 짐작하기

## 먼저 알아 둘 것

- [앞 레슨](./01-url-to-screen)의 전체 흐름(DNS → TCP → TLS → HTTP)과 그 아래의 링크 · IP 계층을 머릿속에 그릴 수 있어야 합니다.
- [공유기가 하는 일: DHCP · 게이트웨이 · NAT](../part3-ip/04-dhcp-router), [ICMP와 ping · tracert](../part3-ip/06-icmp-ping-tracert), [DNS 레코드와 nslookup](../part5-application/02-dns-records)을 다시 보면 좋습니다.
- 이 레슨의 명령은 대부분 **읽기 전용**입니다. 설정을 바꾸는 명령에는 경고를 붙였습니다.

## 비유로 이해하기

집에 물이 안 나올 때 수리 기사는 **수도꼭지부터 거꾸로** 확인합니다. 꼭지가 잠겼나? → 집 안 밸브는? → 계량기는? → 동네 전체가 단수인가? 처음부터 동네 수도관을 파헤치지 않습니다.

네트워크 진단도 같습니다. 랜선 · Wi-Fi(꼭지) → 내 PC의 IP 설정(집 안 밸브) → 공유기(계량기) → 인터넷(동네 수도관) → DNS(주소록) → 그 사이트(특정 가게) 순서로, **가까운 것부터 하나씩** 확인합니다. 한 단계가 정상이면 그 아래는 모두 정상이라는 뜻이므로, 다음 단계로 올라갑니다.

## 개념 설명

### 진단 순서 한눈에 보기

```mermaid
flowchart TD
  s1["1 링크<br/>케이블 · Wi-Fi 연결됨?"] -->|"예"| s2["2 IP 설정<br/>ipconfig 주소 정상?"]
  s2 -->|"예"| s3["3 게이트웨이<br/>ping 192.168.0.1"]
  s3 -->|"예"| s4["4 인터넷 IP<br/>ping 1.1.1.1"]
  s4 -->|"예"| s5["5 DNS<br/>nslookup example.com"]
  s5 -->|"예"| s6["6 서비스<br/>curl.exe · Test-NetConnection"]
  s1 -->|"아니오"| f1["케이블 · Wi-Fi · 어댑터"]
  s2 -->|"아니오"| f2["DHCP · 공유기"]
  s3 -->|"아니오"| f3["공유기 · 같은 망 문제"]
  s4 -->|"아니오"| f4["공유기 바깥 · ISP"]
  s5 -->|"아니오"| f5["DNS 서버 · 캐시"]
  s6 -->|"아니오"| f6["그 서버 · 포트 · 방화벽"]
```

아래에서 위로 여섯 단계를 확인합니다. **처음으로 "아니오"가 나온 단계**가 문제 지점입니다. 이 순서는 계층 모델 그대로입니다. 1은 물리 · 링크, 2~4는 네트워크, 5~6은 응용 계층입니다.

| 단계 | 질문 | 명령 | 계층 |
|---|---|---|---|
| 1 | 선 · 전파가 연결되었나 | `Get-NetAdapter`, 작업 표시줄 아이콘 | 물리 · 링크 |
| 2 | IP 주소를 제대로 받았나 | `ipconfig` | 네트워크 |
| 3 | 공유기까지 가나 | `ping 192.168.0.1` | 네트워크 |
| 4 | 인터넷까지 가나 | `ping 1.1.1.1` | 네트워크 |
| 5 | 이름이 풀리나 | `nslookup example.com` | 응용(DNS) |
| 6 | 그 서비스에 연결되나 | `curl.exe -I`, `Test-NetConnection` | 전송 · 응용 |

### 1단계: 링크 확인

```powershell
PS> Get-NetAdapter
```

```text
Name        InterfaceDescription                  ifIndex Status       MacAddress          LinkSpeed
----        --------------------                  ------- ------       ----------          ---------
Wi-Fi       Intel(R) Wi-Fi 6 AX201 160MHz              12 Up           00-11-22-33-44-55   866.7 Mbps
이더넷      Realtek PCIe GbE Family Controller          7 Disconnected 00-11-22-33-44-66   0 bps
```

`Status`가 `Up`인 어댑터가 실제로 쓰고 있는 연결입니다. `Disconnected`는 케이블이 빠졌거나 Wi-Fi에 연결되지 않은 상태, `Disabled`는 어댑터가 꺼진 상태입니다. Wi-Fi라면 신호 세기와 연결된 SSID도 확인합니다(`netsh wlan show interfaces`). 출력의 MAC 주소는 예시 값입니다.

이 단계에서 문제가 있으면 케이블 재연결, Wi-Fi 재연결, 비행기 모드 해제부터 합니다.

### 2단계: IP 설정 확인

```powershell
PS> ipconfig
```

정상일 때:

```text
무선 LAN 어댑터 Wi-Fi:

   연결별 DNS 접미사. . . . :
   링크-로컬 IPv6 주소 . . . . : fe80::1a2b:3c4d:5e6f:7a8b%12
   IPv4 주소 . . . . . . . . . : 192.168.0.10
   서브넷 마스크 . . . . . . . : 255.255.255.0
   기본 게이트웨이 . . . . . . : 192.168.0.1
```

문제가 있을 때:

```text
무선 LAN 어댑터 Wi-Fi:

   연결별 DNS 접미사. . . . :
   링크-로컬 IPv6 주소 . . . . : fe80::1a2b:3c4d:5e6f:7a8b%12
   자동 구성 IPv4 주소 . . . . : 169.254.23.45
   서브넷 마스크 . . . . . . . : 255.255.0.0
   기본 게이트웨이 . . . . . . :
```

`169.254.x.x`는 **APIPA**(Automatic Private IP Addressing) 주소입니다. PC가 DHCP 서버(보통 공유기)에게 주소를 달라고 했는데 **답을 못 받아서** 스스로 붙인 임시 주소입니다. 기본 게이트웨이도 비어 있으므로 인터넷에 나갈 수 없습니다.

APIPA가 보이면 원인은 링크 계층과 DHCP 사이에 있습니다.

- Wi-Fi 비밀번호가 틀렸거나 연결이 불안정함
- 공유기의 DHCP 기능이 꺼졌거나 공유기가 멈춤
- 공유기가 나눠 줄 주소가 바닥남(연결된 기기가 너무 많음)

그 밖에 `IPv4 주소`가 공유기 대역과 전혀 다르거나(예: 공유기 `192.168.0.1`인데 내 주소 `10.0.0.5`), 수동으로 넣은 고정 IP가 남아 있는 경우도 이 단계에서 찾습니다. 자세한 설정은 `ipconfig /all`로 봅니다.

::: warning 주소를 다시 받는 명령
`ipconfig /release` 후 `ipconfig /renew`는 주소를 반납하고 다시 받습니다. `/release`를 실행하면 그 순간 연결이 끊기므로, 원격 접속 중인 PC에서는 실행하지 않습니다. 보통은 `ipconfig /renew`만 실행해도 DHCP 요청을 다시 보냅니다. 되돌리는 방법은 `ipconfig /renew`를 실행하거나 Wi-Fi를 껐다 켜는 것입니다.
:::

### 3단계: 게이트웨이까지

```powershell
PS> ping 192.168.0.1 -n 2
```

```text
Ping 192.168.0.1 32바이트 데이터 사용:
192.168.0.1의 응답: 바이트=32 시간=2ms TTL=64
192.168.0.1의 응답: 바이트=32 시간=3ms TTL=64
```

`ipconfig`의 기본 게이트웨이 주소로 `ping`합니다. 응답이 오면 내 PC → 공유기 구간(같은 네트워크 안)은 정상입니다. 시간이 수 ms보다 훨씬 크거나 들쭉날쭉하면 Wi-Fi 신호 · 간섭을 의심합니다.

`요청 시간이 만료되었습니다.`가 나오면 공유기가 멈췄거나, Wi-Fi가 다른 공유기(예: 이웃 · 게스트 네트워크)에 붙었을 수 있습니다. 일부 공유기는 `ping`에 응답하지 않도록 설정되어 있으니, 그때는 브라우저로 공유기 관리 화면이 열리는지로 대신 확인합니다.

### 4단계: 인터넷 IP까지

```powershell
PS> ping 1.1.1.1 -n 2
```

```text
Ping 1.1.1.1 32바이트 데이터 사용:
1.1.1.1의 응답: 바이트=32 시간=6ms TTL=57
1.1.1.1의 응답: 바이트=32 시간=5ms TTL=57
```

**이름이 아닌 IP 주소**로 인터넷 쪽 공개 서버에 `ping`합니다. DNS를 거치지 않으므로, 이 단계가 되면 "인터넷 연결 자체는 된다"는 뜻입니다. 3단계는 되는데 4단계가 안 되면 공유기 바깥(공유기의 WAN 연결, ISP 회선)의 문제입니다. `tracert -d 1.1.1.1`로 몇 번째 홉에서 멈추는지 보면 공유기에서 멈추는지, ISP 안에서 멈추는지 구분할 수 있습니다.

회사망처럼 ICMP를 막아 둔 환경에서는 `ping`이 안 돼도 인터넷은 될 수 있습니다. 이때는 6단계의 `Test-NetConnection 1.1.1.1 -Port 443`으로 대신 확인합니다.

### 5단계: DNS

```powershell
PS> nslookup example.com
```

정상일 때:

```text
서버:    UnKnown
Address:  192.168.0.1

권한 없는 응답:
이름:    example.com
Addresses:  198.51.100.20
```

문제가 있을 때:

```text
DNS request timed out.
    timeout was 2 seconds.
서버:    UnKnown
Address:  192.168.0.1

DNS request timed out.
    timeout was 2 seconds.
*** UnKnown에 대한 요청이 만료되었습니다.
```

4단계(`ping 1.1.1.1`)는 되는데 5단계가 안 되면 **DNS 문제**입니다. 브라우저에서는 "사이트에 연결할 수 없음", "DNS_PROBE_FINISHED" 같은 메시지로 나타납니다. 다른 리졸버에 직접 물어서 비교합니다.

```powershell
PS> nslookup example.com 1.1.1.1
```

다른 리졸버에서는 답이 나온다면, 지금 쓰는 DNS 서버(공유기 · 수동 설정 값)가 문제입니다. 특정 이름만 `Non-existent domain`이 나온다면 이름 오타, 그 도메인 쪽 설정 문제, 또는 [Part 8-3](../part8-internet/03-blocking-mechanisms)에서 본 DNS 단계 개입 가능성을 차례로 생각합니다.

### ipconfig /flushdns는 언제 쓰나

Windows는 DNS 답을 TTL 동안 캐시에 보관합니다. 사이트의 IP가 바뀌었는데 내 PC가 **옛 답을 들고 있으면** 나만 접속이 안 될 수 있습니다. 이때 캐시를 비웁니다.

```powershell
PS> ipconfig /flushdns
```

```text
Windows IP 구성

DNS 확인자 캐시를 플러시했습니다.
```

- 캐시를 비우는 것뿐이라 위험하지 않습니다. 다음 조회 때 다시 채워집니다. 같은 일을 하는 PowerShell 명령은 `Clear-DnsClientCache`입니다.
- 환경에 따라 관리자 권한 PowerShell이 필요할 수 있습니다.
- **브라우저는 자기 DNS 캐시를 따로** 가지므로, OS 캐시를 비워도 브라우저를 다시 시작해야 반영될 수 있습니다.
- `hosts` 파일(`C:\Windows\System32\drivers\etc\hosts`)에 적힌 이름은 캐시와 상관없이 우선 적용됩니다. 특정 사이트만 엉뚱한 곳으로 간다면 이 파일도 확인합니다(내용 보기만 하고, 고칠 때는 백업 후 관리자 권한으로).

### 6단계: 그 서비스에 연결되나

이름도 풀리는데 특정 사이트 · 프로그램만 안 되면, 그 서버의 포트까지 연결되는지 봅니다.

```powershell
PS> Test-NetConnection example.com -Port 443
```

```text
ComputerName     : example.com
RemoteAddress    : 198.51.100.20
RemotePort       : 443
InterfaceAlias   : Wi-Fi
SourceAddress    : 192.168.0.10
TcpTestSucceeded : True
```

`TcpTestSucceeded : True`면 TCP 3-way handshake까지 성공한 것입니다. 실패하면 이렇게 나옵니다.

```text
WARNING: TCP connect to (198.51.100.20 : 8443) failed

ComputerName           : example.com
RemoteAddress          : 198.51.100.20
RemotePort             : 8443
InterfaceAlias         : Wi-Fi
SourceAddress          : 192.168.0.10
PingSucceeded          : True
PingReplyDetails (RTT) : 27 ms
TcpTestSucceeded       : False
```

`PingSucceeded`는 `True`인데 `TcpTestSucceeded`가 `False`면 서버까지 길은 있지만 **그 포트**가 닫혀 있거나 방화벽이 막는 것입니다. 경고 문구는 Windows 언어 설정에 따라 다르게 나올 수 있습니다.

TCP까지 되면 HTTP 응답을 봅니다.

```powershell
PS> curl.exe -sI https://example.com/
```

```text
HTTP/1.1 200 OK
Content-Type: text/html; charset=utf-8
...
```

응답 코드가 `5xx`면 서버 쪽 문제, `403`이면 권한 문제, 인증서 오류(`curl: (60)` 등)면 시계가 틀렸거나 회사 프록시 · 보안 프로그램이 TLS를 가로채는 경우를 의심합니다.

### 증상 → 원인 후보 표

| 증상 | 처음 실패한 단계 | 원인 후보 |
|---|---|---|
| 어댑터 `Disconnected`, Wi-Fi 아이콘에 X | 1 | 케이블, Wi-Fi 연결 · 비밀번호, 비행기 모드, 어댑터 꺼짐 |
| `169.254.x.x` 주소, 게이트웨이 없음 | 2 | DHCP 응답 없음: 공유기 멈춤, Wi-Fi 인증 실패, 주소 고갈 |
| 게이트웨이 `ping` 시간 초과 | 3 | 공유기 멈춤, 다른 네트워크에 연결, 공유기 `ping` 차단 설정 |
| 게이트웨이는 되고 `1.1.1.1`은 안 됨 | 4 | 공유기 WAN 연결, ISP 장애, 회선 · 모뎀 |
| IP로는 되고 이름으로는 안 됨 | 5 | DNS 서버 장애, 잘못된 수동 DNS 설정, 옛 캐시, `hosts` 파일 |
| 특정 사이트만 안 됨, 다른 사이트는 됨 | 6 | 그 서버 장애, 그 포트 차단, 인증서 문제, 옛 DNS 캐시 |
| 되긴 되는데 느림 | 3~6 중 시간 큰 곳 | Wi-Fi 간섭, 회선 혼잡, DNS 지연, 서버 지연(`curl.exe -w`로 구분) |
| 회사에서만 특정 사이트가 안 됨 | 6 | 회사 프록시 · 방화벽 정책 → 담당 부서에 문의 |

### 한 번에 확인하는 순서 모음

진단을 시작할 때 아래 명령을 차례로 실행하고, **처음 실패한 줄**을 찾습니다. 게이트웨이 주소는 `ipconfig` 결과의 값으로 바꿉니다.

```powershell
PS> Get-NetAdapter | Where-Object Status -eq 'Up'
PS> ipconfig
PS> ping 192.168.0.1 -n 2
PS> ping 1.1.1.1 -n 2
PS> nslookup example.com
PS> curl.exe -sI https://example.com/
```

결과를 남에게 보여 주며 도움을 청할 때는 공인 IP · MAC 주소 · 컴퓨터 이름 · 사용자 이름을 지웁니다.

::: info macOS · Linux에서는
`ipconfig` 대신 `ip addr`(Linux) · `ifconfig`(macOS), `ping 192.168.0.1 -n 2` 대신 `ping -c 2 192.168.0.1`, `Test-NetConnection` 대신 `nc -vz example.com 443`을 씁니다. DNS 캐시 비우기는 운영체제 · 버전마다 명령이 다르므로 공식 문서를 확인합니다.
:::

## 자주 하는 오해

- **많이 하는 생각**: 인터넷이 안 되면 일단 재부팅하면 된다.
  **실제로는**: 재부팅으로 고쳐지기도 하지만 원인을 모르면 다시 생깁니다. 재부팅 전에 2~5단계 결과를 한 번 기록해 두면 같은 문제가 반복될 때 빨리 찾습니다.
- **많이 하는 생각**: `ping`이 안 되면 그 서버는 죽은 것이다.
  **실제로는**: 많은 서버 · 방화벽이 ICMP를 막습니다. `Test-NetConnection -Port 443`이나 `curl.exe`로 실제 서비스 포트를 확인해야 합니다.
- **많이 하는 생각**: `169.254`로 시작하는 주소도 일단 IP를 받은 것이다.
  **실제로는**: DHCP 응답을 못 받아 PC가 스스로 붙인 임시 주소라, 같은 링크의 다른 APIPA 기기와만 통신할 수 있고 인터넷에는 못 나갑니다.
- **많이 하는 생각**: `ipconfig /flushdns`는 인터넷 문제를 다 고친다.
  **실제로는**: DNS 캐시만 비웁니다. 링크 · IP · 게이트웨이 문제에는 효과가 없고, 옛 DNS 답 때문에 생긴 문제에만 효과가 있습니다.

## 직접 해 보기

**1. ⭐** 지금 내 PC에서 "한 번에 확인하는 순서 모음"의 명령을 차례로 실행하고, 각 단계가 정상인지 표시하세요.

::: details 정답 보기
인터넷이 되는 상태라면 여섯 단계 모두 정상으로 나옵니다. 정상 출력의 모양을 기억해 두는 것이 목적입니다. 문제가 생겼을 때 이 모양과 비교합니다.
:::

**2. ⭐** `ipconfig` 결과에 `자동 구성 IPv4 주소 . . . : 169.254.10.20`이 보입니다. 몇 단계 문제이고 원인 후보는 무엇인가요?

::: details 정답 보기
2단계(IP 설정) 문제입니다. DHCP 서버(공유기)의 응답을 받지 못했습니다. Wi-Fi 인증 실패, 공유기 멈춤, 공유기의 주소 고갈 등을 의심합니다.
:::

**3. ⭐⭐** 동료가 "`ping 1.1.1.1`은 되는데 사이트가 하나도 안 열려요"라고 합니다. 다음에 실행할 명령 두 개와 그 결과에 따른 판단을 적으세요.

::: details 정답 보기
`nslookup example.com`(기본 리졸버)과 `nslookup example.com 1.1.1.1`(다른 리졸버)을 실행합니다. 기본 리졸버만 실패하면 지금 쓰는 DNS 서버(공유기 · 수동 설정) 문제이고, 둘 다 실패하면 DNS 포트(UDP 53)가 막혔거나 보안 프로그램이 개입하는지 확인합니다. 둘 다 성공하면 브라우저 · 프록시 설정 쪽을 봅니다.
:::

**4. ⭐⭐** `Test-NetConnection` 결과가 `PingSucceeded : False`, `TcpTestSucceeded : True`입니다. 이 서버는 정상인가요?

::: details 정답 보기
서비스 포트로는 연결되므로 정상일 가능성이 높습니다. 서버나 중간 방화벽이 ICMP(`ping`)만 막아 둔 것입니다.
:::

**5. ⭐⭐⭐** 사내 웹 서버의 IP가 어제 바뀌었습니다. 다른 사람은 다 접속되는데 내 PC만 안 됩니다. `nslookup`은 새 IP를 보여 줍니다. 원인 후보와 확인 순서를 적으세요.

::: details 정답 보기
`nslookup`은 OS 캐시를 거치지 않고 DNS 서버에 직접 묻기 때문에 새 IP가 나옵니다. 하지만 OS · 브라우저 캐시에는 옛 IP가 남아 있을 수 있습니다. (1) `ipconfig /displaydns` 또는 `Get-DnsClientCache`로 캐시의 IP를 확인, (2) `hosts` 파일에 옛 IP가 적혀 있는지 확인, (3) `ipconfig /flushdns` 후 브라우저 재시작, (4) `Test-NetConnection 사내서버 -Port 443`의 `RemoteAddress`가 새 IP인지 확인합니다.
:::

## 확인 퀴즈

**1.** 진단을 아래 계층부터 하는 이유는 무엇인가요?

::: details 정답 보기
위 계층은 아래 계층이 정상이어야 동작하기 때문입니다. 아래 단계가 정상임을 확인하면 그 아래는 다시 볼 필요가 없어 범위를 빠르게 좁힐 수 있습니다.
:::

**2.** `ping 1.1.1.1`처럼 IP 주소로 `ping`하는 단계를 DNS 확인보다 먼저 하는 이유는 무엇인가요?

::: details 정답 보기
이름 대신 IP를 쓰면 DNS를 거치지 않으므로, "인터넷 연결 자체"와 "이름 풀이"를 분리해서 확인할 수 있기 때문입니다.
:::

**3.** APIPA 주소의 범위와 뜻은 무엇인가요?

::: details 정답 보기
`169.254.0.0/16` 범위이며, DHCP 서버의 응답을 받지 못한 PC가 스스로 붙인 임시 주소입니다.
:::

**4.** `ipconfig /flushdns`를 해도 브라우저에서 여전히 옛 사이트로 가는 이유로 무엇을 생각할 수 있나요?

::: details 정답 보기
브라우저의 자체 DNS 캐시, `hosts` 파일의 고정 항목, 브라우저 · CDN의 콘텐츠 캐시 등을 생각할 수 있습니다.
:::

## 정리

- 진단은 링크 → IP 설정 → 게이트웨이 → 인터넷 IP → DNS → 서비스 순서로, **처음 실패한 단계**를 찾는 작업입니다.
- `169.254.x.x`(APIPA)는 DHCP 응답을 못 받았다는 신호입니다.
- IP로는 되고 이름으로는 안 되면 DNS 문제입니다. 다른 리졸버와 비교합니다.
- `ping`이 막힌 환경에서는 `Test-NetConnection -Port`와 `curl.exe`로 서비스 포트를 확인합니다.
- `ipconfig /flushdns`는 OS DNS 캐시만 비우며, 브라우저 캐시와 `hosts` 파일은 따로 봐야 합니다.

## 다음 단계

이번에는 서버 쪽에서 통신을 봅니다. [내 PC에 웹 서버 띄워 통신 관찰하기](./03-local-web-server)로 넘어갑니다.
