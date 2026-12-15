---
title: DNS와 HTTP 캡처 따라가기
---

# DNS와 HTTP 캡처 따라가기

<LessonMeta level="고급" :minutes="45" prev="캡처 필터(BPF)와 표시 필터의 문법 차이와 자주 쓰는 필터를 익혔습니다." />

## 이번에 배울 것

- 실습 준비: DNS 캐시 비우고 명령 하나로 통신 만들기
- DNS 질문 · 응답 패킷 펼쳐 읽기: Transaction ID · Flags · Queries · Answers · TTL
- 질문과 응답을 짝짓는 법과 응답 시간 보기
- 평문 HTTP 요청 · 응답 패킷 읽기
- TCP 스트림 따라가기(Follow TCP Stream)로 대화 전체를 한 번에 보기
- 같은 동작을 HTTPS로 했을 때와 비교하기

## 먼저 알아 둘 것

- [Part 5 DNS](../part5-application/01-dns-flow)의 질문 · 응답 흐름과 레코드 종류(A · AAAA · CNAME), [HTTP 요청과 응답](../part5-application/03-http-basics)의 구조(요청 줄 · 헤더 · 빈 줄 · 본문)를 알고 있어야 합니다.
- 앞 레슨의 표시 필터 `dns`, `http`, `ip.addr == ...`를 씁니다.
- 실습은 **내 PC**에서만 하며, 캡처 파일은 공유하지 않습니다.

## 비유로 이해하기

이번 레슨은 **전화 한 통을 녹음해서 다시 듣는 것**과 같습니다.

1. 먼저 114 안내에 전화해 "example.com 번호 알려 주세요"라고 묻고 번호를 받습니다. → DNS 질문 · 응답
2. 받은 번호로 전화를 겁니다. "여보세요" "네, 여보세요" "말씀하세요" → TCP 3-way handshake
3. "첫 페이지 보내 주세요" "네, 여기 있습니다" → HTTP 요청 · 응답
4. "끊겠습니다" "네" → TCP 연결 종료

평문 HTTP는 이 통화를 **스피커폰으로 한 것**이라 녹음기(Wireshark)에 대화 내용이 그대로 남습니다. 다음 레슨들의 HTTPS는 암호로 말한 통화라서, 누가 누구에게 걸었는지와 얼마나 길게 말했는지만 남습니다.

## 개념 설명

### 전체 흐름

```mermaid
sequenceDiagram
  participant C as 내 PC 192.168.0.10
  participant D as DNS 서버 192.168.0.1
  participant S as example.com 203.0.113.10
  C->>D: DNS 질문 A example.com
  D->>C: DNS 응답 A 203.0.113.10
  C->>S: SYN
  S->>C: SYN-ACK
  C->>S: ACK
  C->>S: HTTP GET / HTTP/1.1
  S->>C: HTTP/1.1 200 OK 와 HTML
  C->>S: FIN-ACK
  S->>C: FIN-ACK
  C->>S: ACK
```

`curl.exe http://example.com` 한 번이면 그림의 순서대로 패킷이 오갑니다. 먼저 DNS로 IP를 알아내고(UDP 53), 그 IP의 80번 포트로 TCP 연결을 맺은 뒤, HTTP 요청을 보내고 응답을 받고, 연결을 닫습니다. 집 공유기가 DNS 중계를 하는 경우가 많아 DNS 서버 주소가 공유기(`192.168.0.1`)로 보이는 것이 흔합니다. 이번 레슨에서 이 순서를 실제 패킷 목록에서 찾아봅니다.

### 실습 준비

PC는 DNS 응답을 잠시 저장(캐시)해 두므로, 이미 방문한 이름은 DNS 질문이 나가지 않을 수 있습니다. 그래서 캡처 직전에 DNS 캐시를 비웁니다. 캐시를 비우는 것은 설정 변경이 아니며, 다음 조회 때 자동으로 다시 채워집니다.

1. Wireshark에서 인터넷에 쓰는 인터페이스(Wi-Fi 또는 이더넷)로 캡처를 시작합니다. 캡처 필터는 비워 둡니다.
2. PowerShell에서 다음 두 명령을 실행합니다.

```powershell
PS> Clear-DnsClientCache
PS> curl.exe -s -o NUL -w "%{http_code}\n" http://example.com
```

```text
200
```

3. `200`이 나오면 Wireshark 캡처를 멈춥니다.

`-w "%{http_code}\n"`은 응답 상태 코드만 출력하는 옵션입니다. 브라우저 대신 curl을 쓰는 이유는 브라우저가 한 번에 여러 연결을 열고 HTTPS로 자동 전환하는 등 패킷이 복잡해지기 때문입니다.

::: info example.com의 HTTP 응답
`example.com`은 문서 예시용으로 예약된 도메인이며, 현재 평문 HTTP(80번 포트) 요청에도 응답하는 것으로 알려져 있습니다. 운영 방식은 바뀔 수 있으므로, 응답이 HTTPS로 넘어가는 리다이렉트(301 · 308)로 바뀌었다면 그 리다이렉트 응답 자체를 읽는 실습으로 대신합니다.
:::

### DNS 패킷 찾기

표시 필터에 다음을 넣습니다.

```text
dns.qry.name == "example.com"
```

보통 다음과 같은 줄이 보입니다(예시 주소, 열 일부 생략).

```text
No.  Source         Destination    Protocol  Info
 31  192.168.0.10   192.168.0.1    DNS       Standard query 0x7c1e A example.com
 32  192.168.0.10   192.168.0.1    DNS       Standard query 0x3f90 AAAA example.com
 33  192.168.0.1    192.168.0.10   DNS       Standard query response 0x7c1e A example.com A 203.0.113.10
 34  192.168.0.1    192.168.0.10   DNS       Standard query response 0x3f90 AAAA example.com AAAA 2001:db8::10
```

A(IPv4)와 AAAA(IPv6) 질문이 **거의 동시에 두 개** 나가는 것을 볼 수 있습니다. 요즘 OS는 두 주소를 함께 물어보고 쓸 수 있는 것을 고릅니다. 브라우저로 접속하면 `HTTPS` 타입(65번) 질문이 추가로 보이기도 하는데, 이는 HTTP/3 · ECH 정보를 미리 얻기 위한 레코드입니다.

### DNS 질문 펼쳐 읽기

31번 질문 패킷의 상세 창에서 `Domain Name System (query)`를 펼치면 다음과 같은 항목이 보입니다.

```text
v Domain Name System (query)
    Transaction ID: 0x7c1e
  > Flags: 0x0100 Standard query
    Questions: 1
    Answer RRs: 0
    Authority RRs: 0
    Additional RRs: 0
  v Queries
    > example.com: type A, class IN
    [Response In: 33]
```

| 항목 | 뜻 |
|---|---|
| Transaction ID | 질문마다 붙이는 16비트 번호. 응답에 같은 번호가 붙어 와서 짝을 맞춤 |
| Flags `0x0100` | 질문(QR=0), 표준 질의, 재귀 요청(RD=1). Flags를 펼치면 비트별로 보임 |
| Questions | 질문 개수 |
| Queries | 질문 내용: 이름, 타입(A), 클래스(IN = 인터넷) |
| `[Response In: 33]` | 대괄호는 Wireshark가 **계산해 덧붙인** 정보. 이 질문의 응답이 33번 패킷이라는 뜻 |

상세 창에서 대괄호로 표시된 항목은 패킷 안에 실제로 들어 있는 값이 아니라 Wireshark가 분석해서 보여 주는 값입니다. 이런 항목을 클릭하면 해당 패킷으로 이동할 수 있습니다.

그 아래 계층도 확인합니다. `User Datagram Protocol` 줄에서 `Src Port`는 임의의 높은 번호(예: 56021), `Dst Port`는 53입니다. DNS가 UDP 53번을 쓴다는 Part 5의 내용 그대로입니다.

### DNS 응답 펼쳐 읽기

33번 응답 패킷을 펼치면 다음이 보입니다.

```text
v Domain Name System (response)
    Transaction ID: 0x7c1e
  > Flags: 0x8180 Standard query response, No error
    Questions: 1
    Answer RRs: 1
  > Queries
  v Answers
    > example.com: type A, class IN, addr 203.0.113.10
    [Request In: 31]
    [Time: 0.014653000 seconds]
```

| 항목 | 뜻 |
|---|---|
| Transaction ID `0x7c1e` | 31번 질문과 같은 번호 → 짝 |
| Flags `0x8180` | 응답(QR=1), 재귀 가능(RA=1), 오류 없음(Reply code: No error) |
| Answers | 응답 레코드. 펼치면 Name · Type · Class · **Time to live** · Address |
| `[Time: ...]` | 질문을 보내고 응답을 받기까지 걸린 시간(Wireshark 계산) |

Answers의 항목을 펼치면 `Time to live`(TTL, 이 응답을 캐시해 둘 수 있는 초)가 보입니다. CNAME으로 다른 이름을 거쳐 가는 사이트라면 Answers에 CNAME 레코드가 먼저 나오고 그 뒤에 A 레코드가 나옵니다. 존재하지 않는 이름을 물었다면 Flags에 `No such name`(NXDOMAIN)이 보입니다.

느린 DNS 응답만 찾고 싶다면 다음 필터가 유용합니다.

```text
dns.flags.response == 1 and dns.time > 0.1
```

### HTTP 패킷 찾기

표시 필터를 `http`로 바꿉니다.

```text
No.  Source         Destination    Protocol  Info
 38  192.168.0.10   203.0.113.10   HTTP      GET / HTTP/1.1
 41  203.0.113.10   192.168.0.10   HTTP      HTTP/1.1 200 OK  (text/html)
```

요청 한 줄, 응답 한 줄이 보입니다. 38번을 고르고 상세 창에서 `Hypertext Transfer Protocol`을 펼칩니다.

```text
v Hypertext Transfer Protocol
  > GET / HTTP/1.1\r\n
    Host: example.com\r\n
    User-Agent: curl/8.x\r\n
    Accept: */*\r\n
    \r\n
    [Full request URI: http://example.com/]
    [Response in frame: 41]
```

Part 5에서 `curl.exe -v`로 봤던 요청과 **똑같은 글자**가 패킷 안에 그대로 들어 있습니다. `\r\n`은 줄바꿈 문자(CR LF)이고, 맨 끝의 빈 `\r\n`은 헤더가 끝났다는 표시입니다. 바이트 창의 오른쪽 ASCII 칸에서도 `GET / HTTP/1.1`이 읽힙니다. 평문 HTTP에서는 경로 · 헤더 · 쿠키 · 폼에 입력한 값이 모두 이렇게 보인다는 뜻입니다.

41번 응답을 펼치면 상태 줄(`HTTP/1.1 200 OK`), 응답 헤더(`Content-Type`, `Content-Length` 등), 그리고 `Line-based text data: text/html`이라는 이름으로 HTML 본문이 보입니다. 응답이 여러 TCP 세그먼트로 나뉘어 왔다면 Wireshark가 이를 다시 이어 붙여(`[2 Reassembled TCP Segments ...]`) 마지막 세그먼트에 HTTP로 표시합니다.

### TCP 스트림 따라가기

패킷을 하나씩 펼치는 대신 **대화 전체**를 한 번에 보려면 **Follow TCP Stream**을 씁니다.

```mermaid
flowchart LR
  a["HTTP 패킷 한 줄 선택"] --> b["오른쪽 클릭<br/>Follow → TCP Stream"]
  b --> c["새 창에 대화 전체 표시<br/>보낸 것 · 받은 것 색 구분"]
  b --> d["표시 필터가 자동으로<br/>tcp.stream eq N 으로 바뀜"]
```

그림처럼 38번 패킷을 오른쪽 클릭하고 **Follow → TCP Stream**을 고릅니다(메뉴 Analyze → Follow → TCP Stream, 단축키 `Ctrl+Alt+Shift+T`). 새 창이 열리고, 그 연결에서 오간 데이터가 이어 붙여져 대화처럼 나옵니다.

```text
GET / HTTP/1.1
Host: example.com
User-Agent: curl/8.x
Accept: */*

HTTP/1.1 200 OK
Content-Type: text/html
...
<!doctype html>
<html>
...
```

기본 색은 **클라이언트가 보낸 것이 빨간색, 서버가 보낸 것이 파란색**입니다(테마에 따라 다를 수 있음). 위 출력은 응답 헤더와 HTML 일부를 줄였습니다. 창 아래쪽에서 보기 형식(ASCII · Hex Dump 등)과 방향(양방향 · 한쪽만)을 바꿀 수 있고, **Filter Out This Stream**으로 이 연결을 제외하거나 **Back**으로 돌아갈 수 있습니다.

창을 닫으면 메인 화면의 표시 필터가 `tcp.stream eq 3`처럼 바뀌어 있습니다. Wireshark는 TCP 연결마다 0부터 번호(stream index)를 매기므로, 이 필터는 "3번 연결에 속한 패킷 전부"라는 뜻입니다. 목록을 보면 3-way handshake, HTTP 요청 · 응답, 연결 종료(FIN)까지 그 연결의 모든 패킷이 순서대로 남습니다.

### 같은 일을 HTTPS로 하면

이번에는 같은 절차로 `https://example.com`을 캡처해 비교합니다.

```powershell
PS> Clear-DnsClientCache
PS> curl.exe -s -o NUL -w "%{http_code}\n" https://example.com
```

표시 필터 `http`를 넣으면 **아무것도 나오지 않습니다.** HTTP가 TLS 안에 암호화되어 Wireshark가 HTTP로 해석할 수 없기 때문입니다. 대신 `tls`를 넣으면 ClientHello · ServerHello와 `Application Data` 패킷이 보이고, 그 패킷으로 Follow TCP Stream을 해도 알아볼 수 없는 문자만 나옵니다.

| 항목 | HTTP 캡처 | HTTPS 캡처 |
|---|---|---|
| DNS 질문 · 응답 | 보임 | 보임(암호화 DNS를 쓰지 않으면) |
| TCP 핸드셰이크 | 보임(포트 80) | 보임(포트 443) |
| 요청 줄 · 헤더 · 본문 | 그대로 보임 | `Application Data`로만 보임 |
| 접속한 도메인 | Host 헤더 | ClientHello의 SNI |
| Follow TCP Stream | 대화가 읽힘 | 읽을 수 없는 바이트 |

이것이 Part 6에서 배운 "HTTPS는 내용을 숨기지만 통신 사실과 도메인은 숨기지 않는다"를 패킷으로 확인한 결과입니다. TLS 패킷은 05 레슨에서 자세히 펼칩니다.

## 자주 하는 오해

- **많이 하는 생각**: 사이트를 열면 DNS 질문이 언제나 하나 나간다.
  **실제로는**: 캐시에 있으면 질문이 안 나가고, 없으면 A · AAAA(브라우저는 HTTPS 타입도) 질문이 여러 개 나갑니다. 페이지 안의 이미지 · 광고 서버 이름도 각각 조회합니다.
- **많이 하는 생각**: Wireshark에서 HTTP가 안 보이면 HTTP 통신이 없었던 것이다.
  **실제로는**: HTTPS라서 암호화되었거나, 80이 아닌 포트를 써서 Wireshark가 HTTP로 인식하지 못했을 수 있습니다. 비표준 포트는 오른쪽 클릭 → Decode As로 프로토콜을 지정할 수 있습니다.
- **많이 하는 생각**: 상세 창의 모든 값은 패킷에 실제로 들어 있다.
  **실제로는**: 대괄호(`[ ]`)로 표시된 값은 Wireshark가 계산해 덧붙인 분석 정보입니다.
- **많이 하는 생각**: DNS 서버 주소가 공유기로 보이면 공유기가 모든 이름을 알고 있다.
  **실제로는**: 공유기는 대개 받은 질문을 ISP 등의 DNS 서버로 전달(중계)하고 응답을 돌려줄 뿐입니다.

## 직접 해 보기

**1. ⭐ DNS 질문 · 응답 짝 찾기**
위 절차로 캡처하고 `dns` 필터에서 example.com의 A 질문과 응답을 찾아 Transaction ID가 같은지 확인합니다.

::: details 정답 보기
질문과 응답의 Info 열에 같은 16진수 번호(예: `0x7c1e`)가 보입니다. 질문 패킷의 `[Response In: N]`을 클릭하면 응답 패킷으로 바로 이동합니다.
:::

**2. ⭐ DNS 응답 시간 읽기**
응답 패킷의 `[Time: ...]` 값을 읽고, 같은 이름을 다시 조회했을 때(캐시를 비우지 않고) 패킷이 나가는지 확인합니다.

::: details 정답 보기
처음 조회는 수 ms~수십 ms가 일반적입니다. 캐시를 비우지 않고 다시 `curl.exe`를 실행하면 DNS 패킷이 아예 나가지 않는 것을 볼 수 있습니다(OS 캐시에서 답함). `Resolve-DnsName example.com`으로 직접 조회하면 캐시 여부와 상관없이 질문이 나가는 경우가 있습니다.
:::

**3. ⭐⭐ TTL 확인하기**
DNS 응답의 Answers를 펼쳐 TTL 값을 찾고, `Resolve-DnsName example.com`의 출력 `TTL` 열과 비교합니다.

::: details 정답 보기
```powershell
PS> Resolve-DnsName example.com -Type A
```
`Name`, `Type`, `TTL`, `Section`, `IPAddress` 열이 나옵니다. TTL은 캐시에 머문 시간만큼 줄어든 값으로 보이므로 Wireshark의 값과 조금 다를 수 있습니다.
:::

**4. ⭐⭐ HTTP 요청 헤더 읽기**
`http` 필터에서 GET 요청을 골라 Host · User-Agent · Accept 헤더 값을 읽고, Follow TCP Stream으로 같은 내용을 확인합니다.

::: details 정답 보기
`Host: example.com`, `User-Agent: curl/버전`, `Accept: */*`가 보입니다. Follow TCP Stream 창에서는 빨간색(클라이언트) 부분에 같은 글자가 나옵니다. 표시 필터는 `tcp.stream eq 번호`로 바뀝니다.
:::

**5. ⭐⭐⭐ HTTP와 HTTPS 비교표 채우기**
`http://example.com`과 `https://example.com`을 각각 캡처해, 위의 비교표 항목을 내 캡처 결과로 직접 채웁니다. HTTPS 캡처에서 example.com이라는 글자가 보이는 패킷을 모두 찾습니다.

::: details 정답 보기
HTTPS 캡처에서 example.com 글자는 (1) DNS 질문 · 응답과 (2) TLS ClientHello의 SNI에서 보입니다. TLS 1.3이라면 서버 인증서는 암호화되어 보이지 않습니다. 찾는 필터 예시는 다음과 같습니다.
```text
frame contains "example.com"
```
`frame contains`는 패킷 전체 바이트에서 문자열을 찾는 필터입니다.
:::

## 확인 퀴즈

**1.** DNS 질문과 응답을 짝짓는 데 쓰는 필드는 무엇입니까?

::: details 정답 보기
Transaction ID입니다.
:::

**2.** 상세 창에서 대괄호로 둘러싸인 항목은 무엇을 뜻합니까?

::: details 정답 보기
패킷에 실제로 들어 있는 값이 아니라 Wireshark가 계산 · 분석해서 덧붙인 정보입니다.
:::

**3.** Follow TCP Stream을 하면 표시 필터는 어떻게 바뀝니까?

::: details 정답 보기
`tcp.stream eq N`(N은 그 연결의 번호)으로 바뀌어 그 TCP 연결의 패킷만 보입니다.
:::

**4.** HTTPS 캡처에서 `http` 필터를 넣으면 아무것도 안 나오는 이유는 무엇입니까?

::: details 정답 보기
HTTP 내용이 TLS로 암호화되어 Wireshark가 HTTP로 해석할 수 없기 때문입니다.
:::

## 정리

- DNS 캐시를 비우고 `curl.exe` 한 번으로 실습하면 DNS → TCP → HTTP 흐름이 깔끔하게 잡힙니다.
- DNS 패킷은 Transaction ID로 질문 · 응답을 짝짓고, Flags · Queries · Answers · TTL을 펼쳐 읽습니다.
- 평문 HTTP는 요청 줄 · 헤더 · 본문이 패킷에 그대로 들어 있어 누구나 읽을 수 있습니다.
- Follow TCP Stream은 한 연결의 대화를 이어 붙여 보여 주고, 필터를 `tcp.stream eq N`으로 바꿉니다.
- HTTPS 캡처에서는 DNS와 SNI로 도메인이 보이지만 HTTP 내용은 `Application Data`로만 보입니다.

## 다음 단계

HTTP 아래에서 연결을 맺고 데이터를 확실히 전달한 것은 TCP입니다. [TCP 핸드셰이크와 재전송 캡처 읽기](./04-tcp-capture)에서 TCP 헤더를 자세히 펼칩니다.
