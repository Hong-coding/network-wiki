---
title: 캡처 필터와 표시 필터
---

# 캡처 필터와 표시 필터

<LessonMeta level="고급" :minutes="40" prev="Wireshark를 설치하고 패킷 목록 · 상세 · 바이트 세 창을 읽어 봤습니다." />

## 이번에 배울 것

- 캡처 필터와 표시 필터의 차이: 언제 걸러지는가
- 캡처 필터(BPF) 문법: `host` · `net` · `port` · `tcp` · `udp` · `src` · `dst` · `and` · `or` · `not`
- 표시 필터 문법: 필드 이름, 비교 연산자, 논리 연산자
- 자주 쓰는 표시 필터: `dns`, `tcp.flags.syn == 1`, `ip.addr == ...`, `tls.handshake.type == 1`
- 상세 창에서 필드를 오른쪽 클릭해 필터 만들기
- 필터 버튼 저장과 흔한 함정(`!=`, 문자열 따옴표)

## 먼저 알아 둘 것

- 앞 레슨에서 본 패킷 상세 창의 계층 구조(Ethernet → IP → TCP/UDP → 응용)를 기억해 둡니다. 표시 필터의 필드 이름이 이 구조를 따릅니다.
- 포트 번호: DNS 53, HTTP 80, HTTPS 443([부록 포트 번호표](../appendix/02-ports)).
- 캡처는 계속 **내 PC · 내 네트워크에서만** 합니다.

## 비유로 이해하기

택배 분류 센터에서 사진을 찍는 상황을 생각해 봅니다.

| 필터 | 비유 | 결과 |
|---|---|---|
| 캡처 필터 | **사진 찍기 전에** "빨간 상자만 찍자"고 정함 | 다른 상자는 사진이 아예 없음. 나중에 볼 수 없음 |
| 표시 필터 | **다 찍어 둔 사진첩**에서 "빨간 상자만 보여 줘"라고 검색 | 사진은 모두 남아 있고, 검색어만 바꾸면 다른 것도 볼 수 있음 |

캡처 필터는 저장 용량을 아끼지만 놓친 것은 되돌릴 수 없고, 표시 필터는 유연하지만 모든 것을 저장해야 합니다. 처음 배울 때는 **캡처 필터 없이 짧게 캡처하고 표시 필터로 고르는 방식**이 실수가 적습니다.

## 개념 설명

### 두 필터는 걸러지는 시점이 다르다

```mermaid
flowchart LR
  nic["네트워크 카드의<br/>모든 패킷"] --> cf["캡처 필터<br/>BPF 문법"]
  cf -->|"통과한 것만 저장"| file[("캡처 파일<br/>pcapng")]
  file --> df["표시 필터<br/>Wireshark 문법"]
  df -->|"조건에 맞는 것만"| view["패킷 목록 창"]
  cf -.->|"버림 · 복구 불가"| drop["저장 안 됨"]
```

그림처럼 **캡처 필터**(capture filter)는 패킷이 **저장되기 전에** 걸러, 조건에 맞지 않는 패킷은 아예 저장하지 않습니다. **표시 필터**(display filter)는 이미 저장된 패킷 중에서 **보여 줄 것만** 고르며, 필터를 지우면 숨겨졌던 패킷이 다시 보입니다.

| 구분 | 캡처 필터 | 표시 필터 |
|---|---|---|
| 적용 시점 | 캡처 시작 전에 정함 | 캡처 중 · 후 언제든 |
| 문법 | BPF(Berkeley Packet Filter) | Wireshark 고유 문법 |
| 입력 위치 | 시작 화면의 "...using this filter" 칸, 또는 Capture → Options | 메인 화면 맨 위 표시 필터 입력줄 |
| 걸러진 패킷 | 버려짐(복구 불가) | 숨겨짐(필터 지우면 다시 보임) |
| 표현력 | IP · 포트 · 프로토콜 정도 | 거의 모든 필드(DNS 이름, TLS SNI, HTTP 메서드 등) |
| 예 | `port 53` | `dns` |

두 문법은 **서로 다릅니다.** `port 53`은 캡처 필터 문법이고, 표시 필터 입력줄에 넣으면 빨간색(오류)이 됩니다. 반대로 `dns`나 `tcp.port == 443`은 표시 필터 문법입니다.

### 캡처 필터(BPF) 문법

캡처 필터는 tcpdump 등 여러 도구가 함께 쓰는 **BPF** 문법입니다. 시작 화면에서 인터페이스 목록 위의 입력 칸("Enter a capture filter")에 넣고 인터페이스를 더블클릭하면 그 필터로 캡처가 시작됩니다.

| 표현 | 뜻 |
|---|---|
| `host 192.168.0.10` | 출발지나 목적지가 이 IP인 패킷 |
| `src host 192.168.0.10` | 출발지가 이 IP |
| `dst host 203.0.113.10` | 목적지가 이 IP |
| `net 192.168.0.0/24` | 이 네트워크 대역 |
| `port 53` | 출발지나 목적지 포트가 53 |
| `tcp port 443` | TCP이면서 포트 443 |
| `udp` | UDP만 |
| `portrange 8000-8100` | 포트 범위 |
| `not arp` | ARP 제외 |

조건은 `and`, `or`, `not`으로 묶고, 괄호로 우선순위를 정합니다.

```text
host 192.168.0.10 and port 53
tcp port 80 or tcp port 443
host 203.0.113.10 and not port 22
udp and (port 53 or port 123)
```

첫 줄은 "내 PC가 주고받는 DNS", 둘째 줄은 "HTTP와 HTTPS", 셋째 줄은 "특정 서버와의 통신 중 SSH 제외", 넷째 줄은 "DNS와 NTP(시간 동기화)"입니다. 캡처 필터 입력 칸도 문법이 맞으면 초록색, 틀리면 빨간색으로 바뀝니다.

::: tip 캡처 필터가 쓸모 있는 때
오래 캡처해야 하는데 관심 있는 것이 한 가지뿐일 때(예: 한 시간 동안 DNS만 기록) 캡처 필터를 씁니다. 파일 크기와 민감 정보를 함께 줄일 수 있습니다. 짧은 실습에서는 굳이 쓰지 않아도 됩니다.
:::

### 표시 필터 문법: 필드 이름

표시 필터는 **프로토콜 이름**이나 **프로토콜.필드 이름**으로 씁니다. 필드 이름은 상세 창의 계층 구조를 그대로 따릅니다.

```mermaid
flowchart LR
  p["프로토콜<br/>tcp"] --> f["필드<br/>tcp.flags"]
  f --> sf["하위 필드<br/>tcp.flags.syn"]
  sf --> op["비교<br/>== 1"]
```

그림처럼 `tcp`(프로토콜) → `tcp.flags`(TCP 헤더의 플래그 필드) → `tcp.flags.syn`(그중 SYN 비트)으로 점을 찍어 내려가고, 마지막에 비교 연산자와 값을 붙입니다. 프로토콜 이름만 쓰면 "그 프로토콜이 들어 있는 패킷 전부"라는 뜻입니다.

| 표시 필터 | 뜻 |
|---|---|
| `dns` | DNS 패킷 |
| `http` | HTTP 패킷(평문 HTTP) |
| `tls` | TLS 패킷 |
| `arp` | ARP 패킷 |
| `icmp` | ICMP 패킷(ping 등) |
| `tcp.port == 443` | 출발지나 목적지 TCP 포트가 443 |
| `udp.port == 53` | 출발지나 목적지 UDP 포트가 53 |
| `ip.addr == 192.168.0.10` | 출발지나 목적지 IP가 이 주소 |
| `ip.src == 192.168.0.10` | 출발지 IP |
| `ip.dst == 203.0.113.10` | 목적지 IP |
| `ip.addr == 192.168.0.0/24` | 이 대역에 속한 IP |
| `tcp.flags.syn == 1` | SYN 비트가 켜진 TCP(SYN, SYN-ACK) |
| `tcp.flags.syn == 1 and tcp.flags.ack == 0` | 연결 요청 SYN만 |
| `tcp.analysis.retransmission` | Wireshark가 재전송으로 판단한 패킷 |
| `dns.qry.name == "example.com"` | DNS 질문 이름이 example.com |
| `http.request.method == "GET"` | HTTP GET 요청 |
| `tls.handshake.type == 1` | TLS ClientHello |
| `tls.handshake.type == 2` | TLS ServerHello |
| `tls.handshake.extensions_server_name` | SNI 확장이 있는 패킷 |
| `tls.handshake.extensions_server_name == "example.com"` | SNI가 example.com |

### 비교 연산자와 논리 연산자

| 연산자 | 다른 표기 | 뜻 | 예 |
|---|---|---|---|
| `==` | `eq` | 같다 | `tcp.port == 80` |
| `!=` | `ne` | 다르다 | `ip.src != 192.168.0.1` |
| `>` · `<` | `gt` · `lt` | 크다 · 작다 | `frame.len > 1000` |
| `>=` · `<=` | `ge` · `le` | 이상 · 이하 | `ip.ttl <= 10` |
| `contains` | | 문자열 · 바이트 포함 | `http.host contains "example"` |
| `matches` | `~` | 정규식 일치 | `dns.qry.name matches "example\\.(com\|net)$"` |

논리 연산자는 영어 단어와 기호 두 가지 표기를 모두 씁니다. 표 안에서는 기호가 깨질 수 있어 아래 블록에 따로 적습니다.

```text
그리고 :  and   또는  &&
또는   :  or    또는  ||
아니다 :  not   또는  !
```

여러 조건을 묶은 예입니다.

```text
dns or tls.handshake.type == 1
ip.addr == 203.0.113.10 && tcp.port == 443
tcp.flags.syn == 1 || tcp.flags.fin == 1
not arp and not dns
(http or tls) and ip.dst == 203.0.113.10
tcp.port in {80 443 8080}
```

첫 줄은 "DNS 또는 TLS ClientHello", 둘째 줄은 "특정 서버와의 HTTPS", 셋째 줄은 "연결을 열거나 닫는 TCP 패킷", 넷째 줄은 "ARP · DNS를 뺀 나머지", 다섯째 줄은 "특정 서버로 가는 HTTP 또는 TLS", 여섯째 줄은 "포트 80 · 443 · 8080 중 하나"(집합 표기)입니다. `and`와 `or`를 섞을 때는 **괄호로 의도를 분명히** 하는 습관을 들입니다.

### 필터 입력줄의 색

| 색 | 뜻 |
|---|---|
| 초록색 | 올바른 문법 |
| 빨간색 | 틀린 문법(필드 이름 오타, 캡처 필터 문법 사용 등). Enter를 눌러도 적용 안 됨 |
| 노란색 | 문법은 맞지만 의도와 다를 수 있다는 경고(예: `!=`를 주소 필드에 쓴 경우) |

필터를 적용하면 상태 표시줄에 `Displayed: 12`처럼 걸러진 개수가 나옵니다. 필터를 지우려면 입력줄을 비우고 Enter를 누르거나 오른쪽 X 버튼을 누릅니다.

### 함정: ip.addr != 의 의미

`ip.addr`는 **출발지 또는 목적지**를 뜻하는 필드입니다. 그래서 `ip.addr != 192.168.0.1`은 "출발지나 목적지 중 **하나라도** 192.168.0.1이 아니면 참"이 되어, 192.168.0.1과 주고받은 패킷도 대부분 그대로 보입니다(한쪽은 내 PC 주소이므로). "이 주소와 관련된 패킷을 빼고 보기"를 원하면 다음처럼 씁니다.

```text
!(ip.addr == 192.168.0.1)
```

Wireshark는 `ip.addr != ...`를 쓰면 입력줄을 노란색으로 바꿔 경고해 줍니다. `tcp.port`, `udp.port`처럼 양방향을 뜻하는 필드에도 같은 함정이 있습니다.

### 오른쪽 클릭으로 필터 만들기

필드 이름을 외울 필요는 없습니다. 상세 창에서 원하는 항목을 고르면 창 아래 상태 표시줄 왼쪽에 **필드 이름**이 보입니다(예: `Server Name (tls.handshake.extensions_server_name)`). 그 항목을 오른쪽 클릭하면 다음 메뉴가 있습니다.

| 메뉴 | 동작 |
|---|---|
| Apply as Filter → Selected | 그 필드 값으로 바로 필터 적용 |
| Apply as Filter → Not Selected | 그 값을 **제외**하는 필터 적용 |
| Prepare as Filter | 입력줄에 넣기만 하고 적용은 안 함(수정 후 Enter) |
| ... and Selected · ... or Selected | 기존 필터에 조건을 덧붙임 |
| Apply as Column | 그 필드를 목록 창의 열로 추가 |

예를 들어 ClientHello 패킷의 Server Name 항목에서 Apply as Filter → Selected를 고르면 `tls.handshake.extensions_server_name == "example.com"`이 자동으로 입력됩니다. **Apply as Column**으로 SNI를 열로 추가해 두면 목록에서 접속한 도메인이 바로 보입니다.

또 목록에서 패킷을 오른쪽 클릭해 **Conversation Filter → TCP**를 고르면 그 TCP 연결(양쪽 IP · 포트)에 속한 패킷만 보는 필터가 만들어집니다. 다음 레슨의 "TCP 스트림 따라가기"와 비슷한 효과입니다.

### 자주 쓰는 필터 저장하기

표시 필터 입력줄 왼쪽의 리본(책갈피) 아이콘을 누르면 지금 필터를 **저장**할 수 있고, 입력줄 오른쪽 **+** 버튼으로 필터 버튼을 만들어 툴바에 붙여 둘 수 있습니다. 이 파트에서 자주 쓸 필터를 미리 버튼으로 만들어 두면 편합니다.

```text
DNS          dns
SYN          tcp.flags.syn == 1 and tcp.flags.ack == 0
ClientHello  tls.handshake.type == 1
재전송       tcp.analysis.retransmission or tcp.analysis.duplicate_ack
HTTP 요청    http.request
```

## 자주 하는 오해

- **많이 하는 생각**: 표시 필터를 걸면 나머지 패킷은 지워진다.
  **실제로는**: 숨겨질 뿐입니다. 필터를 지우면 다시 보이고, 저장할 때도 기본으로 전체가 저장됩니다(File → Export Specified Packets로 보이는 것만 저장할 수 있음).
- **많이 하는 생각**: `port 443`을 표시 필터 입력줄에 넣으면 된다.
  **실제로는**: `port 443`은 캡처 필터(BPF) 문법입니다. 표시 필터로는 `tcp.port == 443`이라고 씁니다.
- **많이 하는 생각**: `ip.addr != 주소`는 그 주소를 빼고 보여 준다.
  **실제로는**: 양방향 필드라서 대부분 그대로 보입니다. `!(ip.addr == 주소)`로 씁니다.
- **많이 하는 생각**: `tcp.flags.syn == 1`은 연결 요청만 보여 준다.
  **실제로는**: SYN-ACK에도 SYN 비트가 켜져 있으므로 함께 보입니다. 요청만 보려면 `and tcp.flags.ack == 0`을 덧붙입니다.

## 직접 해 보기

**1. ⭐ DNS만 보기**
캡처 필터 없이 10초간 캡처하면서 브라우저로 사이트 하나를 연 뒤, 표시 필터에 `dns`를 넣습니다.

::: details 정답 보기
`Standard query`(질문)와 `Standard query response`(응답) 줄이 짝을 지어 보입니다. 브라우저가 미리 DNS를 캐시해 두었다면 안 보일 수 있으므로, 새 사이트를 열거나 `ipconfig /flushdns`로 DNS 캐시를 비운 뒤 다시 해 봅니다(DNS 캐시 비우기는 설정 변경이 아니며, 다음 접속 때 다시 채워집니다).
:::

**2. ⭐ 내 PC가 보낸 것만 보기**
`ipconfig`로 확인한 내 IPv4 주소를 써서 "내 PC가 출발지인 패킷"만 보이는 표시 필터를 씁니다.

::: details 정답 보기
```text
ip.src == 192.168.0.10
```
주소는 내 PC의 실제 IPv4 주소로 바꿉니다. IPv6 통신은 `ipv6.src`로 따로 봐야 합니다.
:::

**3. ⭐⭐ 연결 요청 SYN만 보기**
TCP 연결을 새로 여는 첫 패킷(SYN)만 보이는 표시 필터를 쓰고, 몇 개의 연결이 시작되었는지 셉니다.

::: details 정답 보기
```text
tcp.flags.syn == 1 and tcp.flags.ack == 0
```
상태 표시줄의 `Displayed` 숫자가 새 TCP 연결 시도 횟수입니다. 사이트 하나를 열어도 이미지 · 스크립트 서버 등 여러 곳에 연결하므로 수 개~수십 개가 나옵니다.
:::

**4. ⭐⭐ 캡처 필터와 표시 필터 짝 맞추기**
다음 캡처 필터와 같은 뜻의 표시 필터를 씁니다. (가) `port 53` (나) `host 203.0.113.10` (다) `tcp port 443 and not host 192.168.0.1`

::: details 정답 보기
```text
(가) udp.port == 53 or tcp.port == 53
(나) ip.addr == 203.0.113.10
(다) tcp.port == 443 and !(ip.addr == 192.168.0.1)
```
(가)는 DNS가 보통 UDP를 쓰므로 `udp.port == 53`만 써도 대부분 맞지만, BPF의 `port 53`은 TCP · UDP를 모두 포함합니다.
:::

**5. ⭐⭐⭐ SNI 열 추가하기**
HTTPS 사이트 두세 곳을 열며 캡처한 뒤, `tls.handshake.type == 1`로 ClientHello만 남기고, 상세 창의 Server Name 항목을 **Apply as Column**으로 목록 열에 추가합니다. 어떤 도메인들이 보이는지 확인합니다.

::: details 정답 보기
TLS → Handshake Protocol: Client Hello → Extension: server_name → Server Name Indication extension → Server Name 항목을 오른쪽 클릭해 Apply as Column을 고릅니다. 목록에 새 열이 생기고, 내가 연 사이트뿐 아니라 광고 · 분석 · CDN 도메인도 함께 보입니다. Part 6에서 배운 "SNI는 평문"을 직접 확인한 것입니다. 열은 열 제목을 오른쪽 클릭해 지울 수 있습니다.
:::

## 확인 퀴즈

**1.** 캡처 필터로 걸러진 패킷과 표시 필터로 걸러진 패킷의 차이는 무엇입니까?

::: details 정답 보기
캡처 필터로 걸러진 패킷은 저장되지 않아 복구할 수 없고, 표시 필터로 걸러진 패킷은 저장되어 있되 화면에서만 숨겨집니다.
:::

**2.** TLS ClientHello만 보는 표시 필터는 무엇입니까?

::: details 정답 보기
`tls.handshake.type == 1`입니다.
:::

**3.** 필터 입력줄이 빨간색이면 무슨 뜻입니까?

::: details 정답 보기
문법이 틀렸다는 뜻입니다. 필드 이름 오타이거나 캡처 필터 문법을 넣었을 가능성이 큽니다.
:::

**4.** 특정 IP와 관련된 패킷을 모두 빼고 보려면 어떻게 씁니까?

::: details 정답 보기
`!(ip.addr == 주소)`처럼 씁니다. `ip.addr != 주소`는 의도대로 동작하지 않습니다.
:::

## 정리

- 캡처 필터(BPF)는 저장 전에 거르고, 표시 필터는 저장된 것 중 보여 줄 것을 고릅니다.
- 캡처 필터는 `host` · `net` · `port` · `tcp` · `udp`와 `and` · `or` · `not`으로 씁니다.
- 표시 필터는 `프로토콜.필드 == 값` 형식이며, 필드 이름은 상세 창의 계층 구조를 따릅니다.
- `ip.addr != ...`의 함정과 SYN-ACK에도 SYN 비트가 있다는 점에 주의합니다.
- 상세 창의 오른쪽 클릭 메뉴(Apply as Filter · Apply as Column)로 필터와 열을 쉽게 만듭니다.

## 다음 단계

이제 필터로 원하는 패킷을 골라낼 수 있습니다. [DNS와 HTTP 캡처 따라가기](./03-dns-http-capture)에서 이름 조회부터 웹 페이지 요청까지 실제로 따라가 봅니다.
