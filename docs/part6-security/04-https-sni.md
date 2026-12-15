---
title: 'HTTPS와 SNI: 암호화해도 보이는 것'
---

# HTTPS와 SNI: 암호화해도 보이는 것

<LessonMeta level="고급" :minutes="35" prev="TLS 1.2와 1.3 핸드셰이크의 메시지 순서와 차이를 따라가 봤습니다." />

## 이번에 배울 것

- HTTPS로 접속할 때 숨겨지는 정보와 보이는 정보
- SNI(Server Name Indication)가 왜 필요한지: 한 IP에 여러 사이트
- SNI가 평문으로 보이는 이유와 ECH(Encrypted Client Hello)
- DNS 조회 · IP 주소 · 통신량이 알려 주는 것(메타데이터)
- HSTS와 HTTP → HTTPS 리다이렉트
- `curl.exe --resolve`로 SNI와 Host를 직접 다뤄 보기

## 먼저 알아 둘 것

- HTTPS = HTTP + TLS이며 기본 포트는 443입니다(앞 레슨).
- 하나의 서버(IP)에서 여러 웹사이트를 운영하고, HTTP의 `Host` 헤더로 어떤 사이트를 원하는지 구분한다는 것을 [Part 5](../part5-application/03-http-basics)에서 봤습니다.
- **메타데이터**(metadata)는 "내용"이 아니라 "누가 · 언제 · 어디와 · 얼마나" 통신했는지에 관한 정보입니다.

## 비유로 이해하기

HTTPS는 **불투명한 봉투에 넣은 편지**입니다.

- 우체국(ISP, 공유기, 중간 장비)은 봉투 속 편지 내용을 읽을 수 없습니다. → URL 경로, 검색어, 쿠키, 비밀번호, 페이지 내용
- 하지만 **봉투 겉면**은 배달을 위해 보여야 합니다. → 보내는 사람과 받는 사람의 IP 주소, 포트
- 그리고 큰 빌딩(한 IP에 여러 사이트가 있는 서버)으로 가는 편지라서, 빌딩 경비실이 어느 회사로 올려 보낼지 알 수 있게 **겉봉에 회사 이름을 적어 둡니다.** → SNI
- 봉투의 두께와 보낸 시각도 보입니다. → 통신량과 시간

ECH는 이 "회사 이름"까지 봉투 안쪽의 작은 봉투에 넣고, 겉봉에는 빌딩 이름만 적는 방식이라고 볼 수 있습니다.

## 개념 설명

### 보이는 것과 보이지 않는 것

```mermaid
flowchart LR
  subgraph vis["중간에서 보이는 것"]
    v1["출발 · 목적지 IP와 포트"]
    v2["DNS 조회 내용<br/>평문 DNS일 때"]
    v3["SNI 도메인 이름"]
    v4["통신량 · 시각 · 패킷 크기"]
  end
  subgraph hid["암호화되어 안 보이는 것"]
    h1["URL 경로와 쿼리"]
    h2["HTTP 헤더 · 쿠키"]
    h3["요청 · 응답 본문"]
    h4["TLS 1.3의 서버 인증서"]
  end
```

`https://example.com/search?q=network`에 접속할 때를 기준으로, 그림의 왼쪽은 공유기 · ISP · 회사 네트워크 장비가 볼 수 있는 정보이고, 오른쪽은 TLS가 숨겨 주는 정보입니다. 즉 중간에서는 "이 PC가 `example.com`(203.0.113.10)에 접속해 약 2MB를 받았다"는 알 수 있지만, `/search?q=network`라는 경로나 검색어, 로그인 쿠키는 알 수 없습니다.

| 정보 | HTTP | HTTPS(TLS 1.3) | HTTPS + ECH + 암호화 DNS |
|---|---|---|---|
| 목적지 IP · 포트 | 보임 | 보임 | 보임 |
| 도메인 이름 | 보임(Host 헤더) | 보임(SNI, DNS) | 대체로 숨김 |
| URL 경로 · 쿼리 | 보임 | 숨김 | 숨김 |
| 헤더 · 쿠키 · 본문 | 보임 | 숨김 | 숨김 |
| 통신량 · 시간 | 보임 | 보임 | 보임 |

마지막 열에서도 IP와 통신량은 남습니다. IP로 어떤 서비스인지 짐작할 수 있는 경우가 있고, 통신량 패턴(크기 · 간격)으로 대략의 행동을 추측하는 연구도 있는 것으로 알려져 있습니다. **HTTPS는 내용을 숨기지, 통신했다는 사실을 숨기지 않습니다.**

### SNI가 필요한 이유: 한 IP에 여러 사이트

```mermaid
sequenceDiagram
  participant C as 내 PC
  participant S as 서버 203.0.113.10
  Note over S: a.example과 b.example 인증서를 둘 다 가짐
  C->>S: TCP 연결 443
  C->>S: ClientHello, SNI=b.example
  Note over S: SNI를 보고 b.example 인증서 선택
  S->>C: ServerHello, b.example 인증서
  C->>S: 암호화된 GET, Host=b.example
```

HTTP 시절에는 `Host` 헤더를 보고 어느 사이트인지 골랐습니다. 하지만 HTTPS에서는 `Host` 헤더가 **TLS로 암호화된 뒤에야** 전송됩니다. 그런데 서버는 TLS 핸드셰이크 도중에 **어느 사이트의 인증서를 보낼지** 먼저 정해야 합니다. 순서가 꼬이는 것입니다.

**SNI**(Server Name Indication)는 이 문제를 풀기 위해 ClientHello에 "제가 접속하려는 이름은 `b.example`입니다"를 적어 보내는 TLS 확장입니다. 그림처럼 서버는 SNI를 보고 맞는 인증서를 골라 보냅니다. 덕분에 IPv4 주소 하나로 수많은 HTTPS 사이트를 운영할 수 있게 되었고, CDN · 클라우드 · 웹 호스팅이 모두 이 방식에 기대고 있습니다.

문제는 ClientHello가 **암호 키가 정해지기 전에** 보내는 메시지라는 점입니다. 그래서 TLS 1.2든 1.3이든 SNI는 **평문**으로 보입니다. 네트워크 관리자는 SNI를 보고 "이 PC가 어떤 사이트에 접속하는지"를 알 수 있고, 반대로 이 값을 기준으로 특정 사이트 접속을 막는 장비도 있습니다(Part 8에서 동작 원리를 다룹니다).

### DNS도 도메인을 알려 준다

HTTPS 연결 전에 PC는 먼저 DNS로 `example.com`의 IP를 물어봅니다. 기본 DNS(UDP 53번 포트)는 **암호화되지 않으므로**, SNI를 숨겨도 DNS 질문에서 도메인 이름이 드러납니다. 이를 막기 위해 DNS를 HTTPS로 감싸는 **DoH**(DNS over HTTPS), TLS로 감싸는 **DoT**(DNS over TLS)가 있습니다. Windows 11은 설정에서 DoH를 켤 수 있고, 주요 브라우저도 자체 DoH 옵션을 제공합니다. 자세한 내용은 [Part 8 프라이버시 기술](../part8-internet/04-privacy-tech)에서 다룹니다.

```mermaid
flowchart LR
  pc["내 PC"] -->|"1 DNS 질문 example.com<br/>평문 UDP 53"| dns["DNS 서버"]
  pc -->|"2 TCP 443 연결"| sv["203.0.113.10"]
  pc -->|"3 ClientHello SNI=example.com<br/>평문"| sv
  pc -->|"4 암호화된 HTTP"| sv
```

한 번의 HTTPS 접속에서 도메인 이름이 드러나는 곳은 그림의 1번(DNS)과 3번(SNI) 두 군데이고, 2번에서는 IP가 드러납니다. 4번부터는 내용이 암호화됩니다. 도메인을 숨기려면 1번은 DoH · DoT로, 3번은 ECH로 각각 가려야 합니다.

### ECH: ClientHello 암호화

**ECH**(Encrypted Client Hello)는 ClientHello를 두 겹으로 만드는 TLS 확장입니다.

| 부분 | 내용 |
|---|---|
| 바깥 ClientHello(평문) | SNI에 **공용 이름**(예: CDN 회사의 공통 이름)을 적음 |
| 안쪽 ClientHello(암호화) | 진짜 SNI(`b.example`)와 나머지 확장 |

암호화에 쓸 공개키는 DNS의 **HTTPS 레코드**로 미리 받아 옵니다. 그래서 ECH는 사실상 암호화 DNS(DoH 등)와 함께 써야 의미가 있습니다. 같은 공용 이름 뒤에 많은 사이트가 함께 있어야 숨는 효과가 생기므로, 주로 대형 CDN에서 쓰입니다.

::: info ECH 지원 현황
ECH는 주요 브라우저와 일부 CDN에서 지원을 시작한 것으로 알려져 있지만, 서버 · 브라우저 · 네트워크 환경에 따라 실제로 쓰이는지가 달라집니다. 표준화 진행 상황과 지원 여부는 각 브라우저 · CDN의 공식 문서를 확인합니다. Part 7에서 Wireshark로 내 연결의 SNI를 직접 볼 수 있습니다.
:::

### HSTS와 HTTPS 강제

사용자가 주소창에 `example.com`만 치면 브라우저는 예전에는 `http://`로 먼저 접속했습니다. 서버가 `301`로 `https://`로 보내 주더라도, **첫 HTTP 요청**은 평문이라 중간에서 가로채 HTTPS로 넘어가지 못하게 막는 공격(SSL stripping)이 가능했습니다.

**HSTS**(HTTP Strict Transport Security)는 서버가 HTTPS 응답에 `Strict-Transport-Security` 헤더를 넣어 "앞으로 정해진 기간 동안 이 도메인은 HTTPS로만 접속하라"고 브라우저에게 기억시키는 방법입니다. 브라우저 회사가 관리하는 **HSTS 프리로드 목록**에 오른 도메인은 처음 접속부터 HTTPS를 씁니다. HSTS가 걸린 사이트에서는 인증서 오류가 나도 "계속 진행" 버튼이 나오지 않습니다.

```powershell
PS> curl.exe -sI https://example.com | Select-String -Pattern "strict-transport"
```

사이트가 HSTS를 쓰면 `Strict-Transport-Security: max-age=...` 같은 줄이 나오고, 쓰지 않으면 아무것도 나오지 않습니다. `-I`는 헤더만 요청하는 옵션입니다.

### curl로 SNI와 Host 분리해 보기

`curl.exe --resolve 이름:포트:IP`는 DNS를 묻지 않고 지정한 IP로 접속하되, **SNI와 Host 헤더에는 원래 이름을 넣습니다.** "DNS가 다른 IP를 알려 준 상황"이나 "새 서버로 옮기기 전 미리 확인"을 흉내 낼 때 씁니다.

```powershell
PS> curl.exe -sv -o NUL --resolve example.com:443:203.0.113.10 https://example.com
```

```text
* Added example.com:443:203.0.113.10 to DNS cache
* Hostname example.com was found in DNS cache
*   Trying 203.0.113.10:443...
...
> GET / HTTP/1.1
> Host: example.com
...
```

예시 IP이므로 실제로는 접속이 되지 않습니다. 직접 해 볼 때는 `Resolve-DnsName example.com`으로 얻은 실제 IP를 넣습니다. 반대로 IP로 직접 접속(`https://203.0.113.10`)하면 SNI에 이름이 없어서 서버가 기본 인증서를 보내고, 인증서 이름 불일치 오류가 나는 경우가 많습니다.

## 자주 하는 오해

- **많이 하는 생각**: HTTPS면 내가 어떤 사이트에 갔는지 아무도 모른다.
  **실제로는**: IP 주소, DNS 질문, SNI로 어떤 도메인에 접속했는지 보입니다. 숨겨지는 것은 그 사이트 안에서 본 페이지(경로)와 내용입니다.
- **많이 하는 생각**: 시크릿 · InPrivate 모드를 쓰면 네트워크에서도 안 보인다.
  **실제로는**: 시크릿 모드는 **내 PC에** 방문 기록 · 쿠키를 남기지 않는 기능일 뿐, 네트워크로 나가는 패킷은 똑같습니다.
- **많이 하는 생각**: TLS 1.3은 SNI도 암호화한다.
  **실제로는**: TLS 1.3도 SNI는 평문입니다. SNI를 숨기는 것은 별도 확장인 ECH입니다.
- **많이 하는 생각**: 회사 네트워크에서 HTTPS로 접속하면 회사도 내용을 볼 수 없다.
  **실제로는**: 회사가 PC에 사내 루트 인증서를 설치하고 TLS 검사 프록시를 운영하면 내용을 볼 수 있습니다(다음 레슨). 회사 PC에서는 회사 정책을 따릅니다.

## 직접 해 보기

**1. ⭐ HTTP와 HTTPS 비교표 만들기**
`http://example.com/login?id=hanbit`와 `https://example.com/login?id=hanbit`에 접속할 때 공유기에서 보이는 항목을 각각 적습니다.

::: details 정답 보기
HTTP: IP, 포트 80, 도메인(Host), 경로 `/login`, 쿼리 `id=hanbit`, 헤더 · 쿠키 · 본문 전부. HTTPS: IP, 포트 443, 도메인(SNI · DNS), 통신량만. 경로와 쿼리는 보이지 않습니다.
:::

**2. ⭐ HSTS 헤더 찾기**
자주 쓰는 사이트 두세 곳에 `curl.exe -sI`를 실행해 `Strict-Transport-Security` 헤더가 있는지 확인합니다.

::: details 정답 보기
```powershell
PS> curl.exe -sI https://example.com | Select-String "strict-transport"
```
대형 서비스는 대부분 HSTS를 쓰는 것으로 알려져 있으며 `max-age=31536000`(1년)처럼 긴 값이 흔합니다. `includeSubDomains`, `preload`가 붙어 있으면 하위 도메인 포함, 프리로드 목록 등록 의사를 뜻합니다.
:::

**3. ⭐⭐ --resolve로 실제 IP 지정하기**
`Resolve-DnsName example.com -Type A`로 IP를 확인하고, 그 IP를 `--resolve`에 넣어 접속해 결과가 정상인지 봅니다.

::: details 정답 보기
```powershell
PS> Resolve-DnsName example.com -Type A
PS> curl.exe -sv -o NUL --resolve example.com:443:실제IP https://example.com
```
`HTTP/1.1 200` 같은 정상 응답이 나옵니다. SNI와 Host가 모두 `example.com`이므로 서버가 올바른 인증서를 보냅니다.
:::

**4. ⭐⭐ 도메인이 드러나는 지점 찾기**
암호화 DNS를 쓰지 않는 PC가 HTTPS 사이트에 접속할 때 도메인 이름이 평문으로 드러나는 지점 두 곳과, 각각을 가리는 기술을 짝지어 봅니다.

::: details 정답 보기
DNS 질문 → DoH · DoT, ClientHello의 SNI → ECH. 두 가지를 모두 써도 목적지 IP는 남습니다.
:::

**5. ⭐⭐⭐ SNI 없이 접속하면**
`https://203.0.113.10`처럼 IP로 HTTPS에 접속했을 때 어떤 일이 생기는지, SNI와 인증서 SAN의 관점에서 설명합니다.

::: details 정답 보기
SNI에는 IP 주소를 넣지 않으므로(표준상 SNI는 도메인 이름만) 서버는 어느 사이트인지 모른 채 기본으로 설정된 인증서를 보냅니다. 그 인증서의 SAN에 그 IP가 없으면 이름 불일치 오류가 납니다. CDN은 SNI가 없는 요청을 거부하기도 합니다.
:::

## 확인 퀴즈

**1.** SNI가 ClientHello에 들어가야 하는 이유는 무엇입니까?

::: details 정답 보기
서버가 핸드셰이크 중에 어느 사이트의 인증서를 보낼지 정해야 하는데, Host 헤더는 암호화된 뒤에야 오기 때문입니다.
:::

**2.** HTTPS 연결에서 중간 장비가 알 수 없는 것을 두 가지 고르십시오. (가) 목적지 IP (나) URL 경로 (다) SNI (라) 쿠키 (마) 통신량

::: details 정답 보기
(나) URL 경로, (라) 쿠키.
:::

**3.** ECH의 공개키는 어디서 받아 옵니까?

::: details 정답 보기
DNS의 HTTPS 레코드에서 받아 옵니다. 그래서 암호화 DNS와 함께 쓰는 것이 의미가 있습니다.
:::

**4.** HSTS가 막으려는 공격은 무엇입니까?

::: details 정답 보기
첫 HTTP 요청을 가로채 HTTPS로 넘어가지 못하게 하는 공격(SSL stripping)입니다.
:::

## 정리

- HTTPS는 URL 경로 · 헤더 · 쿠키 · 본문을 숨기지만, IP · 포트 · 통신량은 숨기지 않습니다.
- SNI는 한 IP에서 여러 HTTPS 사이트를 운영하려고 ClientHello에 도메인을 적는 확장이며, 평문으로 보입니다.
- 평문 DNS도 도메인을 드러내므로 DoH · DoT가 필요하고, SNI는 ECH로 숨깁니다.
- HSTS는 브라우저가 처음부터 HTTPS로만 접속하게 해 다운그레이드를 막습니다.
- `curl.exe --resolve`로 DNS와 상관없이 SNI · Host를 지정해 접속을 시험할 수 있습니다.

## 다음 단계

통신 경로를 아예 다른 곳으로 돌려 보내는 기술도 있습니다. [VPN과 프록시의 원리](./05-vpn-proxy)에서 터널링과 프록시를 봅니다.
