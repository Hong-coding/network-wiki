---
title: HTTP 메서드 · 상태 코드 · 헤더
---

# HTTP 메서드 · 상태 코드 · 헤더

<LessonMeta level="중급" :minutes="45" prev="HTTP 요청은 요청 줄 · 헤더 · 빈 줄 · 본문, 응답은 상태 줄 · 헤더 · 빈 줄 · 본문으로 이루어진다는 것을 curl.exe로 확인했습니다." />

## 이번에 배울 것

- HTTP 메서드: GET · POST · PUT · PATCH · DELETE · HEAD · OPTIONS
- 안전한 메서드와 멱등한 메서드가 무엇이고 왜 중요한지
- 상태 코드 다섯 묶음(1xx ~ 5xx)과 자주 보는 코드
- 리다이렉트(301 · 302)를 `curl.exe -L`로 따라가기
- 꼭 알아 둘 요청 · 응답 헤더
- `curl.exe`로 POST 요청 보내기, 상태 코드만 뽑아 보기

## 먼저 알아 둘 것

- [HTTP 요청과 응답 읽기](./03-http-basics)에서 요청 줄 · 상태 줄 · 헤더 · 본문을 구분했습니다.
- 이 레슨의 POST 실습은 요청 내용을 그대로 되돌려 주는 공개 테스트 서비스 `httpbin.org`를 예로 듭니다. 공개 서비스라 상황에 따라 느리거나 응답하지 않을 수 있으며, **실제 개인정보나 비밀번호를 보내지 않습니다.** 출력은 예시 값으로 바꿨습니다.

## 비유로 이해하기

HTTP 요청은 **도서관 창구에 내는 신청서**, 응답은 **처리 결과 통지서**입니다.

| 도서관 | HTTP |
|---|---|
| 책 열람 신청 | GET(가져오기) |
| 새 책 기증 신청 | POST(새로 만들기 · 제출하기) |
| 책 정보 전체 교체 | PUT(통째로 바꾸기) |
| 책 정보 일부 수정 | PATCH(일부 고치기) |
| 책 폐기 신청 | DELETE(지우기) |
| "처리 완료" | 2xx(성공) |
| "그 책은 다른 지점으로 옮겼습니다" | 3xx(다른 곳으로 가세요) |
| "신청서를 잘못 쓰셨습니다", "그런 책 없습니다" | 4xx(손님 쪽 문제) |
| "전산 장애로 처리 못 합니다" | 5xx(도서관 쪽 문제) |

신청서 맨 위의 **종류**(메서드)를 보고 창구가 할 일을 정하고, 통지서 맨 위의 **결과 번호**(상태 코드)를 보면 내용을 다 읽지 않아도 결과를 알 수 있습니다.

## 개념 설명

### 주요 HTTP 메서드

| 메서드 | 하는 일 | 본문 | 예 |
|---|---|---|---|
| GET | 자원을 가져옴 | 보통 없음 | 페이지 보기, 목록 조회 |
| HEAD | GET과 같지만 헤더만 받음 | 없음 | 파일 크기 · 수정 시각만 확인 |
| POST | 데이터를 보내 처리 · 생성을 요청 | 있음 | 로그인, 글쓰기, 결제 요청 |
| PUT | 자원을 통째로 만들거나 바꿈 | 있음 | 프로필 전체 저장 |
| PATCH | 자원의 일부만 고침 | 있음 | 닉네임만 바꾸기 |
| DELETE | 자원을 지움 | 보통 없음 | 글 삭제 |
| OPTIONS | 이 자원에 쓸 수 있는 메서드 등을 물음 | 없음 | 브라우저의 사전 확인(CORS preflight) |

웹 서비스의 API는 보통 **"경로는 대상, 메서드는 동작"** 으로 설계합니다. 예를 들어 `/posts/42`라는 같은 경로에 GET이면 42번 글 보기, PATCH면 고치기, DELETE면 지우기입니다. 이런 설계 방식을 흔히 REST 스타일이라고 부릅니다.

### 안전함과 멱등성

| 메서드 | 안전(safe) | 멱등(idempotent) |
|---|---|---|
| GET · HEAD · OPTIONS | O | O |
| PUT | X | O |
| DELETE | X | O |
| POST | X | X |
| PATCH | X | 보장 안 됨 |

- **안전한 메서드**: 서버의 데이터를 바꾸지 않는 메서드입니다. 검색 엔진 로봇이 링크를 마음껏 따라가도 되는 이유가 GET이 안전하기 때문입니다. 그래서 "GET으로 글을 지우는" 식의 설계는 위험합니다.
- **멱등한 메서드**(idempotent, 여러 번 해도 한 번 한 것과 결과가 같은 것): "42번 글을 지워라"(DELETE)는 두 번 보내도 결과는 "42번 글 없음"으로 같습니다. 반면 "글을 하나 새로 써라"(POST)는 두 번 보내면 글이 두 개 생깁니다.

멱등성이 중요한 이유는 **재시도** 때문입니다. 응답이 오기 전에 연결이 끊기면 요청이 처리됐는지 알 수 없습니다. 멱등한 요청은 다시 보내도 안전하지만, POST는 다시 보내면 결제가 두 번 될 수 있습니다. 브라우저가 POST 결과 페이지를 새로 고칠 때 "양식을 다시 제출할까요?"라고 묻는 이유입니다.

### 상태 코드 다섯 묶음

```mermaid
flowchart LR
  req["요청"] --> c1["1xx<br/>정보 - 처리 중"]
  req --> c2["2xx<br/>성공"]
  req --> c3["3xx<br/>리다이렉트 - 다른 곳으로"]
  req --> c4["4xx<br/>클라이언트 오류 - 요청 쪽 문제"]
  req --> c5["5xx<br/>서버 오류 - 서버 쪽 문제"]
```

상태 코드는 세 자리 숫자이고, **첫 자리**만 봐도 큰 뜻을 알 수 있습니다. 4xx는 "요청을 고쳐서 다시 보내야 하는" 문제, 5xx는 "요청은 괜찮은데 서버가 처리하지 못한" 문제입니다. 장애가 났을 때 이 구분만으로도 누구에게 연락할지가 갈립니다.

### 자주 보는 상태 코드

| 코드 | 이름 | 뜻 · 흔한 상황 |
|---|---|---|
| 200 | OK | 성공 |
| 201 | Created | POST · PUT으로 새 자원이 만들어짐 |
| 204 | No Content | 성공했지만 돌려줄 본문 없음(삭제 성공 등) |
| 301 | Moved Permanently | 영구 이동. 새 주소는 `Location` 헤더에 |
| 302 | Found | 임시 이동(로그인 후 원래 페이지로 보내기 등) |
| 304 | Not Modified | 캐시해 둔 것 그대로 써도 됨(바뀐 것 없음) |
| 307 · 308 | Temporary · Permanent Redirect | 302 · 301과 같지만 메서드를 바꾸지 말라는 뜻 |
| 400 | Bad Request | 요청 형식이 잘못됨 |
| 401 | Unauthorized | 인증(로그인)이 필요하거나 실패함 |
| 403 | Forbidden | 누군지는 알지만 권한이 없음 |
| 404 | Not Found | 그런 자원 없음 |
| 405 | Method Not Allowed | 이 경로에서 그 메서드는 안 됨 |
| 429 | Too Many Requests | 너무 자주 요청함(속도 제한) |
| 500 | Internal Server Error | 서버 프로그램 내부 오류 |
| 502 | Bad Gateway | 중간 서버(프록시 · 로드 밸런서)가 뒤쪽 서버에서 잘못된 응답을 받음 |
| 503 | Service Unavailable | 과부하 · 점검으로 지금 처리 불가 |
| 504 | Gateway Timeout | 중간 서버가 뒤쪽 서버의 응답을 기다리다 시간 초과 |

::: tip 401과 403 구분하기
**401**은 "당신이 누구인지 모르겠다(로그인하세요)", **403**은 "누구인지 알지만 이건 볼 수 없다"입니다. 이름이 Unauthorized라 헷갈리지만 실제 뜻은 "인증되지 않음"에 가깝습니다.
:::

### 상태 코드만 뽑아 보기

`-o NUL`로 본문을 버리고, `-s`로 진행 표시를 숨기고, `-w`로 원하는 값만 출력합니다.

```powershell
PS> curl.exe -s -o NUL -w '%{http_code}\n' https://example.com
```

```text
200
```

```powershell
PS> curl.exe -s -o NUL -w '%{http_code}\n' https://example.com/nothing-here
```

```text
404
```

`%{http_code}`는 curl이 응답 상태 코드로 바꿔 넣는 자리 표시입니다. 여러 주소를 한꺼번에 점검하는 스크립트에서 자주 씁니다. PowerShell에서 `%`나 `$`가 다른 뜻으로 해석되지 않도록 작은따옴표로 감쌌습니다.

### 리다이렉트 따라가기

```mermaid
sequenceDiagram
  participant B as 브라우저
  participant S as 서버
  B->>S: GET http 주소 /old-page
  S->>B: 301 Moved Permanently, Location /new-page
  B->>S: GET /new-page
  S->>B: 200 OK
```

3xx 응답에는 **`Location` 헤더**로 새 주소가 들어 있습니다. 브라우저는 자동으로 그 주소로 다시 요청합니다. 흔한 예가 `http://`로 들어온 사람을 `https://`로 보내는 리다이렉트입니다.

`curl.exe`는 기본적으로 리다이렉트를 따라가지 **않고** 3xx 응답을 그대로 보여 줍니다. 아래 출력은 HTTP를 HTTPS로 보내는 사이트에 요청했을 때의 예시입니다(`www.example.org`는 설명용 이름이며, 실제 사이트마다 동작이 다릅니다).

```powershell
PS> curl.exe -I http://www.example.org
```

```text
HTTP/1.1 301 Moved Permanently
Location: https://www.example.org/
Content-Length: 0
...
```

`-L`을 붙이면 `Location`을 따라가서 최종 응답까지 보여 줍니다.

```powershell
PS> curl.exe -sIL http://www.example.org
```

```text
HTTP/1.1 301 Moved Permanently
Location: https://www.example.org/
...

HTTP/1.1 200 OK
Content-Type: text/html; charset=utf-8
...
```

응답이 두 덩어리로 나옵니다. 첫 번째가 리다이렉트, 두 번째가 따라간 뒤의 최종 응답입니다. 출력은 일부 줄였습니다(`...`).

### 꼭 알아 둘 요청 헤더

| 헤더 | 예 | 뜻 |
|---|---|---|
| `Host` | `example.com` | 어느 사이트인지(필수) |
| `User-Agent` | `Mozilla/5.0 ...`, `curl/8.9.1` | 요청한 프로그램 정보 |
| `Accept` | `text/html`, `application/json` | 받고 싶은 형식 |
| `Accept-Language` | `ko-KR,ko;q=0.9` | 선호 언어 |
| `Accept-Encoding` | `gzip, br` | 받을 수 있는 압축 방식 |
| `Content-Type` | `application/json` | 내가 보내는 본문의 형식 |
| `Content-Length` | `27` | 내가 보내는 본문의 크기(바이트) |
| `Authorization` | `Bearer (토큰)` | 인증 정보 |
| `Cookie` | `theme=dark` | 서버가 전에 준 쿠키를 돌려줌 |
| `Referer` | `https://example.com/list` | 어느 페이지에서 왔는지 |

`Accept-Language`의 `q=0.9`는 선호도(0 ~ 1)입니다. `Referer`는 원래 영어 단어 referrer의 철자가 틀린 채로 표준이 되어 그대로 씁니다.

::: warning 인증 헤더는 공유하지 않습니다
`Authorization`과 `Cookie` 헤더에는 로그인 상태를 증명하는 값이 들어 있습니다. 이 값이 남에게 넘어가면 비밀번호 없이도 내 계정으로 행동할 수 있습니다. `curl.exe -v` 출력이나 개발자 도구 화면을 캡처해 공유할 때는 이 헤더 값을 반드시 가립니다.
:::

### 꼭 알아 둘 응답 헤더

| 헤더 | 예 | 뜻 |
|---|---|---|
| `Content-Type` | `text/html; charset=utf-8` | 본문의 형식과 문자 인코딩 |
| `Content-Length` | `1256` | 본문 크기(바이트) |
| `Location` | `https://example.com/new` | 3xx일 때 새 주소, 201일 때 만들어진 자원 주소 |
| `Set-Cookie` | `theme=dark; Path=/` | 브라우저에 쿠키를 저장하라는 지시 |
| `Cache-Control` | `max-age=3600`, `no-store` | 캐시해도 되는지, 얼마나 |
| `Last-Modified` · `ETag` | 날짜, `"abc123"` | 바뀌었는지 확인하는 기준(304와 함께 씀) |
| `Server` | `nginx`, `cloudflare` | 서버 소프트웨어 이름(숨기기도 함) |
| `Date` | `Tue, 15 Dec 2026 02:00:00 GMT` | 응답한 시각(GMT 기준) |
| `Strict-Transport-Security` | `max-age=31536000` | 앞으로 HTTPS로만 접속하라는 지시(HSTS) |

`Content-Type`의 값을 **MIME 타입**(미디어 타입)이라고 부릅니다. `text/html`(웹 페이지), `application/json`(데이터), `image/png`(그림)처럼 `분류/세부` 형식입니다. 브라우저는 파일 확장자가 아니라 이 값을 보고 내용을 어떻게 보여 줄지 정합니다.

### POST 요청 보내기

`-d`(data)로 본문을 넣으면 curl은 자동으로 POST를 보냅니다. `-X`로 메서드를 직접 지정할 수도 있습니다.

```powershell
PS> curl.exe -s -d "name=hanbit&lang=ko" https://httpbin.org/post
```

```text
{
  "args": {},
  "data": "",
  "form": {
    "lang": "ko",
    "name": "hanbit"
  },
  "headers": {
    "Accept": "*/*",
    "Content-Length": "19",
    "Content-Type": "application/x-www-form-urlencoded",
    "Host": "httpbin.org",
    "User-Agent": "curl/8.9.1"
  },
  ...
  "url": "https://httpbin.org/post"
}
```

`httpbin.org/post`는 받은 요청을 JSON으로 되돌려 줍니다(일부 줄임). 서버가 `form` 안에 `name`과 `lang`을 받았고, curl이 `Content-Type: application/x-www-form-urlencoded`(웹 폼 형식)를 자동으로 붙였다는 것을 확인할 수 있습니다. 본문 `name=hanbit&lang=ko`는 19바이트라 `Content-Length: 19`입니다.

메서드를 바꿔 보내 보면 405가 나오는 경우도 볼 수 있습니다.

```powershell
PS> curl.exe -s -o NUL -w '%{http_code}\n' -X DELETE https://httpbin.org/post
```

```text
405
```

`/post` 경로는 POST만 받도록 만들어져 있어서 DELETE에는 **405 Method Not Allowed**로 답합니다.

::: info PowerShell 5.1에서 JSON 보내기
`-d '{"name":"hanbit"}'`처럼 JSON을 보내려 하면, PowerShell 5.1은 외부 프로그램에 인수를 넘길 때 큰따옴표를 지워 버려서 서버에 잘못된 JSON이 갑니다. JSON은 파일로 저장한 뒤 `-d "@body.json"`과 `-H "Content-Type: application/json"`으로 보내는 것이 안전합니다.
:::

## 자주 하는 오해

- **많이 하는 생각**: "POST가 GET보다 안전하다(보안상)."
  **실제로는**: POST는 값을 본문에 넣어 주소창 · 서버 로그에 덜 남을 뿐, **암호화되는 것은 아닙니다**. 내용을 지켜 주는 것은 HTTPS(TLS)입니다. "안전한 메서드"라는 말도 보안이 아니라 "서버 데이터를 바꾸지 않는다"는 뜻입니다.

- **많이 하는 생각**: "404가 나오면 서버가 죽은 것이다."
  **실제로는**: 404는 서버가 **살아서** "그런 자원은 없다"고 답한 것입니다. 서버가 죽었다면 연결 자체가 실패하거나, 앞단 프록시가 502 · 503 · 504를 줍니다.

- **많이 하는 생각**: "200이 나오면 원하는 결과를 받은 것이다."
  **실제로는**: 일부 서비스는 오류 화면도 200으로 보내거나, 로그인 페이지로 보낸 결과가 200으로 보이기도 합니다. 상태 코드와 함께 본문과 `Location` · `Content-Type`도 확인합니다.

- **많이 하는 생각**: "401은 권한이 없다는 뜻이다."
  **실제로는**: 401은 **인증이 안 됐다**(누군지 모름), 403이 **권한이 없다**(누군지 알지만 금지)입니다.

## 직접 해 보기

### 1. ⭐ 상태 코드 묶음 맞히기

다음 상황에 어울리는 상태 코드 묶음(1xx ~ 5xx)과 대표 코드를 고르세요.

1. 로그인하지 않고 마이페이지 API를 불렀다.
2. 서버 프로그램이 처리 중 예외로 멈췄다.
3. 게시판 글이 새로 만들어졌다.

::: details 정답 보기
1. 4xx, **401 Unauthorized**
2. 5xx, **500 Internal Server Error**
3. 2xx, **201 Created**
:::

### 2. ⭐ 상태 코드만 출력하기

`curl.exe -s -o NUL -w '%{http_code}\n'`으로 `https://example.com`과 `https://example.com/abc`의 상태 코드를 확인하세요.

::: details 정답 보기
각각 `200`과 `404`가 나옵니다. 상태 코드만 필요할 때 본문과 헤더를 모두 보지 않아도 되는 방법입니다.
:::

### 3. ⭐⭐ 멱등성 판단

다음 요청 중 같은 요청을 두 번 보내도 결과가 같은(멱등한) 것을 모두 고르세요.

1. `GET /posts/42`
2. `POST /posts` (새 글 쓰기)
3. `PUT /users/7/profile` (프로필 전체를 같은 내용으로 저장)
4. `DELETE /posts/42`

::: details 정답 보기
1, 3, 4입니다. POST는 보낼 때마다 새 글이 생기므로 멱등하지 않습니다. DELETE는 두 번째 요청에 404가 돌아올 수 있지만, 서버의 **상태**(42번 글이 없음)는 같으므로 멱등하다고 봅니다.
:::

### 4. ⭐⭐ POST와 응답 읽기

`curl.exe -s -d "item=book&qty=2" https://httpbin.org/post`를 실행해, 응답에서 서버가 받은 `form` 값과 `Content-Type`을 찾아보세요.

::: details 정답 보기
`form` 안에 `"item": "book"`, `"qty": "2"`가 있고, `headers` 안에 `"Content-Type": "application/x-www-form-urlencoded"`가 있습니다. `httpbin.org`가 응답하지 않으면 공개 서비스 사정이므로 나중에 다시 해 봅니다.
:::

### 5. ⭐⭐⭐ 리다이렉트 추적

`curl.exe -sIL http://example.com`을 실행해 응답 덩어리가 몇 개 나오는지 확인하고, 만약 두 개 이상이라면 첫 덩어리의 상태 코드와 `Location`을 적어 보세요. 한 개뿐이라면 그 이유는 무엇입니까?

::: details 정답 보기
작성 시점의 `example.com`은 HTTP로 요청해도 리다이렉트 없이 바로 `200 OK`를 줘서 **한 덩어리**만 나왔습니다. 서버가 HTTP를 HTTPS로 보내도록 설정되어 있지 않기 때문입니다. HTTPS 전환을 하는 사이트라면 첫 덩어리에 `301`(또는 `302` · `308`)과 `Location: https://...`가, 두 번째 덩어리에 `200 OK`가 나옵니다. 서버 설정은 바뀔 수 있으므로 결과가 다르면 그대로 해석하면 됩니다.
:::

## 확인 퀴즈

**1. 서버의 데이터를 바꾸지 않는 "안전한" 메서드 두 가지는?**

::: details 정답 보기
GET, HEAD(그리고 OPTIONS)입니다.
:::

**2. 3xx 응답에서 새 주소가 들어 있는 헤더는?**

::: details 정답 보기
`Location`입니다.
:::

**3. 502와 504의 차이는?**

::: details 정답 보기
둘 다 중간 서버(프록시 · 로드 밸런서)가 보내는 코드입니다. 502는 뒤쪽 서버에서 **잘못된 응답**을 받았을 때, 504는 뒤쪽 서버의 응답을 **기다리다 시간 초과**가 났을 때입니다.
:::

**4. 본문이 JSON이라는 것을 알려 주는 헤더와 값은?**

::: details 정답 보기
`Content-Type: application/json`입니다.
:::

**5. `curl.exe`로 리다이렉트를 자동으로 따라가게 하는 옵션은?**

::: details 정답 보기
`-L`입니다.
:::

## 정리

- 메서드는 동작(GET 가져오기, POST 제출, PUT 교체, PATCH 일부 수정, DELETE 삭제)을, 경로는 대상을 나타냅니다.
- 안전한 메서드는 서버 데이터를 바꾸지 않고, 멱등한 메서드는 여러 번 보내도 결과가 같아 재시도에 안전합니다.
- 상태 코드는 첫 자리로 1xx 정보, 2xx 성공, 3xx 리다이렉트, 4xx 요청 쪽 문제, 5xx 서버 쪽 문제를 나타냅니다.
- 3xx의 새 주소는 `Location` 헤더에 있고, `curl.exe -L`로 따라갈 수 있습니다.
- `Content-Type`, `Cache-Control`, `Set-Cookie`, `Authorization` 같은 헤더가 요청 · 응답의 부가 정보를 담고, 인증 관련 헤더 값은 공유하지 않습니다.

## 다음 단계

응답 헤더 중 `Set-Cookie`와 요청 헤더 `Cookie`는 로그인 상태를 유지하는 열쇠입니다. [쿠키와 세션: 상태가 없는 HTTP가 나를 기억하는 법](./05-cookie-session)에서 자세히 봅니다.
