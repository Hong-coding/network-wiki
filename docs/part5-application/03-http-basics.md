---
title: HTTP 요청과 응답 읽기
---

# HTTP 요청과 응답 읽기

<LessonMeta level="중급" :minutes="40" prev="A · CNAME · MX · NS · TXT · PTR 레코드를 nslookup과 Resolve-DnsName으로 조회했습니다." />

## 이번에 배울 것

- HTTP가 무엇이고 웹에서 어떤 역할을 하는지
- URL의 각 부분: 스킴 · 호스트 · 포트 · 경로 · 쿼리 · 조각
- HTTP 요청의 구조: 요청 줄 · 헤더 · 빈 줄 · 본문
- HTTP 응답의 구조: 상태 줄 · 헤더 · 빈 줄 · 본문
- `curl.exe -v`로 요청과 응답을 글자 그대로 보기, `-I`로 헤더만 보기
- 웹 페이지 하나가 여러 번의 요청으로 이루어진다는 것
- HTTP/1.1 · HTTP/2 · HTTP/3의 차이(개요)

## 먼저 알아 둘 것

- [포트 번호](../part4-transport/01-ports)와 [TCP 연결](../part4-transport/02-tcp-handshake)을 알고 있어야 합니다. HTTP는 TCP 연결 위에서 오가는 **글자로 된 대화**입니다.
- [DNS](./01-dns-flow)로 이름을 IP로 바꾸는 과정을 배웠습니다. HTTP 요청 전에 항상 이 과정이 먼저 일어납니다.
- PowerShell 5.1에서 `curl`은 `Invoke-WebRequest`의 별칭이므로 반드시 **`curl.exe`** 라고 칩니다. 출력의 IP 주소 · 날짜 · 일부 헤더는 예시 값으로 바꿨습니다.

## 비유로 이해하기

HTTP는 **식당의 주문서와 영수증**입니다.

| 식당 | HTTP |
|---|---|
| 주문서 맨 윗줄 "김치찌개 1인분 주세요" | 요청 줄 `GET /menu HTTP/1.1` |
| 주문서 메모 "3번 테이블, 덜 맵게" | 요청 헤더 `Host`, `Accept` 등 |
| 같이 내는 쿠폰 · 서류 | 요청 본문(필요할 때만) |
| 영수증 맨 윗줄 "주문 완료" 또는 "품절" | 상태 줄 `HTTP/1.1 200 OK` / `404 Not Found` |
| 영수증의 부가 정보(시간, 담당자) | 응답 헤더 `Date`, `Content-Type` 등 |
| 실제로 나온 음식 | 응답 본문(HTML, 이미지 등) |

손님(브라우저)이 주문서를 내면 주방(서버)이 음식과 영수증을 내줍니다. 주문 하나에 응답 하나, 이 짝이 HTTP의 기본 단위입니다. 그리고 이 식당은 손님 얼굴을 기억하지 않습니다. 주문서마다 필요한 정보를 다 적어 내야 합니다. 이 "기억하지 않는" 성질은 [쿠키와 세션](./05-cookie-session) 레슨에서 다시 다룹니다.

## 개념 설명

### HTTP는 무엇인가

HTTP(HyperText Transfer Protocol)는 웹 브라우저와 웹 서버가 주고받는 **요청과 응답의 형식**을 정한 약속입니다. 처음에는 HTML 문서를 주고받으려고 만들었지만, 지금은 이미지 · 동영상 · 앱의 데이터(API)까지 대부분의 웹 통신에 쓰입니다.

HTTP/1.1까지는 요청과 응답이 **사람이 읽을 수 있는 글자**로 되어 있습니다. 그래서 `curl.exe`로 원문을 그대로 볼 수 있습니다. HTTPS는 이 같은 HTTP를 TLS로 암호화해서 보내는 것입니다([Part 6](../part6-security/04-https-sni)에서 다룹니다).

### URL 뜯어보기

```text
https://www.example.com:443/products/list?page=2&sort=new#reviews
\___/   \_____________/ \_/\____________/ \_______________/ \_____/
스킴         호스트       포트    경로            쿼리          조각
```

| 부분 | 예 | 뜻 |
|---|---|---|
| 스킴(scheme) | `https` | 어떤 방식으로 통신할지. 기본 포트도 정해짐 |
| 호스트(host) | `www.example.com` | 어느 서버인지. DNS로 IP를 찾음 |
| 포트(port) | `443` | 생략하면 스킴의 기본값(http 80, https 443) |
| 경로(path) | `/products/list` | 서버 안의 어떤 자원(resource)인지 |
| 쿼리(query) | `page=2&sort=new` | `?` 뒤에 붙는 추가 조건. `이름=값`을 `&`로 이음 |
| 조각(fragment) | `reviews` | `#` 뒤. 페이지 안의 위치. **서버로 보내지 않음** |

조각(`#` 뒤)은 브라우저가 페이지 안에서 스크롤할 위치를 정하는 데만 쓰고 서버에 보내지 않습니다. 반면 쿼리는 서버로 그대로 보내지므로, 비밀번호 같은 민감한 값을 쿼리에 넣으면 서버 로그 · 브라우저 기록에 남을 수 있습니다.

### 요청 하나가 오가는 전체 흐름

```mermaid
sequenceDiagram
  participant B as 브라우저
  participant D as DNS 리졸버
  participant S as 웹 서버 (203.0.113.10)
  B->>D: example.com 주소는?
  D->>B: 203.0.113.10
  B->>S: TCP SYN (포트 80)
  S->>B: SYN+ACK
  B->>S: ACK
  B->>S: HTTP 요청 GET / HTTP/1.1
  S->>B: HTTP 응답 200 OK + HTML
  Note over B: HTML을 읽고 필요한 파일을 더 요청
```

`http://example.com`을 열면 먼저 DNS로 주소를 찾고, 그 주소의 80번 포트로 TCP 연결을 맺은 뒤, 그 연결 위로 HTTP 요청을 보내고 응답을 받습니다. HTTPS라면 TCP 연결 다음에 TLS 핸드셰이크가 한 단계 더 들어갑니다. 지금까지 배운 계층이 모두 한 번씩 등장합니다.

### HTTP 요청의 구조

```text
GET /index.html HTTP/1.1          ← 요청 줄: 메서드, 경로, HTTP 버전
Host: example.com                 ← 헤더 시작 (이름: 값)
User-Agent: curl/8.9.1
Accept: */*
                                  ← 빈 줄: 헤더 끝
(본문, GET은 보통 없음)
```

| 부분 | 뜻 |
|---|---|
| 요청 줄 | **메서드**(무엇을 할지, 예: GET은 가져오기), **경로**, **HTTP 버전** |
| 헤더 | `이름: 값` 형식의 부가 정보. 한 줄에 하나 |
| 빈 줄 | 헤더가 끝났다는 표시. 반드시 있어야 함 |
| 본문 | 서버에 보낼 데이터(로그인 폼 내용 등). 필요할 때만 |

`Host` 헤더는 HTTP/1.1에서 **반드시** 넣어야 합니다. 서버 한 대(IP 하나)가 여러 사이트를 함께 운영하는 경우가 많아서, 어느 사이트를 원하는지 이 헤더로 알려 주기 때문입니다.

### HTTP 응답의 구조

```text
HTTP/1.1 200 OK                   ← 상태 줄: 버전, 상태 코드, 설명
Content-Type: text/html; charset=utf-8
Content-Length: 1256
Date: Tue, 15 Dec 2026 02:00:00 GMT
                                  ← 빈 줄
<!doctype html>                   ← 본문 시작
<html>
...
```

| 부분 | 뜻 |
|---|---|
| 상태 줄 | HTTP 버전, **상태 코드**(세 자리 숫자), 짧은 설명 |
| 헤더 | 본문의 종류(`Content-Type`), 길이(`Content-Length`), 시각 등 |
| 빈 줄 | 헤더 끝 |
| 본문 | 실제 내용. 웹 페이지라면 HTML |

상태 코드 `200`은 "성공", `404`는 "그런 자원 없음"입니다. 상태 코드와 헤더는 [다음 레슨](./04-http-methods-status)에서 자세히 봅니다.

### curl.exe -v: 대화를 글자 그대로 보기

`-v`(verbose, 자세히)를 붙이면 `curl.exe`가 연결 과정과 주고받은 헤더를 모두 보여 줍니다.

```powershell
PS> curl.exe -v http://example.com
```

```text
* Host example.com:80 was resolved.
* IPv6: (none)
* IPv4: 203.0.113.10, 203.0.113.11
*   Trying 203.0.113.10:80...
* Connected to example.com (203.0.113.10) port 80
> GET / HTTP/1.1
> Host: example.com
> User-Agent: curl/8.9.1
> Accept: */*
>
< HTTP/1.1 200 OK
< Date: Tue, 15 Dec 2026 02:00:00 GMT
< Content-Type: text/html; charset=utf-8
< Transfer-Encoding: chunked
< Connection: keep-alive
< Server: cloudflare
<
<!doctype html><html lang="en"><head><title>Example Domain</title>
...
* Connection #0 to host example.com left intact
```

본문 대부분을 줄였습니다(`...`). 줄 맨 앞의 기호로 구분합니다.

| 기호 | 뜻 |
|---|---|
| `*` | curl이 알려 주는 진행 정보(DNS 결과, TCP 연결 등) |
| `>` | 내가 **보낸** 요청 줄과 헤더 |
| `<` | 서버가 **보낸** 상태 줄과 헤더 |
| 기호 없음 | 응답 본문 |

위에서 아래로 읽으면 DNS 조회(`resolved`) → TCP 연결(`Trying`, `Connected`) → 요청 → 응답 순서가 그대로 보입니다. 마지막 줄의 `left intact`는 TCP 연결을 바로 끊지 않고 재사용할 수 있게 남겨 두었다는 뜻입니다(`Connection: keep-alive`). `*` 줄의 문구와 `User-Agent`의 curl 버전은 Windows · curl 버전마다 조금씩 다릅니다.

::: info Transfer-Encoding: chunked
`Content-Length` 대신 `Transfer-Encoding: chunked`가 오면, 본문 길이를 미리 알리지 않고 **조각(chunk) 단위로 나눠** 보낸다는 뜻입니다. 서버가 내용을 만들면서 바로바로 보낼 때 씁니다. curl이 조각을 이어 붙여 보여 주므로 화면에서는 차이가 없습니다.
:::

### curl.exe -I: 헤더만 보기

본문은 필요 없고 응답 헤더만 보고 싶을 때는 `-I`를 씁니다. 이때 curl은 GET 대신 **HEAD** 메서드(본문 없이 헤더만 달라는 요청)를 보냅니다.

```powershell
PS> curl.exe -I https://example.com
```

```text
HTTP/1.1 200 OK
Date: Tue, 15 Dec 2026 02:00:00 GMT
Content-Type: text/html; charset=utf-8
Connection: keep-alive
Server: cloudflare
Last-Modified: Sat, 12 Dec 2026 13:58:34 GMT
Accept-Ranges: bytes
Age: 6
alt-svc: h3=":443"; ma=86400
```

`https`로 요청했지만 출력은 HTTP와 같은 모양입니다. TLS 암호화는 curl이 처리하고, 그 안의 HTTP 대화만 보여 주기 때문입니다. 실제 출력에는 CDN 회사가 붙이는 헤더가 몇 줄 더 있을 수 있습니다. 헤더 이름은 대소문자를 구분하지 않으므로 `alt-svc`처럼 소문자로 오기도 합니다.

없는 경로를 요청하면 상태 코드가 달라집니다.

```powershell
PS> curl.exe -I https://example.com/nothing-here
```

```text
HTTP/1.1 404 Not Found
Date: Tue, 15 Dec 2026 02:00:01 GMT
Content-Type: text/html; charset=utf-8
...
```

### 웹 페이지 하나 = 요청 여러 번

```mermaid
flowchart TD
  html["1. GET /<br/>HTML 문서"] --> css["2. GET /style.css"]
  html --> js["3. GET /app.js"]
  html --> img["4. GET /logo.png"]
  js --> api["5. GET /api/news<br/>JSON 데이터"]
```

브라우저는 먼저 HTML을 받고, 그 안에 적힌 CSS · 자바스크립트 · 이미지를 **각각 따로 요청**합니다. 자바스크립트가 실행되면서 데이터를 또 요청하기도 합니다. 그래서 뉴스 사이트 한 페이지를 열면 수십 ~ 수백 번의 HTTP 요청이 오갑니다. 브라우저에서 F12를 눌러 개발자 도구의 **네트워크**(Network) 탭을 열고 새로 고침하면 이 목록을 볼 수 있습니다.

### HTTP 버전 한눈에 보기

| 버전 | 나온 해 | 전송 | 특징 |
|---|---|---|---|
| HTTP/1.0 | 1996 | TCP | 요청마다 연결을 새로 맺는 것이 기본 |
| HTTP/1.1 | 1997(현재 표준 RFC 9112) | TCP | 연결 재사용(keep-alive), `Host` 헤더 필수, 글자 형식 |
| HTTP/2 | 2015 | TCP | 이진(binary) 형식, 연결 하나로 여러 요청을 동시에(다중화), 헤더 압축 |
| HTTP/3 | 2022 | UDP(QUIC) | TCP의 HOL 블로킹 없음, 연결 시작이 빠름 |

HTTP/2부터는 사람이 읽는 글자 대신 이진 형식으로 보내지만, **메서드 · 상태 코드 · 헤더의 뜻은 그대로**입니다. 그래서 HTTP/1.1로 원리를 익히면 다른 버전도 같은 눈으로 읽을 수 있습니다. 앞의 `alt-svc: h3=":443"` 헤더는 "이 서버는 UDP 443에서 HTTP/3도 지원한다"는 안내입니다. 브라우저는 이를 보고 다음 접속부터 HTTP/3를 시도할 수 있습니다. Windows에 기본으로 들어 있는 `curl.exe`는 빌드에 따라 HTTP/2 · HTTP/3를 지원하지 않을 수 있습니다(`curl.exe --version`의 `Features` 줄에서 `HTTP2`, `HTTP3`가 있는지 확인합니다).

## 자주 하는 오해

- **많이 하는 생각**: "HTTP는 웹 페이지만 주고받는다."
  **실제로는**: 이미지 · 동영상 · 파일 다운로드 · 앱의 데이터(API, 보통 JSON) · 소프트웨어 업데이트까지 HTTP로 오갑니다. 휴대폰 앱의 통신도 대부분 HTTP(S)입니다.

- **많이 하는 생각**: "주소창의 `#` 뒤 내용도 서버로 간다."
  **실제로는**: 조각(`#` 뒤)은 브라우저 안에서만 쓰고 서버로 보내지 않습니다. 서버로 가는 것은 경로와 쿼리(`?` 뒤)까지입니다.

- **많이 하는 생각**: "PowerShell의 `curl`과 `curl.exe`는 같다."
  **실제로는**: PowerShell 5.1의 `curl`은 `Invoke-WebRequest`의 별칭이라 옵션도 출력도 완전히 다릅니다. `curl -v`라고 치면 엉뚱한 오류가 납니다. 이 위키의 예시는 모두 `curl.exe`입니다.

- **많이 하는 생각**: "페이지를 한 번 열면 요청도 한 번이다."
  **실제로는**: HTML · CSS · 자바스크립트 · 이미지 · 데이터가 각각 별도의 요청입니다. 개발자 도구의 네트워크 탭에서 직접 세어 볼 수 있습니다.

## 직접 해 보기

### 1. ⭐ URL 나누기

`http://shop.example.com:8080/cart?item=42#top`에서 스킴, 호스트, 포트, 경로, 쿼리, 조각을 찾고, 서버로 **보내지 않는** 부분을 고르세요.

::: details 정답 보기
- 스킴 `http`, 호스트 `shop.example.com`, 포트 `8080`, 경로 `/cart`, 쿼리 `item=42`, 조각 `top`
- 서버로 보내지 않는 부분: 조각 `#top`
:::

### 2. ⭐ 요청과 응답 구분하기

`curl.exe -v http://example.com -o NUL`을 실행하세요. `-o NUL`은 본문을 화면에 출력하지 않고 버린다는 뜻입니다. `>`로 시작하는 줄과 `<`로 시작하는 줄은 각각 몇 줄입니까?

::: details 정답 보기
`>` 줄은 요청 줄 1개 + 헤더 3개(`Host`, `User-Agent`, `Accept`) + 빈 줄로 보통 5줄입니다. `<` 줄은 상태 줄 + 응답 헤더 여러 개 + 빈 줄인데, 서버 · CDN에 따라 개수가 다릅니다. PowerShell에서 `-v` 출력은 오류 스트림으로 나오므로 빨간 글씨로 보일 수 있지만 정상입니다.
:::

### 3. ⭐⭐ 상태 코드 비교

`curl.exe -I https://example.com`과 `curl.exe -I https://example.com/no-such-page`의 상태 줄을 비교해 보세요.

::: details 정답 보기
첫 번째는 `HTTP/1.1 200 OK`(성공), 두 번째는 `HTTP/1.1 404 Not Found`(그런 자원 없음)입니다. 같은 서버, 같은 연결 방식이라도 **경로**에 따라 응답이 달라집니다.
:::

### 4. ⭐⭐ Host 헤더 바꿔 보기

`-H` 옵션으로 요청 헤더를 직접 지정할 수 있습니다. 다음 명령을 실행해 상태 줄이 어떻게 나오는지 보세요.

```powershell
PS> curl.exe -I -H "Host: wrong.invalid" http://example.com
```

::: details 정답 보기
접속은 `example.com`의 IP로 하지만, 서버에게는 "`wrong.invalid` 사이트를 달라"고 말한 셈입니다. 서버(또는 CDN)가 그런 사이트를 모르므로 `403`, `404`, `421` 같은 오류 상태 코드가 돌아올 가능성이 큽니다. 어떤 코드가 나오는지는 서버 설정에 따라 다릅니다. 같은 IP라도 `Host` 헤더에 따라 다른 사이트가 나온다는 것을 확인할 수 있습니다.
:::

### 5. ⭐⭐⭐ 페이지 하나의 요청 수 세기

브라우저에서 아무 뉴스 사이트를 열고 F12 → 네트워크 탭 → 새로 고침을 한 뒤, 아래쪽에 표시되는 요청 수를 확인해 보세요. 그중 `Type`(유형)이 `document`인 요청은 몇 개입니까?

::: details 정답 보기
요청 수는 사이트마다 다르지만 보통 수십 ~ 수백 개입니다. `document`(HTML 문서)는 대개 1개이고, 나머지는 CSS(`stylesheet`), 자바스크립트(`script`), 이미지(`img`), 데이터(`fetch` · `xhr`) 등입니다. 웹 페이지 하나가 HTML 하나와 수많은 부속 요청으로 이루어진다는 것을 확인할 수 있습니다.
:::

## 확인 퀴즈

**1. HTTP 요청의 첫 줄(요청 줄)에 들어가는 세 가지는?**

::: details 정답 보기
메서드(예: GET), 경로(예: `/index.html`), HTTP 버전(예: `HTTP/1.1`)입니다.
:::

**2. 헤더와 본문은 무엇으로 구분합니까?**

::: details 정답 보기
빈 줄 하나로 구분합니다. 빈 줄 앞이 헤더, 뒤가 본문입니다.
:::

**3. `curl.exe -v` 출력에서 `<`로 시작하는 줄은 무엇입니까?**

::: details 정답 보기
서버가 보낸 응답의 상태 줄과 헤더입니다. `>`는 내가 보낸 요청, `*`는 curl의 진행 정보입니다.
:::

**4. HTTP/1.1에서 `Host` 헤더가 꼭 필요한 이유는?**

::: details 정답 보기
IP 주소 하나(서버 한 대)에서 여러 사이트를 운영하는 경우가 많아서, 어느 사이트를 원하는지 서버에 알려야 하기 때문입니다.
:::

## 정리

- HTTP는 브라우저와 서버가 주고받는 요청 · 응답의 형식이고, TCP(HTTP/3는 QUIC) 위에서 동작합니다.
- URL은 스킴 · 호스트 · 포트 · 경로 · 쿼리 · 조각으로 나뉘고, 조각은 서버로 보내지 않습니다.
- 요청은 요청 줄 · 헤더 · 빈 줄 · 본문, 응답은 상태 줄 · 헤더 · 빈 줄 · 본문입니다.
- `curl.exe -v`는 DNS · 연결 · 요청(`>`) · 응답(`<`)을 모두 보여 주고, `curl.exe -I`는 헤더만 보여 줍니다.
- 웹 페이지 하나는 HTML과 수많은 부속 파일 요청으로 이루어집니다.
- HTTP/2 · HTTP/3는 형식과 전송 방식이 바뀌었지만 메서드 · 상태 코드 · 헤더의 뜻은 같습니다.

## 다음 단계

요청 줄의 GET, 상태 줄의 200 · 404, 그리고 수많은 헤더의 뜻을 하나씩 정리할 차례입니다. [HTTP 메서드 · 상태 코드 · 헤더](./04-http-methods-status)로 넘어갑니다.
