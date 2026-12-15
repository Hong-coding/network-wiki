---
title: 주소창에 URL을 치면 일어나는 일 총정리
---

# 주소창에 URL을 치면 일어나는 일 총정리

<LessonMeta level="마스터" :minutes="50" prev="인터넷 측정 연구의 방식과, 측정 · 캡처 실습에서 지켜야 할 윤리 원칙을 배웠습니다." />

## 이번에 배울 것

- `https://www.example.com/news`를 입력하고 Enter를 누른 순간부터 화면이 뜰 때까지의 전체 흐름
- 각 단계가 어느 계층 · 어느 장비 · 어느 파트에서 배운 내용인지
- `curl.exe -v`와 `curl.exe -w`로 단계별 진행과 걸린 시간 확인하기
- Wireshark 캡처 한 번에서 DNS → TCP → TLS → HTTP 흐름 찾기
- "어디서 느린가"를 단계별 시간으로 판단하기

## 먼저 알아 둘 것

이 레슨은 거의 모든 파트를 다시 씁니다. 막히는 단계가 있으면 그 단계 옆에 적힌 레슨으로 돌아갑니다.

- [캡슐화](../part1-layers/04-encapsulation), [ARP](../part2-link/05-arp), [라우팅](../part3-ip/05-routing), [사설 IP와 NAT](../part3-ip/03-private-nat)
- [TCP 연결 맺기와 끊기](../part4-transport/02-tcp-handshake), [DNS](../part5-application/01-dns-flow), [HTTP 요청과 응답 읽기](../part5-application/03-http-basics)
- [TLS 핸드셰이크](../part6-security/03-tls-handshake), [Wireshark 필터](../part7-wireshark/02-filters)

## 비유로 이해하기

처음 가 보는 식당에 가서 밥을 먹는 과정과 비슷합니다.

1. 식당 **이름**만 알고 있으니 지도 앱에서 **주소**를 찾습니다. → DNS
2. 그 주소로 **길을 따라** 갑니다. 여러 교차로(라우터)를 지납니다. → IP · 라우팅
3. 식당 문을 열고 "들어가도 되나요?" "네, 들어오세요" 하고 자리에 앉습니다. → TCP 연결
4. 직원이 진짜 그 식당 직원인지 **사원증**을 확인하고, 둘만 아는 **암호**로 주문하기로 합니다. → TLS
5. "뉴스 정식 하나 주세요" 하고 주문하고, 음식을 받습니다. → HTTP 요청 · 응답
6. 음식이 나오면 반찬을 더 시키기도 합니다(이미지 · 스크립트 추가 요청). 다 먹으면 상을 차립니다. → 렌더링

## 개념 설명

### 전체 흐름 한눈에 보기

```mermaid
sequenceDiagram
  participant B as 브라우저
  participant R as DNS 리졸버
  participant S as 웹 서버
  Note over B: 0 URL 해석과 캐시 확인
  B->>R: 1 www.example.com A · AAAA 질의
  R-->>B: 198.51.100.20
  B->>S: 2 SYN
  S-->>B: SYN-ACK
  B->>S: ACK
  B->>S: 3 ClientHello (SNI www.example.com)
  S-->>B: ServerHello + 인증서
  B->>S: Finished (암호 통신 시작)
  B->>S: 4 GET /news (암호화됨)
  S-->>B: 200 OK + HTML
  Note over B: 5 HTML 해석, 추가 요청, 렌더링
```

크게 여섯 단계입니다. 아래에서 단계마다 **무엇을 하는지 → 어느 계층인지 → 내 PC에서 확인하는 법**을 봅니다.

| 단계 | 하는 일 | 계층 | 배운 곳 |
|---|---|---|---|
| 0 | URL 해석, 캐시 · HSTS 확인 | 응용(브라우저 내부) | Part 5-3 |
| 1 | 이름 → IP | 응용(DNS), UDP | Part 5-1 · 5-2 |
| 2 | TCP 연결 | 전송 | Part 4-2 |
| 3 | TLS 핸드셰이크 | TCP 위(TLS) | Part 6-3 · 6-4 |
| 4 | HTTP 요청 · 응답 | 응용(HTTP) | Part 5-3 · 5-4 |
| 5 | 렌더링 · 추가 요청 | 브라우저 | 이 레슨 |

모든 단계의 패킷은 아래 계층을 거쳐 실제로 전달됩니다. 그 이야기는 "모든 단계 아래에서 일어나는 일"에서 따로 봅니다.

### 0단계: URL 해석과 캐시 확인

```text
https://www.example.com:443/news?page=2#top
└─┬─┘   └──────┬──────┘ └┬┘└─┬─┘└──┬─┘└┬─┘
스킴       호스트        포트 경로  쿼리  조각
```

브라우저는 먼저 입력을 해석합니다. 스킴이 `https`이므로 포트는 생략되어도 443입니다. `#top`(조각, fragment)은 서버로 보내지 않고 브라우저가 페이지 안 위치를 찾는 데만 씁니다.

그다음 **보낼 필요가 있는지**부터 확인합니다.

- 같은 페이지가 브라우저 캐시에 있고 아직 유효하면 네트워크를 쓰지 않습니다.
- 사이트가 HSTS(HTTP Strict Transport Security)를 설정해 두었다면 `http://`로 입력해도 브라우저가 처음부터 `https://`로 바꿉니다.
- 같은 서버와 이미 열어 둔 연결이 있으면 1~3단계를 건너뛰고 그 연결을 다시 씁니다.

### 1단계: DNS 조회

```mermaid
flowchart LR
  b["브라우저 캐시"] -->|"없으면"| os["OS DNS 캐시"]
  os -->|"없으면"| r["리졸버<br/>(공유기 · ISP · 공개 DNS)"]
  r -->|"없으면"| root["루트 → .com → example.com<br/>권한 서버"]
```

이름을 IP로 바꿉니다. 브라우저 캐시 → OS 캐시 → 리졸버 순서로 찾고, 리졸버에도 없으면 리졸버가 루트 서버부터 차례로 물어 답을 얻습니다(Part 5-1). 요즘 브라우저는 A(IPv4)와 AAAA(IPv6)를 함께 묻고, 둘 다 있으면 IPv6를 조금 먼저 시도하는 방식(Happy Eyeballs)을 쓰는 경우가 많습니다. CDN을 쓰는 사이트라면 이 단계에서 가까운 엣지 IP를 받습니다([Part 8-2](../part8-internet/02-cdn)).

```powershell
PS> Resolve-DnsName www.example.com -Type A
```

```text
Name                           Type   TTL   Section    IPAddress
----                           ----   ---   -------    ---------
www.example.com                A      300   Answer     198.51.100.20
```

OS 캐시에 무엇이 들어 있는지는 `ipconfig /displaydns`나 `Get-DnsClientCache`로 볼 수 있습니다.

### 2단계: TCP 연결

받은 IP의 443번 포트로 TCP 3-way handshake를 합니다(SYN → SYN-ACK → ACK). 이때 내 PC는 49152번 이상의 **임시 포트**(ephemeral port) 하나를 골라 출발지 포트로 씁니다(Part 4-1). 이 단계가 끝나면 양쪽이 순서 번호를 맞춘 상태가 되고, 이후 데이터는 이 연결 위로 오갑니다.

HTTP/3를 쓰는 사이트라면 TCP 대신 UDP 위의 QUIC으로 연결하고, 2 · 3단계가 하나로 합쳐집니다. 이 레슨은 가장 흔한 HTTP/1.1 · HTTP/2 over TCP를 기준으로 설명합니다.

### 3단계: TLS 핸드셰이크

TLS 1.3 기준으로 ClientHello → ServerHello · 인증서 → Finished가 한 번 왕복(1-RTT)으로 끝납니다(Part 6-3).

- ClientHello의 **SNI**에 `www.example.com`이 평문으로 들어갑니다(Part 6-4). ECH를 쓰면 가려집니다([Part 8-4](../part8-internet/04-privacy-tech)).
- 브라우저는 받은 인증서가 `www.example.com`용인지, 믿을 수 있는 CA가 서명했는지, 만료되지 않았는지 확인합니다(Part 6-2).
- ALPN 확장으로 HTTP/1.1과 HTTP/2 중 무엇을 쓸지도 이때 정합니다.

### 4단계: HTTP 요청과 응답

암호화된 연결 위로 요청을 보냅니다.

```text
GET /news?page=2 HTTP/1.1
Host: www.example.com
User-Agent: Mozilla/5.0 ...
Accept: text/html
Cookie: session=...
```

서버는 상태 코드 · 헤더 · 본문(HTML)으로 답합니다(Part 5-3 · 5-4). `301` · `302`면 `Location` 헤더의 주소로 처음부터 다시 갈 수 있고, `304 Not Modified`면 캐시에 있는 것을 그대로 씁니다. 쿠키로 로그인 상태를 이어 갑니다(Part 5-5).

### 5단계: 렌더링과 추가 요청

```mermaid
flowchart LR
  html["HTML 받음"] --> parse["HTML 해석<br/>DOM 만들기"]
  parse --> sub["CSS · JS · 이미지<br/>추가 요청"]
  sub --> layout["배치 계산"]
  layout --> paint["화면에 그리기"]
  sub -->|"다른 도메인이면<br/>1단계부터 다시"| dns2["DNS · TCP · TLS"]
```

브라우저는 HTML을 해석하며 필요한 CSS · JavaScript · 이미지를 발견할 때마다 추가로 요청합니다. 같은 서버면 열어 둔 연결을 다시 쓰고(HTTP/2는 한 연결에서 여러 요청을 동시에 보냄), **다른 도메인**(CDN, 광고, 글꼴 서버 등)이면 그 도메인에 대해 1~4단계를 새로 합니다. 페이지 하나에 수십~수백 개 요청이 일어나는 이유입니다. 브라우저 개발자 도구(F12)의 네트워크 탭에서 이 목록을 볼 수 있습니다.

### 모든 단계 아래에서 일어나는 일

```mermaid
flowchart TB
  app["HTTP · TLS 데이터"] --> tcp["TCP 헤더 추가<br/>포트 54673 → 443"]
  tcp --> ip["IP 헤더 추가<br/>192.168.0.10 → 198.51.100.20"]
  ip --> eth["이더넷 · Wi-Fi 헤더<br/>목적지 MAC = 공유기"]
  eth --> rt["공유기 NAT<br/>출발지 → 공인 IP"]
  rt --> isp["ISP · IX · 여러 AS<br/>BGP 경로 따라 전달"]
  isp --> srv["서버에서 헤더를 거꾸로 벗김"]
```

위 1~5단계의 메시지는 모두 이런 캡슐화를 거칩니다(Part 1-4).

- 목적지 IP가 내 네트워크 밖이므로, 내 PC는 **기본 게이트웨이(공유기)의 MAC 주소**로 프레임을 보냅니다. 그 MAC은 ARP로 미리 알아 둡니다(Part 2-5).
- 공유기는 NAT로 출발지 사설 IP · 포트를 공인 IP · 포트로 바꿔 내보냅니다(Part 3-3).
- 그 뒤로는 여러 ISP · AS의 라우터가 BGP로 정한 경로를 따라 패킷을 넘깁니다([Part 8-1](../part8-internet/01-isp-as-bgp)). 라우터를 지날 때마다 IP 헤더의 TTL이 1씩 줄고, 링크 계층 헤더는 구간마다 새로 붙습니다.

### 내 PC에서 확인하기 1: curl.exe -v로 단계 따라가기

```powershell
PS> curl.exe -v -s -o NUL https://example.com/
```

```text
* Host example.com:443 was resolved.
* IPv4: 198.51.100.20
*   Trying 198.51.100.20:443...
* ALPN: curl offers http/1.1
* ALPN: server accepted http/1.1
* Established connection to example.com (198.51.100.20 port 443) from 192.168.0.10 port 54673
> GET / HTTP/1.1
> Host: example.com
> User-Agent: curl/8.x
> Accept: */*
>
< HTTP/1.1 200 OK
< Content-Type: text/html; charset=utf-8
...
```

`-o NUL`은 본문을 버리라는 뜻이고, `-v`의 진행 정보는 화면에 나옵니다. 줄 머리 기호로 단계를 구분합니다(출력 일부를 줄이고 주소를 예시 값으로 바꿨으며, curl 버전에 따라 문구가 다릅니다).

| 줄 | 단계 |
|---|---|
| `was resolved`, `IPv4:` | 1 DNS |
| `Trying ...`, `Established connection` | 2 TCP |
| `ALPN`, `schannel` 관련 줄 | 3 TLS |
| `>` 로 시작 | 4 보낸 요청 |
| `<` 로 시작 | 4 받은 응답 |

PowerShell에서 `curl.exe -v`의 진행 정보는 표준 오류로 나오므로 `2>&1`로 묶으면 빨간 오류처럼 보일 수 있습니다. 실패가 아니니 그대로 둡니다.

### 내 PC에서 확인하기 2: 단계별 시간 재기

`-w` 옵션으로 각 단계가 **끝난 시각**(요청 시작부터 누적 초)을 출력합니다.

```powershell
PS> curl.exe -s -o NUL -w "dns=%{time_namelookup} tcp=%{time_connect} tls=%{time_appconnect} ttfb=%{time_starttransfer} total=%{time_total} code=%{http_code}`n" https://example.com/
```

```text
dns=0.011231 tcp=0.038378 tls=0.097803 ttfb=0.135723 total=0.135852 code=200
```

값은 누적이므로 빼서 단계별 시간을 구합니다.

| 단계 | 계산 | 결과 |
|---|---|---|
| DNS | `dns` | 약 11ms |
| TCP | `tcp - dns` | 약 27ms (서버까지 1 RTT) |
| TLS | `tls - tcp` | 약 59ms |
| 서버 처리 + 첫 바이트 | `ttfb - tls` | 약 38ms |
| 본문 전송 | `total - ttfb` | 거의 0 (작은 페이지) |

TCP 단계 시간은 대략 서버까지의 왕복 시간(RTT)과 같습니다. **어느 칸이 유난히 큰지**가 진단의 단서입니다. DNS가 크면 리졸버 문제, TCP가 크면 거리 · 경로 문제, `ttfb - tls`가 크면 서버가 느린 것입니다. PowerShell에서 줄바꿈은 `` `n ``(백틱 n)으로 씁니다.

### 내 PC에서 확인하기 3: Wireshark 한 번에 모두 보기

Wireshark로 캡처를 시작한 뒤 `curl.exe -s -o NUL https://example.com/`을 실행하고 표시 필터를 이렇게 둡니다.

```text
dns.qry.name contains "example.com" || (ip.addr == 198.51.100.20 && (tcp.flags.syn == 1 || tls.handshake || http))
```

`198.51.100.20` 자리에는 `curl.exe -v`에서 본 실제 IP를 넣습니다. DNS 질의 · 응답 → SYN · SYN-ACK → Client Hello · Server Hello가 순서대로 보입니다. HTTP 내용은 암호화되어 `Application Data`로만 보입니다. 캡처는 내 PC에서만 합니다.

## 자주 하는 오해

- **많이 하는 생각**: URL을 칠 때마다 DNS 조회가 일어난다.
  **실제로는**: 브라우저 · OS 캐시에 유효한 답이 있으면 조회하지 않습니다. TTL이 지나야 다시 묻습니다.
- **많이 하는 생각**: 페이지 하나는 요청 하나다.
  **실제로는**: HTML 하나에 CSS · JS · 이미지 · 글꼴 등 수십 개 이상의 추가 요청이 따라오고, 다른 도메인이면 DNS · TCP · TLS도 새로 합니다.
- **많이 하는 생각**: 내 PC가 서버의 MAC 주소로 프레임을 보낸다.
  **실제로는**: 다른 네트워크로 가는 프레임의 목적지 MAC은 기본 게이트웨이(공유기)입니다. MAC은 구간마다 바뀌고 IP는 끝까지 유지됩니다(NAT 구간 제외).
- **많이 하는 생각**: 화면이 늦게 뜨면 인터넷 속도가 느린 것이다.
  **실제로는**: DNS 지연, 먼 서버(RTT), 서버 처리 시간, 큰 스크립트 실행 등 원인이 다양합니다. `curl.exe -w`로 단계별 시간을 나눠 봐야 압니다.

## 직접 해 보기

**1. ⭐** URL `https://shop.example.com:8443/cart?item=3#pay`에서 스킴 · 호스트 · 포트 · 경로 · 쿼리 · 조각을 나누고, 서버로 보내지 않는 부분을 고르세요.

::: details 정답 보기
스킴 `https`, 호스트 `shop.example.com`, 포트 `8443`, 경로 `/cart`, 쿼리 `item=3`, 조각 `pay`. 조각(`#pay`)은 서버로 보내지 않습니다.
:::

**2. ⭐** 1~5단계를 순서대로 적고, 각 단계의 계층을 쓰세요.

::: details 정답 보기
1 DNS 조회(응용, UDP) → 2 TCP 연결(전송) → 3 TLS 핸드셰이크(TCP 위) → 4 HTTP 요청 · 응답(응용) → 5 렌더링과 추가 요청(브라우저). 모든 단계는 IP(네트워크)와 이더넷 · Wi-Fi(링크) 위에서 전달됩니다.
:::

**3. ⭐⭐** `curl.exe -w` 명령으로 서로 다른 사이트 두 곳의 단계별 시간을 재고, TCP 단계 시간(`tcp - dns`)을 비교하세요. 어느 쪽 서버가 더 멀다고 볼 수 있나요?

::: details 정답 보기
TCP 단계 시간이 더 큰 쪽이 RTT가 큰, 즉 네트워크상 더 먼 서버(또는 엣지)입니다. CDN을 쓰는 사이트는 해외 사이트여도 작게 나올 수 있습니다. 같은 명령을 두세 번 반복하면 두 번째부터 DNS가 캐시되어 `dns` 값이 작아지는 것도 볼 수 있습니다.
:::

**4. ⭐⭐** 다음 결과에서 어느 단계가 문제인지 고르세요. `dns=2.512 tcp=2.540 tls=2.601 ttfb=2.690 total=2.700`

::: details 정답 보기
DNS 단계가 약 2.5초로 비정상적으로 큽니다. TCP · TLS · 서버 처리는 수십 ms로 정상입니다. 리졸버 응답이 느리거나 첫 번째 리졸버가 응답하지 않아 다음 리졸버로 넘어간 것을 의심합니다. 다음 레슨의 진단 순서로 DNS를 확인합니다.
:::

**5. ⭐⭐⭐** 브라우저에서 `https://www.example.com`을 처음 열 때와, 1분 뒤 같은 탭에서 새로 고침할 때 1~4단계 중 무엇이 생략될 수 있는지 설명하세요.

::: details 정답 보기
새로 고침 때는 DNS 답이 캐시에 있어 1단계가 생략되고, 연결이 살아 있으면(keep-alive · HTTP/2) 2 · 3단계도 생략됩니다. 4단계에서도 캐시 검증 결과가 `304 Not Modified`면 본문을 다시 받지 않습니다. 연결이 끊겼더라도 TLS 세션 재개로 3단계가 짧아질 수 있습니다.
:::

## 확인 퀴즈

**1.** HTTPS 사이트에 처음 접속할 때, HTTP 요청을 보내기 전에 끝나야 하는 두 가지 핸드셰이크는 무엇인가요?

::: details 정답 보기
TCP 3-way handshake와 TLS 핸드셰이크입니다(HTTP/3에서는 QUIC 핸드셰이크 하나로 합쳐짐).
:::

**2.** 내 PC가 해외 서버로 보내는 프레임의 목적지 MAC 주소는 누구의 것인가요?

::: details 정답 보기
기본 게이트웨이(공유기)의 MAC 주소입니다.
:::

**3.** `curl.exe -w`의 `time_connect`에서 `time_namelookup`을 뺀 값은 대략 무엇을 나타내나요?

::: details 정답 보기
TCP 3-way handshake에 걸린 시간으로, 대략 서버까지의 왕복 시간(RTT) 한 번입니다.
:::

**4.** SNI는 몇 단계에서, 어떤 메시지에 들어가나요?

::: details 정답 보기
3단계 TLS 핸드셰이크의 ClientHello 메시지에 들어갑니다.
:::

## 정리

- URL 입력 후 흐름: URL 해석 · 캐시 확인 → DNS → TCP → TLS → HTTP → 렌더링 · 추가 요청입니다.
- 모든 메시지는 캡슐화되어 게이트웨이(MAC) → NAT → 여러 AS의 라우터(BGP)를 거쳐 전달됩니다.
- 캐시와 연결 재사용 덕분에 실제로는 많은 단계가 생략됩니다.
- `curl.exe -v`로 단계를 보고, `curl.exe -w`로 단계별 시간을 나눠 어디가 느린지 판단합니다.
- Wireshark 한 번의 캡처에서 DNS · TCP · TLS 흐름을 순서대로 확인할 수 있습니다.

## 다음 단계

정상 흐름을 알았으니, 이 흐름이 깨졌을 때 찾는 법을 배웁니다. ["인터넷이 안 돼요" 단계별 진단](./02-troubleshooting)으로 넘어갑니다.
