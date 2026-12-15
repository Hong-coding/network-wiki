---
title: 'TLS 핸드셰이크: 암호 통신을 시작하는 인사'
---

# TLS 핸드셰이크: 암호 통신을 시작하는 인사

<LessonMeta level="고급" :minutes="45" prev="인증서와 CA가 서버의 공개키를 보증해 주는 원리를 배웠습니다." />

## 이번에 배울 것

- TLS가 TCP와 HTTP 사이 어디에 끼는지
- 암호 스위트(cipher suite) 이름 읽기
- TLS 1.2 핸드셰이크(ECDHE)의 메시지 순서: 2번 왕복
- TLS 1.3 핸드셰이크의 메시지 순서: 1번 왕복, 인증서까지 암호화
- 세션 재개와 0-RTT, ALPN
- `curl.exe -v`와 `Get-TlsCipherSuite`로 내 PC에서 확인하기

## 먼저 알아 둘 것

- **TCP 3-way handshake**([Part 4](../part4-transport/02-tcp-handshake))로 연결이 먼저 맺어진 뒤에 TLS 핸드셰이크가 시작됩니다.
- 01 레슨의 **ECDHE 키 교환**, **전자 서명**, **AEAD 대칭키 암호**와 02 레슨의 **인증서 체인**을 그대로 씁니다.
- **TLS**(Transport Layer Security)는 예전 이름 **SSL**(Secure Sockets Layer)을 이은 프로토콜입니다. SSL 2.0 · 3.0과 TLS 1.0 · 1.1은 취약하거나 오래되어 주요 브라우저에서 더 이상 쓰지 않으며, 지금은 **TLS 1.2와 TLS 1.3**이 쓰입니다. "SSL 인증서"라는 말은 관습적으로 남은 이름입니다.

## 비유로 이해하기

처음 만난 두 사람이 비밀 대화를 시작하는 장면을 떠올립니다.

1. **인사**: "안녕하세요, 저는 이런 언어들(암호 방식)을 할 줄 압니다." (Client Hello)
2. **답 인사**: "그럼 이 언어로 하죠. 그리고 제 신분증입니다." (Server Hello + Certificate)
3. **신분 확인과 암호 재료 교환**: 신분증을 확인하고, 물감 섞기(ECDHE)로 둘만 아는 암호 열쇠를 만듭니다.
4. **확인 도장**: "지금까지 나눈 대화를 요약하면 이렇습니다. 맞죠?" 서로 요약이 같으면 중간에 누가 말을 바꿔치기하지 않았다는 뜻입니다. (Finished)
5. 이제부터는 **둘만 아는 열쇠로 잠근 대화**를 합니다.

TLS 1.2는 이 과정을 두 번 오가며 하고, TLS 1.3은 1번에서 미리 "제 물감은 이겁니다"까지 같이 보내서 한 번 만에 끝냅니다.

## 개념 설명

### TLS는 어디에 끼나

```mermaid
flowchart TD
  app["HTTP<br/>GET / HTTP/1.1"] --> tls["TLS<br/>암호화 · 무결성 · 서버 인증"]
  tls --> tcp["TCP<br/>포트 443"]
  tcp --> ip["IP"]
  ip --> link["이더넷 · Wi-Fi"]
```

TLS는 그림처럼 **TCP 위, HTTP 아래**에 끼어 있습니다. HTTP는 자기가 암호화되는지 모른 채 평소처럼 요청을 만들고, TLS가 그 내용을 암호화해서 TCP에 넘깁니다. 이렇게 HTTP를 TLS 위에 얹은 것이 **HTTPS**이고, 기본 포트는 443입니다. 같은 방식으로 메일(SMTPS · IMAPS), DNS(DoT) 등 다른 프로토콜도 TLS 위에 얹을 수 있습니다.

TLS는 크게 두 부분으로 나뉩니다.

| 부분 | 하는 일 |
|---|---|
| 핸드셰이크 프로토콜 | 버전 · 암호 방식 협상, 서버 인증, 키 교환 |
| 레코드 프로토콜 | 핸드셰이크로 만든 키로 실제 데이터를 잘라 암호화해서 보냄 |

### 암호 스위트 읽기

**암호 스위트**(cipher suite)는 "어떤 알고리즘 조합을 쓸지"를 한 이름에 묶은 것입니다. 클라이언트가 할 줄 아는 목록을 보내면 서버가 그중 하나를 고릅니다.

```text
TLS 1.2 예:  TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256
              │     │     │          │        └ 핸드셰이크에 쓸 해시
              │     │     │          └ 데이터 암호화(AEAD)
              │     │     └ 서버 인증(인증서 서명 방식)
              │     └ 키 교환
              └ 프로토콜

TLS 1.3 예:  TLS_AES_128_GCM_SHA256
              (데이터 암호화 + 해시만. 키 교환 · 서명은 별도 확장으로 협상)
```

TLS 1.3은 이름에서 키 교환과 인증 방식을 뺐습니다. 키 교환은 언제나 (EC)DHE 계열이고, 그룹(X25519 등)과 서명 방식은 따로 협상하기 때문입니다. TLS 1.3이 허용하는 암호 스위트는 다섯 개뿐이며, 실제로는 `TLS_AES_128_GCM_SHA256`, `TLS_AES_256_GCM_SHA384`, `TLS_CHACHA20_POLY1305_SHA256`이 주로 쓰입니다.

내 PC(Windows)가 지원하는 암호 스위트 목록은 다음 명령으로 볼 수 있습니다(조회만 합니다).

```powershell
PS> (Get-TlsCipherSuite).Name | Select-Object -First 6
```

```text
TLS_AES_256_GCM_SHA384
TLS_AES_128_GCM_SHA256
TLS_ECDHE_ECDSA_WITH_AES_256_GCM_SHA384
TLS_ECDHE_ECDSA_WITH_AES_128_GCM_SHA256
TLS_ECDHE_RSA_WITH_AES_256_GCM_SHA384
TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256
```

위에서부터 우선순위가 높습니다. TLS 1.3용 이름이 먼저 나오고, 그 뒤로 TLS 1.2용 ECDHE 스위트가 이어집니다. 목록 순서와 내용은 Windows 버전과 업데이트에 따라 다릅니다. `Get-TlsCipherSuite`는 Windows 10 · Windows Server 2016 이후에 들어 있습니다.

### TLS 1.2 핸드셰이크(ECDHE): 2번 왕복

```mermaid
sequenceDiagram
  participant C as 클라이언트
  participant S as 서버
  Note over C,S: TCP 3-way handshake 완료 후
  C->>S: ClientHello - 버전, 랜덤, 암호 스위트 목록, SNI
  S->>C: ServerHello - 고른 암호 스위트, 랜덤
  S->>C: Certificate - 서버 인증서와 중간 CA
  S->>C: ServerKeyExchange - ECDHE 공개 값과 서명
  S->>C: ServerHelloDone
  Note over C: 인증서 체인 검증, 서명 검증
  C->>S: ClientKeyExchange - ECDHE 공개 값
  C->>S: ChangeCipherSpec, Finished (암호화)
  S->>C: ChangeCipherSpec, Finished (암호화)
  C->>S: 암호화된 HTTP 요청
```

TLS 1.2에서는 그림처럼 클라이언트와 서버가 **두 번 왕복**(2-RTT, Round Trip Time)한 뒤에야 HTTP 요청을 보낼 수 있습니다. 각 메시지가 하는 일은 다음과 같습니다.

| 메시지 | 하는 일 |
|---|---|
| ClientHello | 지원하는 최고 버전, 32바이트 랜덤 값, 암호 스위트 목록, 확장(SNI · ALPN 등)을 보냄 |
| ServerHello | 사용할 버전 · 암호 스위트를 고르고 서버 랜덤 값을 보냄 |
| Certificate | 서버 인증서 + 중간 CA 인증서. **평문으로** 전송됨 |
| ServerKeyExchange | 서버의 ECDHE 공개 값. 이 값과 양쪽 랜덤에 **서버 개인키로 서명**해서 진짜 서버임을 증명 |
| ClientKeyExchange | 클라이언트의 ECDHE 공개 값 |
| ChangeCipherSpec | "지금부터 암호화해서 보냅니다"라는 신호 |
| Finished | 지금까지 주고받은 핸드셰이크 메시지 전체의 해시를 새 키로 계산한 값. 양쪽이 같아야 통과 |

양쪽은 ECDHE로 얻은 공유 비밀과 두 랜덤 값을 섞어 **세션 키**(실제 데이터 암호화용 대칭키)를 만듭니다. Finished 검증까지 성공하면 중간에서 누가 ClientHello의 암호 스위트 목록을 몰래 약한 것으로 바꾸는 식의 조작(다운그레이드 공격)도 들통납니다.

::: info TLS 1.2의 RSA 키 전송 방식
TLS 1.2에는 `TLS_RSA_WITH_...`처럼 ECDHE가 없는 스위트도 있습니다. 이 방식은 클라이언트가 세션 키 재료를 **서버 공개키로 암호화해 보내므로**, 서버 개인키가 나중에 유출되면 녹화해 둔 과거 통신이 모두 풀립니다(전방 비밀성 없음). 그래서 요즘 서버는 ECDHE 스위트만 쓰도록 설정하는 것을 권장하고, TLS 1.3에서는 아예 사라졌습니다.
:::

### TLS 1.3 핸드셰이크: 1번 왕복

```mermaid
sequenceDiagram
  participant C as 클라이언트
  participant S as 서버
  Note over C,S: TCP 3-way handshake 완료 후
  C->>S: ClientHello - 랜덤, 암호 스위트, key_share, SNI
  S->>C: ServerHello - 고른 스위트, key_share
  Note over C,S: 여기서부터 암호화
  S->>C: EncryptedExtensions
  S->>C: Certificate (암호화)
  S->>C: CertificateVerify - 서버 서명
  S->>C: Finished
  C->>S: Finished
  C->>S: 암호화된 HTTP 요청
```

TLS 1.3의 핵심 아이디어는 **클라이언트가 처음부터 ECDHE 공개 값을 보내 버리는 것**입니다. 그림의 ClientHello에 들어 있는 `key_share` 확장이 그것입니다. 서버는 ServerHello에 자기 `key_share`를 담아 답하고, 이 순간 양쪽 모두 공유 비밀을 계산할 수 있으므로 **그 다음 메시지부터 바로 암호화**합니다. 클라이언트는 첫 왕복이 끝나자마자 Finished와 함께 HTTP 요청을 보낼 수 있어 **1-RTT**로 줄어듭니다.

| 메시지 | 하는 일 |
|---|---|
| ClientHello | 랜덤, 암호 스위트, `supported_versions`(TLS 1.3 지원 표시), `key_share`(ECDHE 공개 값, 보통 X25519), SNI, ALPN |
| ServerHello | 고른 스위트와 서버 `key_share`. 여기까지 평문 |
| EncryptedExtensions | ALPN 결과 등 나머지 확장. **암호화됨** |
| Certificate | 서버 인증서 체인. **TLS 1.3부터 암호화됨** |
| CertificateVerify | 핸드셰이크 전체에 대한 서버 개인키 서명 |
| Finished | 핸드셰이크 무결성 확인 |

::: tip 버전 표시의 함정
TLS 1.3의 ClientHello · ServerHello 맨 앞 버전 칸에는 호환성 때문에 여전히 `TLS 1.2`(0x0303)가 적혀 있습니다. 실제 버전은 `supported_versions` 확장으로 협상합니다. Part 7에서 Wireshark로 볼 때 "1.3인데 1.2로 보인다"고 헷갈리지 않도록 기억해 둡니다. 비슷한 이유로 TLS 1.3에서도 호환용 ChangeCipherSpec 메시지가 보일 수 있습니다.
:::

### TLS 1.2와 1.3 한눈에 비교

| 항목 | TLS 1.2 | TLS 1.3 |
|---|---|---|
| 표준 | RFC 5246(2008년) | RFC 8446(2018년) |
| 핸드셰이크 왕복 | 2-RTT | 1-RTT(재접속 시 0-RTT 가능) |
| 키 교환 | RSA 전송 또는 (EC)DHE | (EC)DHE만. 전방 비밀성 항상 보장 |
| 데이터 암호화 | CBC · RC4 등 옛 방식도 가능 | AEAD(GCM · ChaCha20-Poly1305)만 |
| 서버 인증서 | 평문으로 보임 | 암호화되어 보이지 않음 |
| 암호 스위트 수 | 수십 개 이상 | 5개 |
| SNI | 평문 | **여전히 평문**(ECH를 쓰지 않으면) |

마지막 줄이 중요합니다. TLS 1.3은 인증서까지 숨기지만, ClientHello 자체는 암호화 키가 정해지기 전에 보내는 메시지라서 그 안의 **SNI는 그대로 보입니다.** 이 문제와 이를 해결하려는 **ECH**(Encrypted Client Hello)는 다음 레슨과 Part 8에서 다룹니다.

### 세션 재개와 0-RTT

매번 인증서 검증과 ECDHE를 처음부터 하면 느리므로, 서버는 핸드셰이크가 끝난 뒤 **세션 티켓**(session ticket)을 줍니다. 다음에 접속할 때 클라이언트가 이 티켓을 내밀면 일부 과정을 건너뛰는데, 이를 **세션 재개**(session resumption)라고 합니다. TLS 1.3에서는 PSK(Pre-Shared Key, 미리 나눈 키) 방식으로 재개합니다.

TLS 1.3은 재접속 때 ClientHello와 함께 첫 HTTP 요청을 바로 실어 보내는 **0-RTT**(early data)도 지원합니다. 다만 0-RTT 데이터는 공격자가 녹화했다가 **다시 보내는 재전송 공격**(replay)에 약하므로, 서버는 보통 GET처럼 여러 번 실행되어도 문제없는 요청에만 허용합니다.

### ALPN: 어떤 응용 프로토콜을 쓸지 함께 정하기

**ALPN**(Application-Layer Protocol Negotiation)은 ClientHello에 "저는 `h2`(HTTP/2)와 `http/1.1`을 할 줄 압니다"를 담아 보내고, 서버가 그중 하나를 고르게 하는 확장입니다. TLS 핸드셰이크 안에서 함께 정하므로 추가 왕복이 없습니다. HTTP/2를 쓰려면 사실상 TLS + ALPN이 필요합니다. HTTP/3는 TCP 대신 UDP 위의 **QUIC**를 쓰며, QUIC는 TLS 1.3 핸드셰이크를 자기 안에 품고 있습니다.

### 내 PC에서 확인하기: curl.exe -v

`curl.exe -v`는 연결 과정을 자세히 보여 줍니다. `-o NUL`은 받은 본문을 버리고, `-s`는 진행률 표시를 끕니다.

```powershell
PS> curl.exe -sv -o NUL https://example.com
```

```text
* Host example.com:443 was resolved.
* IPv6: (none)
* IPv4: 203.0.113.10
*   Trying 203.0.113.10:443...
* schannel: disabled automatic use of client certificate
* ALPN: curl offers http/1.1
* ALPN: server accepted http/1.1
* Established connection to example.com (203.0.113.10 port 443) from 192.168.0.10 port 62009
* using HTTP/1.x
> GET / HTTP/1.1
> Host: example.com
> User-Agent: curl/8.x
> Accept: */*
>
* Request completely sent off
< HTTP/1.1 200 OK
...
```

IP 주소는 예시 값으로 바꿨고, 응답 헤더 뒷부분은 줄였습니다. curl 버전에 따라 문구가 조금 다릅니다. 이 출력에서 읽을 수 있는 것은 다음과 같습니다.

| 줄 | 뜻 |
|---|---|
| `Trying 203.0.113.10:443` | DNS로 얻은 IP의 443번 포트로 TCP 연결 시도 |
| `schannel: ...` | Windows에 들어 있는 curl은 TLS를 **Schannel**(Windows 자체 TLS 라이브러리)로 처리함 |
| `ALPN: curl offers http/1.1` / `server accepted` | ClientHello의 ALPN 확장과 서버의 선택 |
| `Established connection` | TCP + TLS 연결 완료. 이후 `>` 줄은 **암호화되어** 전송됨 |

::: info Windows curl은 TLS 버전을 자세히 보여 주지 않습니다
OpenSSL 기반 curl(Linux · macOS · Git for Windows에 들어 있는 curl 등)은 `-v`에서 `SSL connection using TLSv1.3 / TLS_AES_256_GCM_SHA384`나 서버 인증서의 subject · issuer까지 보여 줍니다. Windows 기본 curl.exe(Schannel)는 이 정보를 적게 보여 줍니다. TLS 버전과 메시지 순서를 눈으로 보려면 Part 7의 Wireshark를 쓰거나, 브라우저 개발자 도구의 **보안**(Security) 탭을 봅니다.
:::

특정 버전으로 연결을 시도해 볼 수도 있습니다. `--tlsv1.3`은 "최소 1.3", `--tls-max 1.2`는 "최대 1.2"라는 뜻입니다. 서버나 내 PC가 해당 버전을 지원하지 않으면 연결 오류가 나며, Schannel 환경에서 옵션 지원 여부는 Windows 버전에 따라 다를 수 있습니다.

```powershell
PS> curl.exe -sv -o NUL --tlsv1.3 https://example.com
PS> curl.exe -sv -o NUL --tls-max 1.2 https://example.com
```

## 자주 하는 오해

- **많이 하는 생각**: TLS 핸드셰이크에서 서버 인증서로 데이터를 암호화한다.
  **실제로는**: 인증서의 공개키는 주로 **서명 검증**(서버가 진짜인지)에 쓰입니다. 실제 데이터는 ECDHE로 만든 **세션 대칭키**로 암호화합니다.
- **많이 하는 생각**: TLS 1.3이면 ClientHello까지 전부 암호화된다.
  **실제로는**: ClientHello와 ServerHello는 평문입니다. 그 뒤부터 암호화됩니다. SNI를 숨기려면 ECH가 따로 필요합니다.
- **많이 하는 생각**: SSL과 TLS는 다른 기술이다.
  **실제로는**: TLS는 SSL의 후속 버전입니다. 지금 "SSL"이라고 부르는 것은 대부분 TLS 1.2 · 1.3입니다.
- **많이 하는 생각**: 암호화하면 무조건 많이 느려진다.
  **실제로는**: 요즘 CPU는 AES 전용 명령이 있어 암호화 비용이 작고, TLS 1.3은 핸드셰이크 왕복도 1번으로 줄였습니다. 체감 지연의 대부분은 왕복 횟수에서 옵니다.

## 직접 해 보기

**1. ⭐ curl로 ALPN 확인하기**
`curl.exe -sv -o NUL https://example.com`을 실행하고 출력에서 ALPN 줄을 찾습니다.

::: details 정답 보기
`ALPN: curl offers ...`와 `ALPN: server accepted ...` 두 줄을 찾습니다. curl 빌드에 따라 `h2,http/1.1`을 제안하기도 하고 `http/1.1`만 제안하기도 합니다. 서버가 고른 값이 이 연결에서 쓰는 HTTP 버전입니다.
:::

**2. ⭐ 내 PC의 TLS 1.3 스위트 찾기**
`Get-TlsCipherSuite` 결과에서 이름에 `ECDHE`도 `RSA_WITH`도 없는 TLS 1.3용 스위트를 골라냅니다.

::: details 정답 보기
```powershell
PS> (Get-TlsCipherSuite).Name | Where-Object { $_ -notmatch "_WITH_" }
```
`TLS_AES_256_GCM_SHA384`, `TLS_AES_128_GCM_SHA256` 등이 나옵니다. Windows 버전에 따라 `TLS_CHACHA20_POLY1305_SHA256`이 함께 보이기도 합니다.
:::

**3. ⭐⭐ 암호 스위트 이름 해석하기**
`TLS_ECDHE_ECDSA_WITH_AES_256_GCM_SHA384`의 각 부분이 무엇인지 설명합니다.

::: details 정답 보기
TLS 1.2용이며, 키 교환은 ECDHE, 서버 인증은 ECDSA 인증서 서명, 데이터 암호화는 AES-256-GCM(AEAD), 핸드셰이크 해시는 SHA-384입니다.
:::

**4. ⭐⭐ 왕복 시간 계산하기**
서버까지 왕복 시간(RTT)이 100ms라고 할 때, TCP 연결 + TLS 핸드셰이크가 끝나 첫 HTTP 요청을 보낼 수 있을 때까지 최소 몇 ms가 걸리는지 TLS 1.2와 1.3 각각 계산합니다.

::: details 정답 보기
TCP 3-way handshake에 1-RTT가 필요합니다(클라이언트는 세 번째 ACK와 함께 바로 데이터를 보낼 수 있음). TLS 1.2는 추가로 2-RTT라 합계 3-RTT = 300ms, TLS 1.3은 추가 1-RTT라 합계 2-RTT = 200ms 뒤에 요청을 보냅니다. 응답까지 받으려면 여기에 1-RTT가 더 듭니다. 거리가 먼 서버일수록 1.3의 이득이 커집니다.
:::

**5. ⭐⭐⭐ 무엇이 평문으로 보이나**
같은 사이트에 TLS 1.2와 TLS 1.3으로 접속할 때, 중간에서 패킷을 엿보는 사람이 볼 수 있는 핸드셰이크 정보를 각각 나열합니다.

::: details 정답 보기
TLS 1.2: ClientHello(지원 스위트, SNI, ALPN 제안), ServerHello(고른 스위트), **서버 인증서 전체**(도메인 이름, 발급자 등), ECDHE 공개 값. TLS 1.3: ClientHello(스위트, SNI, ALPN 제안, key_share), ServerHello(고른 스위트, key_share)까지만 보이고, 인증서와 나머지 확장은 암호화되어 보이지 않습니다. 두 경우 모두 HTTP 요청 내용은 보이지 않습니다.
:::

## 확인 퀴즈

**1.** TLS 1.3이 TLS 1.2보다 왕복을 한 번 줄일 수 있는 핵심 이유는 무엇입니까?

::: details 정답 보기
클라이언트가 ClientHello에 `key_share`(ECDHE 공개 값)를 미리 담아 보내기 때문에, 서버가 ServerHello를 보낸 즉시 양쪽이 키를 계산할 수 있습니다.
:::

**2.** Finished 메시지는 무엇을 확인합니까?

::: details 정답 보기
지금까지 주고받은 핸드셰이크 메시지 전체가 양쪽에서 같았는지(중간에 바뀌지 않았는지)를, 새로 만든 키로 계산한 값으로 확인합니다.
:::

**3.** TLS 1.3에서 서버 인증서는 평문으로 보입니까?

::: details 정답 보기
아니요. ServerHello 이후 암호화되어 전송되므로 보이지 않습니다. TLS 1.2에서는 평문으로 보입니다.
:::

**4.** 0-RTT 데이터의 위험은 무엇이며, 서버는 어떻게 대응합니까?

::: details 정답 보기
재전송 공격(replay)에 약합니다. 서버는 여러 번 실행되어도 문제없는 요청(GET 등)에만 0-RTT를 허용하는 식으로 대응합니다.
:::

## 정리

- TLS는 TCP 위, HTTP 아래에서 암호화 · 무결성 · 서버 인증을 담당하며, HTTP + TLS가 HTTPS입니다.
- TLS 1.2(ECDHE)는 ClientHello → ServerHello · Certificate · ServerKeyExchange → ClientKeyExchange → Finished 순으로 2번 왕복합니다.
- TLS 1.3은 ClientHello에 key_share를 실어 1번 왕복으로 끝내고, ServerHello 이후(인증서 포함)를 암호화합니다.
- TLS 1.3은 ECDHE 계열과 AEAD만 허용해 전방 비밀성을 항상 보장합니다.
- 두 버전 모두 ClientHello의 SNI는 평문입니다.
- Windows에서는 `curl.exe -v`, `Get-TlsCipherSuite`로 일부를 확인하고, 자세한 내용은 Wireshark로 봅니다.

## 다음 단계

HTTPS로 암호화했는데도 밖에서 보이는 것은 무엇일까요? [HTTPS와 SNI: 암호화해도 보이는 것](./04-https-sni)에서 정리합니다.
