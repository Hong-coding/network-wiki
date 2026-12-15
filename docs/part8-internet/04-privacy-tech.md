---
title: '프라이버시 기술: DoH · DoT · ECH'
---

# 프라이버시 기술: DoH · DoT · ECH

<LessonMeta level="고급" :minutes="40" prev="DNS 변조 · IP 차단 · HTTP 차단 · SNI 필터링이 각각 어느 계층에서 무엇을 보고 동작하는지 배웠습니다." />

## 이번에 배울 것

- 기존 DNS(Do53)가 경로에 드러내는 정보
- DoT(DNS over TLS)와 DoH(DNS over HTTPS)가 DNS를 암호화하는 방식과 차이
- ECH(Encrypted Client Hello)가 TLS의 SNI를 가리는 원리
- ECH 설정을 실어 나르는 DNS의 HTTPS 레코드(type 65)
- 이 기술들을 모두 써도 **여전히 보이는 것**(IP 주소, 트래픽 양 · 시간 등)
- 내 PC에서 DoH 질의, HTTPS 레코드, `sni=` 값을 관찰하기

## 먼저 알아 둘 것

- [앞 레슨](./03-blocking-mechanisms)에서 DNS 질의와 SNI가 평문이라 차단 · 관찰에 쓰인다는 것을 봤습니다.
- [TLS 핸드셰이크](../part6-security/03-tls-handshake)와 [공개키 암호](../part6-security/01-crypto-basics)의 기본 흐름을 알아야 합니다.
- [DNS 레코드와 nslookup · Resolve-DnsName](../part5-application/02-dns-records)에서 레코드 종류를 지정해 조회하는 법을 배웠습니다.

## 비유로 이해하기

앞 레슨의 검문소 비유를 이어 갑니다.

- **DoT · DoH**는 "그 가게 주소가 어디죠?"라는 질문을 **봉투에 넣어 봉한 뒤** 믿을 만한 안내소에 보내는 것입니다. 검문소는 질문 내용을 읽을 수 없고, 가짜 답을 끼워 넣기도 어렵습니다.
- **ECH**는 편지 봉투 겉면의 받는 사람 이름을 **"○○ 빌딩 관리실"** 처럼 건물 대표 이름으로만 적고, 진짜 받는 사람 이름은 봉투 안쪽 작은 봉투에 넣어 봉하는 것입니다. 관리실(서버 쪽)만 안쪽 봉투를 열 수 있습니다.

하지만 어떤 봉투를 쓰든 **편지가 어느 건물(IP 주소)로 가는지**는 우체국이 알아야 배달할 수 있습니다. 이 점은 바뀌지 않습니다.

## 개념 설명

### 기존 DNS가 드러내는 것

```mermaid
sequenceDiagram
  participant P as 내 PC
  participant N as 경로 중간 (공유기 · ISP)
  participant R as DNS 리졸버
  P->>N: UDP 53 질의 www.example.com (평문)
  N->>R: 그대로 전달 (내용이 보임)
  R-->>N: 응답 198.51.100.20 (평문)
  N-->>P: 그대로 전달 (바꿔치기 가능)
```

기존 DNS는 흔히 Do53(DNS over port 53)이라고 부릅니다. 질의와 응답이 UDP 53번 포트로 **암호화 없이** 오가므로, 경로에 있는 누구든 내가 어떤 이름을 묻는지 볼 수 있고, 응답을 바꿔치기할 수도 있습니다. DNSSEC(DNS 응답에 서명을 붙이는 기술)은 바꿔치기를 **검출**하는 데 도움이 되지만, 질의 내용을 **숨기지는** 않습니다.

### DoT와 DoH

```mermaid
flowchart LR
  pc["내 PC"] -->|"Do53 UDP 53<br/>평문"| r1["리졸버"]
  pc -->|"DoT TCP 853<br/>TLS로 암호화"| r2["리졸버"]
  pc -->|"DoH TCP 443<br/>HTTPS로 암호화"| r3["리졸버"]
```

| 구분 | 포트 | 감싸는 방식 | 표준 | 특징 |
|---|---|---|---|---|
| Do53 | UDP · TCP 53 | 없음 | 기존 DNS | 평문 |
| DoT | TCP 853 | DNS 메시지를 TLS로 | RFC 7858 | 전용 포트라 DNS 트래픽인 것은 구분됨 |
| DoH | TCP 443 (HTTP/2 · HTTP/3) | DNS 메시지를 HTTPS 요청 본문으로 | RFC 8484 | 일반 HTTPS 트래픽과 섞여 구분이 어려움 |

- **DoT**는 853번이라는 전용 포트를 쓰므로 네트워크 관리자가 "DNS 트래픽이 있다"는 사실은 알 수 있고, 포트를 막으면 쓸 수 없습니다.
- **DoH**는 웹과 같은 443번 포트로 HTTPS 요청을 보내므로 다른 웹 트래픽과 겉으로 구분하기 어렵습니다. 대신 회사 · 학교의 DNS 기반 보안 필터를 우회하게 되어 관리 측면의 논쟁도 있습니다.

둘 다 **나와 리졸버 사이** 구간만 암호화합니다. 리졸버 자체는 내가 무엇을 물었는지 압니다. 그래서 DoH · DoT를 쓸 때는 **어느 리졸버를 믿을지**가 중요해집니다.

지원 현황(2026년 기준으로 알려진 내용이며, 최신 문서를 확인하세요):

- 주요 브라우저(Firefox, Chrome, Edge 등)는 DoH 설정을 제공하는 것으로 알려져 있습니다.
- Windows 11은 운영체제 수준에서 DoH를 지원하는 것으로 알려져 있습니다. Android는 "개인 DNS" 이름으로 DoT를 지원합니다.

### 내 PC에서 확인하기 1: Windows가 아는 DoH 서버 목록

Windows 11에서는 DoH 템플릿이 알려진 서버 목록을 읽기 전용으로 볼 수 있습니다(설정을 바꾸지 않습니다).

```powershell
PS> Get-DnsClientDohServerAddress | Select-Object -First 4
```

```text
ServerAddress   AllowFallbackToUdp AutoUpgrade DohTemplate
-------------   ------------------ ----------- -----------
149.112.112.112 False              False       https://dns.quad9.net/dns-query
9.9.9.9         False              False       https://dns.quad9.net/dns-query
8.8.8.8         False              False       https://dns.google/dns-query
8.8.4.4         False              False       https://dns.google/dns-query
```

이 목록에 있는 서버 주소를 DNS 서버로 지정하면 Windows가 해당 템플릿 주소로 DoH를 쓸 수 있다는 뜻입니다. Windows 10 등 이 명령이 없는 버전에서는 오류가 납니다.

::: warning 설정 변경은 이 레슨에서 하지 않습니다
DNS 서버 · DoH 설정을 바꾸면 회사망 정책이나 내부 도메인 조회에 영향을 줄 수 있습니다. 바꿔 보고 싶다면 집 PC에서, 바꾸기 전 설정(`ipconfig /all`의 DNS 서버 줄)을 적어 두고 하세요. 되돌릴 때는 설정 앱의 DNS 서버 할당을 "자동(DHCP)"으로 돌립니다.
:::

### 내 PC에서 확인하기 2: DoH로 직접 물어보기

DoH는 결국 HTTPS 요청이므로 `curl.exe`로 직접 보낼 수 있습니다. 일부 공개 리졸버는 사람이 읽기 쉬운 JSON 형식도 제공합니다.

```powershell
PS> curl.exe -s -H "accept: application/dns-json" "https://cloudflare-dns.com/dns-query?name=example.com&type=A"
```

```text
{"Status":0,"TC":false,"RD":true,"RA":true,"AD":true,"CD":false,"Question":[{"name":"example.com","type":1}],"Answer":[{"name":"example.com","type":1,"TTL":291,"data":"198.51.100.20"}]}
```

`"Status":0`은 정상 응답(NOERROR), `"type":1`은 A 레코드입니다(주소는 예시 값으로 바꿨습니다). 이 요청을 Wireshark로 캡처하면 DNS 패킷(`dns` 필터)은 보이지 않고, `cloudflare-dns.com`으로 가는 TLS 연결만 보입니다. 이것이 DoH가 경로에서 보이는 모습입니다. 다만 이 연결의 ClientHello SNI에는 `cloudflare-dns.com`이 보이므로 "DoH를 쓰고 있다"는 사실 자체는 드러날 수 있습니다.

### ECH: SNI를 가리는 기술

```mermaid
sequenceDiagram
  participant P as 브라우저
  participant D as DNS (DoH)
  participant S as 서버 (CDN 엣지)
  P->>D: www.example.com HTTPS 레코드 질의
  D-->>P: ech 설정(서버 공개키) + 주소 힌트
  P->>S: ClientHello 바깥 SNI는 공용 이름, 안쪽은 암호화
  Note over S: 개인키로 안쪽 ClientHello 복호화
  S-->>P: 진짜 서버 이름으로 핸드셰이크 계속
```

ECH(Encrypted Client Hello)는 TLS ClientHello를 **바깥(outer)과 안쪽(inner) 두 겹**으로 만듭니다.

1. 서버는 ECH용 공개키를 DNS의 **HTTPS 레코드**에 미리 올려 둡니다.
2. 브라우저는 접속 전에 HTTPS 레코드를 조회해 이 공개키를 얻습니다.
3. 진짜 서버 이름이 든 **안쪽 ClientHello**를 그 공개키로 암호화해 넣고, **바깥 ClientHello**의 SNI에는 여러 사이트가 함께 쓰는 공용 이름(예: CDN의 대표 이름)을 적습니다.
4. 서버는 개인키로 안쪽을 풀어 진짜 사이트로 연결합니다.

경로 중간에서는 바깥 SNI의 공용 이름만 보이므로, 앞 레슨의 SNI 필터링이 개별 사이트를 구분하기 어려워집니다. ECH는 IETF에서 표준화가 진행되어 온 기술이고, TLS 1.3에서만 씁니다. 브라우저와 일부 CDN이 지원을 시작했다고 알려져 있지만, 지원 범위와 기본 활성화 여부는 계속 바뀌므로 각 브라우저 · CDN의 최신 문서를 확인합니다.

ECH가 효과를 내려면 **DNS 질의도 암호화**되어 있어야 합니다. HTTPS 레코드를 평문 DNS로 받으면 그 질의에서 이름이 드러나기 때문입니다. 그래서 ECH는 보통 DoH와 함께 씁니다.

### HTTPS 레코드(type 65)

HTTPS 레코드는 RFC 9460에 정의된 DNS 레코드로, 번호는 65입니다. 서버가 지원하는 프로토콜(`alpn`), 주소 힌트(`ipv4hint` · `ipv6hint`), ECH 설정(`ech`)을 한 번에 알려 줍니다. 브라우저는 이를 보고 처음부터 HTTP/3로 연결하거나 ECH를 쓸 수 있습니다.

`nslookup`에서 레코드 번호로 물어볼 수 있지만, **Windows의 `nslookup` 버전에 따라 이 형식을 지원하지 않습니다.**

```powershell
PS> nslookup -type=TYPE65 crypto.cloudflare.com 1.1.1.1
```

```text
...
unknown query type: TYPE65
```

위처럼 `unknown query type`이 나오면, 앞에서 쓴 DoH JSON 방식으로 대신 확인할 수 있습니다. `Resolve-DnsName`도 레코드 종류 목록에 65가 없어 쓸 수 없었습니다(Windows 11 기준 확인).

```powershell
PS> curl.exe -s -H "accept: application/dns-json" "https://cloudflare-dns.com/dns-query?name=crypto.cloudflare.com&type=HTTPS"
```

```text
{"Status":0,...,"Answer":[{"name":"crypto.cloudflare.com","type":65,"TTL":83,"data":"1 . alpn=h2 ipv4hint=198.51.100.37,198.51.100.38 ech=AEX+DQBBMAAgACAv...AAA= ipv6hint=2001:db8::689,2001:db8::789"}]}
```

| 필드 | 뜻 |
|---|---|
| `1 .` | 우선순위 1, 대상은 자기 자신(`.`) |
| `alpn=h2` | HTTP/2를 지원 |
| `ipv4hint` · `ipv6hint` | A · AAAA 조회 없이도 쓸 수 있는 주소 힌트 |
| `ech=...` | ECH 설정(공개키 등)을 Base64로 인코딩한 값 |

출력의 주소는 문서용 주소로 바꿨고, 긴 `ech` 값과 앞부분 필드는 `...`로 줄였습니다. `crypto.cloudflare.com`은 Cloudflare가 ECH 시험용으로 안내해 온 주소로 알려져 있으며, 바뀔 수 있습니다.

### 내 PC에서 확인하기 3: sni=plaintext와 sni=encrypted

[CDN 레슨](./02-cdn)에서 본 `cdn-cgi/trace`에는 `sni=` 줄이 있습니다.

```powershell
PS> curl.exe -s https://crypto.cloudflare.com/cdn-cgi/trace
```

```text
...
tls=TLSv1.3
sni=plaintext
...
```

Windows에 들어 있는 `curl.exe`는 ECH를 쓰지 않으므로 `sni=plaintext`가 나옵니다. 같은 주소를 **ECH를 지원하고 DoH가 켜진 브라우저**로 열면 `sni=encrypted`가 나오는 것으로 알려져 있습니다. 브라우저에서 결과를 볼 때도 `ip=` 줄(내 공인 IP)은 공유하지 않습니다.

### 그래도 보이는 것

```mermaid
flowchart TD
  vis["경로 중간에서 볼 수 있는 정보"]
  vis --> ip["목적지 IP 주소<br/>(항상 보임)"]
  vis --> meta["패킷 크기 · 시간 · 양"]
  vis --> outer["ECH 바깥 SNI의 공용 이름"]
  vis --> res["DoH 리졸버의 이름 · 주소"]
  hidden["가려지는 정보"] --> q["DNS 질의 이름 (DoH · DoT)"]
  hidden --> sni["진짜 서버 이름 (ECH)"]
  hidden --> body["HTTP 내용 (TLS)"]
```

| 기술 | 가리는 것 | 여전히 보이는 것 |
|---|---|---|
| TLS(HTTPS) | URL 경로, 헤더, 본문 | DNS 질의, IP, SNI |
| + DoH · DoT | DNS 질의 이름(경로에서) | IP, SNI, 리졸버가 보는 질의 |
| + ECH | 진짜 SNI | IP, 바깥 SNI, 트래픽 양 · 시간 |

**IP 주소는 어떤 기술로도 가려지지 않습니다.** 라우터가 패킷을 배달하려면 목적지 IP를 읽어야 하기 때문입니다. 한 IP에 한 사이트만 있다면 IP만으로도 어디 가는지 알 수 있습니다. ECH의 효과는 CDN처럼 **한 IP를 수많은 사이트가 함께 쓰는 환경**에서 커집니다. 또 패킷 크기 · 순서 · 시간 패턴으로 사이트를 추정하는 연구(트래픽 분석)도 있습니다.

## 자주 하는 오해

- **많이 하는 생각**: DoH를 켜면 아무도 내가 어디 접속하는지 모른다.
  **실제로는**: DNS 질의만 경로에서 가려질 뿐, 목적지 IP와 (ECH 없으면) SNI는 그대로 보입니다. 리졸버 운영자는 질의를 봅니다.
- **많이 하는 생각**: DoH와 DoT는 보안 수준이 다르다.
  **실제로는**: 둘 다 TLS로 암호화합니다. 차이는 포트와 겉모습(전용 포트 853 대 일반 HTTPS 443)입니다.
- **많이 하는 생각**: ECH는 서버만 켜면 된다.
  **실제로는**: 서버(HTTPS 레코드 게시) · 클라이언트(브라우저 지원) · 암호화된 DNS가 모두 맞아야 동작합니다.
- **많이 하는 생각**: ECH를 쓰면 SNI가 아예 없다.
  **실제로는**: 바깥 ClientHello에 공용 이름이 든 SNI가 있습니다. 진짜 이름만 안쪽에 암호화됩니다.

## 직접 해 보기

**1. ⭐** DoT와 DoH가 쓰는 포트를 각각 적고, 경로 관리자 입장에서 어느 쪽이 더 구분하기 어려운지 말하세요.

::: details 정답 보기
DoT는 TCP 853, DoH는 TCP 443입니다. DoH가 일반 HTTPS 트래픽과 같은 포트 · 형식이라 구분하기 더 어렵습니다.
:::

**2. ⭐** DoH JSON 방식으로 `example.com`의 AAAA 레코드를 조회하세요.

::: details 정답 보기
```powershell
PS> curl.exe -s -H "accept: application/dns-json" "https://cloudflare-dns.com/dns-query?name=example.com&type=AAAA"
```
`"type":28`인 답이 나오면 AAAA 레코드입니다. IPv6 주소가 없는 이름이면 `Answer`가 없을 수 있습니다.
:::

**3. ⭐⭐** Wireshark로 캡처를 켠 상태에서 위 DoH 명령과 `nslookup example.com`을 각각 실행하고, 표시 필터 `dns`와 `tls.handshake.extensions_server_name`으로 무엇이 보이는지 비교하세요.

::: details 정답 보기
`nslookup`은 `dns` 필터에 질의 이름 `example.com`이 평문으로 보입니다. DoH 요청은 `dns` 필터에 나오지 않고, TLS ClientHello의 SNI에 `cloudflare-dns.com`만 보입니다. 즉 "어느 이름을 물었는지"는 가려지고 "DoH 서버에 연결했다"는 사실은 보입니다. 캡처는 내 PC에서만 합니다.
:::

**4. ⭐⭐** `crypto.cloudflare.com`의 HTTPS 레코드를 조회해 `alpn`과 `ech` 값이 있는지 확인하세요. `nslookup -type=TYPE65`가 안 되면 어떻게 하나요?

::: details 정답 보기
DoH JSON 방식으로 `type=HTTPS`를 지정해 조회합니다. `data`에 `alpn=` · `ech=`가 보이면 HTTPS 레코드에 ECH 설정이 게시된 것입니다. 결과는 시점에 따라 바뀔 수 있습니다.
:::

**5. ⭐⭐⭐** DoH와 ECH를 모두 쓰는데도 경로 관리자가 내가 특정 사이트에 접속한다고 추정할 수 있는 경우를 두 가지 말하세요.

::: details 정답 보기
(1) 그 사이트가 CDN을 쓰지 않고 전용 IP를 쓰는 경우, 목적지 IP만으로 알 수 있습니다. (2) 패킷 크기 · 순서 · 시간 패턴이 특정 사이트와 비슷한 경우 트래픽 분석으로 추정할 수 있습니다. 그 밖에 바깥 SNI의 공용 이름이 특정 서비스만 쓰는 이름이라면 그것도 단서가 됩니다.
:::

## 확인 퀴즈

**1.** DNSSEC과 DoH의 목적 차이는 무엇인가요?

::: details 정답 보기
DNSSEC은 응답에 서명을 붙여 바꿔치기를 검출하는 기술(무결성)이고, DoH는 질의 · 응답을 암호화해 경로에서 내용을 가리는 기술(기밀성)입니다.
:::

**2.** ECH의 공개키는 어디에서 얻나요?

::: details 정답 보기
DNS의 HTTPS 레코드(type 65)의 `ech` 값에서 얻습니다.
:::

**3.** DoH · DoT · ECH를 모두 써도 가려지지 않는 정보 하나를 말하고, 그 이유를 설명하세요.

::: details 정답 보기
목적지 IP 주소입니다. 라우터가 패킷을 배달하려면 IP 헤더의 목적지 주소를 읽어야 하므로 암호화할 수 없습니다.
:::

**4.** ECH가 DoH와 함께 쓰여야 효과가 큰 이유는 무엇인가요?

::: details 정답 보기
HTTPS 레코드를 평문 DNS로 조회하면 그 질의에서 접속하려는 이름이 드러나 SNI를 가린 의미가 줄어들기 때문입니다.
:::

## 정리

- 기존 DNS(Do53)는 평문이라 질의가 보이고 바꿔치기도 가능합니다.
- DoT(853)와 DoH(443)는 나와 리졸버 사이를 TLS로 암호화하지만, 리졸버는 질의를 봅니다.
- ECH는 ClientHello를 두 겹으로 만들어 진짜 SNI를 암호화하고, 공개키는 HTTPS 레코드(type 65)로 받습니다.
- 목적지 IP와 트래픽 양 · 시간 패턴은 어떤 기술로도 가려지지 않습니다.
- `curl.exe`로 DoH 질의, HTTPS 레코드, `cdn-cgi/trace`의 `sni=` 값을 관찰할 수 있습니다. 지원 현황은 계속 바뀌므로 최신 문서를 확인합니다.

## 다음 단계

차단과 프라이버시 기술을 연구자들은 어떻게 측정할까요? [인터넷 측정 연구와 실습 윤리](./05-measurement)로 넘어갑니다.
