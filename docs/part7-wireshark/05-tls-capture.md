---
title: 'TLS 캡처 읽기: Client Hello와 SNI'
---

# TLS 캡처 읽기: Client Hello와 SNI

<LessonMeta level="고급" :minutes="40" prev="TCP 헤더의 순서 번호 · 플래그와 핸드셰이크 · 재전송 표시를 캡처에서 읽어 봤습니다." />

## 이번에 배울 것

- TLS 패킷의 겉 구조: 레코드 계층과 핸드셰이크 메시지
- ClientHello 펼쳐 읽기: 버전 · 랜덤 · 암호 스위트 · 확장(SNI · ALPN · supported_versions · key_share)
- ServerHello에서 실제로 정해진 버전과 암호 스위트 확인하기
- TLS 1.3과 TLS 1.2 캡처 비교: 인증서가 보이는가
- SNI만 모아 보는 필터와 열 만들기
- QUIC(HTTP/3)과 ECH가 캡처에서 어떻게 보이는지

## 먼저 알아 둘 것

- [Part 6 TLS 핸드셰이크](../part6-security/03-tls-handshake)의 메시지 순서와 [HTTPS와 SNI](../part6-security/04-https-sni)의 "보이는 것 · 안 보이는 것"을 이 레슨에서 직접 확인합니다.
- 표시 필터 `tls.handshake.type == 1`, Apply as Column(02 레슨), `tcp.stream eq N`(03 레슨)을 씁니다.
- 실습은 **내 PC가 주고받는 통신**에서만 합니다. 이 레슨은 암호를 푸는 방법이 아니라, 암호화된 통신에서 **원래부터 평문인 부분**을 읽는 방법을 다룹니다.

## 비유로 이해하기

TLS 핸드셰이크는 **국제 회의장 입구의 등록 데스크**와 같습니다.

- 참가자(클라이언트)가 등록 용지(ClientHello)를 냅니다. 용지는 **아직 봉투에 넣지 않은 상태**라서 옆 사람도 볼 수 있습니다. 거기에는 "제가 쓸 수 있는 언어 목록(암호 스위트)", "만나러 온 회사 이름(SNI)", "쓰고 싶은 통역 방식(ALPN)", "제 암호 재료(key_share)"가 적혀 있습니다.
- 등록 데스크(서버)는 "이 언어로 하죠"(ServerHello)라고 답한 뒤, 그 뒤의 대화는 **둘만 아는 암호**로 합니다.
- TLS 1.2 회의장에서는 데스크가 **신분증(인증서)을 공개적으로 보여 주고** 나서 암호 대화를 시작했지만, TLS 1.3 회의장에서는 신분증도 암호 대화 안에서 보여 줍니다.

Wireshark로 볼 수 있는 것은 등록 용지와 데스크의 첫 답변까지입니다.

## 개념 설명

### 실습 준비

1. Wireshark 캡처를 시작합니다(캡처 필터 없음).
2. PowerShell에서 TLS 1.3과 TLS 1.2 연결을 하나씩 만듭니다. 두 번째 명령은 최대 버전을 1.2로 제한합니다.

```powershell
PS> curl.exe -s -o NUL https://example.com
PS> curl.exe -s -o NUL --tls-max 1.2 https://example.com
```

3. 캡처를 멈추고 표시 필터에 다음을 넣습니다.

```text
tls.handshake.type == 1 or tls.handshake.type == 2
```

ClientHello(1)와 ServerHello(2)만 남습니다. 내 PC의 다른 프로그램이 만든 TLS 연결도 섞여 보이므로, SNI가 `example.com`인 것을 찾습니다. `--tls-max` 옵션이 내 curl에서 동작하지 않으면 두 번째 연결도 TLS 1.3으로 맺어질 수 있습니다. 그 경우 TLS 1.2 비교는 아래 설명으로 대신합니다.

### TLS 패킷의 겉 구조

```mermaid
flowchart TD
  tcp["TCP 세그먼트 · 포트 443"] --> rec["TLS 레코드 계층<br/>Content Type · Version · Length"]
  rec --> hs["핸드셰이크 메시지<br/>Handshake Type 1 = ClientHello"]
  hs --> fields["버전 · Random · Session ID<br/>Cipher Suites · Extensions"]
  fields --> ext["확장들<br/>server_name · ALPN · key_share ..."]
```

TLS 데이터는 그림처럼 **레코드**(record)라는 단위로 TCP에 실려 갑니다. 레코드 머리에는 내용 종류(Content Type), 버전, 길이가 있고, 그 안에 핸드셰이크 메시지나 암호화된 응용 데이터가 들어 있습니다.

| Content Type 값 | 이름 | 내용 |
|---|---|---|
| 20 | Change Cipher Spec | "이제부터 암호화" 신호(TLS 1.3에서는 호환용) |
| 21 | Alert | 경고 · 오류(예: 인증서 거부, 연결 종료 알림) |
| 22 | Handshake | ClientHello · ServerHello 등 |
| 23 | Application Data | 암호화된 데이터(TLS 1.3에서는 암호화된 핸드셰이크 메시지도 이 이름으로 보임) |

Info 열에 `Application Data`가 보이면 내용이 암호화된 레코드입니다. 표시 필터 `tls.record.content_type == 23`으로 모아 볼 수 있습니다.

### ClientHello 펼쳐 읽기

ClientHello 패킷을 고르고 상세 창에서 `Transport Layer Security`를 펼칩니다. 아래는 TLS 1.3 연결의 ClientHello를 예시 값으로 적고 일부를 줄인 것입니다.

```text
v Transport Layer Security
  v TLSv1.3 Record Layer: Handshake Protocol: Client Hello
      Content Type: Handshake (22)
      Version: TLS 1.0 (0x0301)
      Length: 512
    v Handshake Protocol: Client Hello
        Handshake Type: Client Hello (1)
        Length: 508
        Version: TLS 1.2 (0x0303)
        Random: 5f3a9c...(32바이트)
        Session ID Length: 32
        Session ID: 8b21e0...
        Cipher Suites Length: 34
      > Cipher Suites (17 suites)
        Compression Methods Length: 1
      > Compression Methods (1 method)
        Extensions Length: 401
      > Extension: server_name (len=16) name=example.com
      > Extension: supported_groups (len=10)
      > Extension: signature_algorithms (len=26)
      > Extension: application_layer_protocol_negotiation (len=11)
      > Extension: supported_versions (len=5) TLS 1.3, TLS 1.2
      > Extension: key_share (len=38) x25519
      > Extension: psk_key_exchange_modes (len=2)
        ...
```

확장 순서와 개수는 클라이언트 프로그램(curl · 브라우저)마다 다르고, Wireshark 버전에 따라 줄의 표기도 조금 다릅니다.

| 항목 | 읽는 법 |
|---|---|
| Record Layer의 `Version: TLS 1.0` | 오래된 장비와의 호환을 위한 값. 실제 버전과 관계없음 |
| Handshake의 `Version: TLS 1.2 (0x0303)` | 역시 호환용. TLS 1.3 지원 여부는 `supported_versions` 확장에 있음 |
| Random | 32바이트 무작위 값. 키 계산에 섞임 |
| Session ID | TLS 1.3에서는 호환을 위해 아무 값이나 채워 보내는 경우가 많음 |
| Cipher Suites | 클라이언트가 할 줄 아는 암호 스위트 목록(선호 순) |
| `server_name` | **SNI**. 접속하려는 도메인 이름이 평문으로 들어 있음 |
| `supported_groups` | 키 교환에 쓸 수 있는 곡선 · 그룹(x25519, secp256r1 등) |
| `signature_algorithms` | 받아들일 수 있는 서명 방식 |
| `application_layer_protocol_negotiation` | **ALPN**. `h2`, `http/1.1` 등 원하는 응용 프로토콜 |
| `supported_versions` | 지원하는 TLS 버전 목록. 여기에 TLS 1.3이 있어야 1.3 협상 가능 |
| `key_share` | TLS 1.3용 ECDHE 공개 값. 이것 덕분에 1-RTT가 가능 |

Part 6에서 배운 내용이 그대로 보입니다. **버전 칸에는 1.2라고 적혀 있지만** `supported_versions`에 1.3이 들어 있고, `key_share`에 ECDHE 공개 값이 실려 있습니다.

### SNI 찾기

`Extension: server_name`을 펼치면 다음과 같이 보입니다.

```text
v Extension: server_name (len=16) name=example.com
    Type: server_name (0)
    Length: 16
  v Server Name Indication extension
      Server Name list length: 14
      Server Name Type: host_name (0)
      Server Name length: 11
      Server Name: example.com
```

`Server Name: example.com`을 클릭하면 바이트 창에서 `65 78 61 6d 70 6c 65 2e 63 6f 6d`가 강조되고, 오른쪽 ASCII 칸에 `example.com`이 **글자 그대로** 보입니다. 암호화되지 않았다는 뜻입니다. 상태 표시줄에는 필드 이름 `tls.handshake.extensions_server_name`이 표시됩니다.

이 필드로 만드는 필터들입니다.

```text
tls.handshake.extensions_server_name
tls.handshake.extensions_server_name == "example.com"
tls.handshake.extensions_server_name contains "example"
```

첫 줄은 SNI가 있는 모든 ClientHello, 둘째 줄은 정확히 일치하는 것, 셋째 줄은 일부가 포함된 것입니다. 02 레슨처럼 Server Name 항목에서 **Apply as Column**을 하면, 목록에서 내 PC가 접속한 HTTPS 도메인이 줄줄이 보입니다. 이것이 Part 6에서 "SNI는 평문이라 중간 장비가 볼 수 있다"고 한 내용의 실제 모습입니다.

### ServerHello: 실제로 정해진 것

같은 연결의 ServerHello(`tls.handshake.type == 2`)를 펼칩니다.

```text
v Handshake Protocol: Server Hello
    Handshake Type: Server Hello (2)
    Version: TLS 1.2 (0x0303)
    Random: 9d04b7...
    Session ID: 8b21e0...
    Cipher Suite: TLS_AES_256_GCM_SHA384 (0x1302)
    Compression Method: null (0)
  > Extension: key_share (len=36) x25519
  > Extension: supported_versions (len=2) TLS 1.3
```

| 항목 | 읽는 법 |
|---|---|
| `Cipher Suite` | 서버가 ClientHello 목록에서 **고른 하나**. TLS 1.3 이름(`TLS_AES_...`)이면 1.3 |
| `supported_versions: TLS 1.3` | 실제로 협상된 버전. 이 확장이 있으면 TLS 1.3 |
| `key_share` | 서버의 ECDHE 공개 값. 이제 양쪽이 키를 계산할 수 있음 |

목록 창의 Protocol 열이 `TLSv1.3`으로 보이는 것도 Wireshark가 이 `supported_versions` 값을 보고 판단한 결과입니다.

### TLS 1.3 연결의 나머지 패킷

```mermaid
sequenceDiagram
  participant C as 내 PC
  participant S as example.com
  C->>S: Client Hello, SNI 평문
  S->>C: Server Hello, Change Cipher Spec
  S->>C: Application Data (암호화된 인증서 등)
  C->>S: Change Cipher Spec, Application Data (Finished)
  C->>S: Application Data (HTTP 요청)
  S->>C: Application Data (HTTP 응답)
```

`tcp.stream eq N`으로 TLS 1.3 연결 하나를 걸러 보면 그림과 같은 흐름이 보입니다. ServerHello 바로 뒤부터는 모두 `Application Data`로 표시되며, Part 6에서 배운 EncryptedExtensions · Certificate · CertificateVerify · Finished가 **그 안에 암호화되어** 들어 있습니다. 그래서 TLS 1.3 캡처에서는 **서버 인증서를 볼 수 없습니다.** 중간의 `Change Cipher Spec`은 오래된 중간 장비가 연결을 끊지 않도록 넣는 호환용 메시지입니다.

### TLS 1.2 연결과 비교

`--tls-max 1.2`로 만든 연결을 같은 방법으로 걸러 보면 다르게 보입니다.

```mermaid
sequenceDiagram
  participant C as 내 PC
  participant S as example.com
  C->>S: Client Hello
  S->>C: Server Hello
  S->>C: Certificate (평문)
  S->>C: Server Key Exchange, Server Hello Done
  C->>S: Client Key Exchange, Change Cipher Spec, Encrypted Handshake Message
  S->>C: Change Cipher Spec, Encrypted Handshake Message
  C->>S: Application Data
```

그림처럼 TLS 1.2에서는 `Certificate` 메시지가 **평문**으로 보입니다. 이 패킷을 펼치면 서버 인증서와 중간 CA 인증서가 나오고, 각각을 펼치면 Part 6 02 레슨에서 본 항목(subject, issuer, validity, SAN의 `dNSName`)을 직접 읽을 수 있습니다. ServerHello의 Cipher Suite도 `TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256`처럼 TLS 1.2 형식 이름으로 보입니다.

| 캡처에서 보이는 것 | TLS 1.2 | TLS 1.3 |
|---|---|---|
| ClientHello의 SNI · ALPN · 암호 스위트 목록 | 보임 | 보임 |
| ServerHello의 선택한 스위트 | 보임 | 보임 |
| 서버 인증서(도메인, 발급자) | **보임** | 암호화 |
| 핸드셰이크 왕복 | 2번 | 1번 |
| HTTP 요청 · 응답 | 암호화 | 암호화 |

인증서 패킷을 찾는 필터는 `tls.handshake.type == 11`입니다(TLS 1.2 연결에서만 결과가 나옵니다).

### Alert: 핸드셰이크가 실패할 때

핸드셰이크 중 문제가 생기면 `Alert` 레코드(Content Type 21)가 오갑니다. 예를 들어 클라이언트가 서버 인증서를 믿지 못하면 `Alert (Level: Fatal, Description: Unknown CA)`나 `Bad Certificate` 같은 경고를 보내고 연결을 닫습니다. 서버와 클라이언트가 공통으로 쓸 수 있는 버전 · 암호 스위트가 없으면 `Handshake Failure`나 `Protocol Version`이 보입니다. 표시 필터 `tls.alert_message`로 모아 볼 수 있습니다. TLS 1.3에서는 핸드셰이크 뒤의 Alert가 암호화되어 `Application Data`로만 보일 수도 있습니다.

### 브라우저 캡처에서 만나는 것들: QUIC · GREASE · ECH

브라우저로 접속하며 캡처하면 curl보다 복잡한 모습이 보입니다.

- **QUIC**: HTTP/3를 쓰는 사이트는 TCP 443 대신 **UDP 443**의 QUIC를 씁니다. 표시 필터 `quic`으로 볼 수 있고, Wireshark는 QUIC의 첫 패킷(Initial) 안에 든 TLS ClientHello를 해석해 보여 주므로 `tls.handshake.extensions_server_name` 필터가 QUIC 연결에도 대개 동작합니다.
- **GREASE**: ClientHello의 암호 스위트 · 확장 목록에 `Reserved (GREASE)`라는 이상한 값이 섞여 있을 수 있습니다. 서버가 모르는 값을 만나도 제대로 무시하는지 확인하려고 브라우저가 일부러 넣는 무작위 값이며, 문제가 아닙니다.
- **ECH**: ECH를 쓰는 연결이라면 ClientHello에 `encrypted_client_hello` 확장이 보이고, 바깥 SNI에는 실제 사이트 대신 공용 이름이 들어 있습니다. 진짜 SNI는 암호화되어 보이지 않습니다. ECH 지원 여부는 브라우저 · 사이트 · DNS 설정에 따라 다르며, 확장이 있는지 찾는 필터는 다음과 같습니다(ECH 확장 번호 0xfe0d = 65037).

```text
tls.handshake.extension.type == 65037
```

::: info 내 통신의 암호를 풀어 보는 기능
Wireshark에는 브라우저가 기록한 세션 키 파일(키 로그 파일)을 불러와 **내 PC의 TLS 통신**을 복호화해 보여 주는 기능이 있습니다. 웹 개발 디버깅에 쓰이지만, 키 로그 파일이 있으면 그 기간의 내 HTTPS 통신 내용이 모두 풀리므로 다루기에 주의가 필요합니다. 이 위키에서는 다루지 않으며, 필요하다면 Wireshark 공식 문서의 TLS 항목을 참고하고, 사용 후 파일과 관련 설정을 반드시 정리합니다.
:::

## 자주 하는 오해

- **많이 하는 생각**: ClientHello의 Version이 TLS 1.2로 적혀 있으면 TLS 1.2 연결이다.
  **실제로는**: 호환용 값입니다. 실제 버전은 ServerHello의 `supported_versions` 확장으로 판단합니다.
- **많이 하는 생각**: TLS 1.3 캡처에서도 인증서를 펼쳐 볼 수 있다.
  **실제로는**: TLS 1.3에서는 인증서가 ServerHello 뒤에 암호화되어 `Application Data`로만 보입니다. 평문 인증서는 TLS 1.2 캡처에서만 보입니다.
- **많이 하는 생각**: SNI가 보인다는 것은 HTTPS 내용도 볼 수 있다는 뜻이다.
  **실제로는**: SNI는 도메인 이름뿐입니다. URL 경로 · 헤더 · 본문은 여전히 암호화되어 있습니다.
- **많이 하는 생각**: ClientHello의 이상한 `GREASE` 값은 해킹 흔적이다.
  **실제로는**: 브라우저가 호환성 시험을 위해 일부러 넣는 무작위 값입니다.

## 직접 해 보기

**1. ⭐ SNI 찾기**
`curl.exe -s -o NUL https://example.com`을 실행하며 캡처하고, `tls.handshake.type == 1`로 ClientHello를 찾아 SNI 값을 확인합니다.

::: details 정답 보기
Extension: server_name → Server Name Indication extension → `Server Name: example.com`입니다. 바이트 창의 ASCII 칸에도 `example.com`이 그대로 보입니다.
:::

**2. ⭐ 협상된 버전과 암호 스위트 확인하기**
같은 연결의 ServerHello에서 실제 TLS 버전과 선택된 암호 스위트를 읽습니다.

::: details 정답 보기
`Extension: supported_versions`에 TLS 1.3이 있으면 1.3이고, `Cipher Suite`는 `TLS_AES_256_GCM_SHA384`나 `TLS_AES_128_GCM_SHA256` 같은 값입니다. 정확한 값은 서버 설정과 내 PC의 우선순위에 따라 다릅니다.
:::

**3. ⭐⭐ SNI 열로 접속 도메인 목록 만들기**
브라우저로 사이트 두세 곳을 열며 1분간 캡처하고, SNI를 열로 추가해 어떤 도메인들이 보이는지 확인합니다. 내가 직접 입력하지 않은 도메인이 몇 개인지 셉니다.

::: details 정답 보기
`tls.handshake.type == 1` 필터 후 Server Name 항목을 Apply as Column으로 추가합니다. 내가 연 사이트 외에도 CDN · 광고 · 분석 · 글꼴 서버 등 여러 도메인이 보입니다. 페이지 하나가 여러 회사의 서버와 통신한다는 것을 알 수 있습니다. 브라우저가 HTTP/3를 쓰면 TCP 대신 QUIC 패킷에서 ClientHello가 보입니다.
:::

**4. ⭐⭐ TLS 1.2 인증서 읽기**
`curl.exe -s -o NUL --tls-max 1.2 https://example.com` 연결에서 `tls.handshake.type == 11`로 Certificate 메시지를 찾아, 서버 인증서의 발급자와 SAN을 읽습니다.

::: details 정답 보기
Certificate → Certificates → 첫 번째 인증서 → `signedCertificate`를 펼치면 `issuer`, `validity`, `subject`와 extensions의 `subjectAltName`(dNSName 목록)이 보입니다. 두 번째 인증서가 중간 CA 인증서입니다. TLS 1.3 연결에서는 이 메시지가 보이지 않습니다. `--tls-max`가 동작하지 않아 1.3으로 연결되었다면 결과가 나오지 않을 수 있습니다.
:::

**5. ⭐⭐⭐ 보이는 것 정리하기**
HTTPS 접속 한 번의 캡처에서, 중간의 관찰자가 알 수 있는 정보를 패킷 번호와 함께 모두 나열하고, 각 정보를 가리는 기술(Part 6 · Part 8)을 짝지어 봅니다.

::: details 정답 보기
(1) DNS 질문 · 응답의 도메인 → DoH · DoT, (2) TCP · IP 헤더의 목적지 IP · 포트 → VPN 등으로 관찰 지점을 바꾸는 것 외에는 가리기 어려움, (3) ClientHello의 SNI → ECH, (4) ClientHello의 ALPN · 암호 스위트 목록(클라이언트 종류 추정 가능) → ECH로 안쪽 확장 일부 보호, (5) TLS 1.2라면 서버 인증서 → TLS 1.3, (6) 패킷 크기 · 개수 · 시간 → 가리기 어려움. HTTP 경로 · 헤더 · 본문은 처음부터 보이지 않습니다.
:::

## 확인 퀴즈

**1.** ClientHello만 고르는 표시 필터와 SNI가 example.com인 것만 고르는 표시 필터를 각각 쓰십시오.

::: details 정답 보기
`tls.handshake.type == 1`과 `tls.handshake.extensions_server_name == "example.com"`입니다.
:::

**2.** TLS 1.3 연결인지 캡처에서 확실히 판단하려면 어느 패킷의 어느 항목을 봐야 합니까?

::: details 정답 보기
ServerHello의 `supported_versions` 확장입니다. 여기에 TLS 1.3이 있으면 1.3 연결입니다.
:::

**3.** TLS 1.3 캡처에서 서버 인증서가 보이지 않는 이유는 무엇입니까?

::: details 정답 보기
ServerHello에서 key_share를 교환한 직후부터 암호화되고, Certificate 메시지가 그 뒤에 오기 때문입니다.
:::

**4.** Content Type 23(Application Data) 레코드는 무엇을 뜻합니까?

::: details 정답 보기
암호화된 데이터입니다. HTTP 요청 · 응답뿐 아니라 TLS 1.3의 암호화된 핸드셰이크 메시지도 이 이름으로 보입니다.
:::

## 정리

- TLS 데이터는 레코드 단위로 TCP에 실리며, Content Type 22는 핸드셰이크, 23은 암호화된 데이터입니다.
- ClientHello에는 암호 스위트 목록, SNI, ALPN, supported_versions, key_share가 평문으로 들어 있습니다.
- 버전 칸의 TLS 1.2는 호환용이고, 실제 버전은 ServerHello의 supported_versions로 판단합니다.
- TLS 1.3은 ServerHello 뒤(인증서 포함)를 암호화하고, TLS 1.2는 인증서가 평문으로 보입니다.
- `tls.handshake.extensions_server_name`을 열로 추가하면 내 PC가 접속한 HTTPS 도메인을 한눈에 볼 수 있으며, 이것이 SNI가 평문이라는 증거입니다.
- 브라우저 캡처에서는 QUIC · GREASE · ECH 같은 요소가 함께 보일 수 있습니다.

## 다음 단계

내 PC 한 대의 패킷에서 시야를 넓혀, 이 패킷들이 지나가는 인터넷 전체의 구조와 정책을 봅니다. [Part 8. 인터넷의 구조와 정책](../part8-internet/)으로 넘어갑니다. 이 레슨에서 직접 본 SNI와 DNS가 Part 8의 차단 기술 · 프라이버시 기술 이야기의 출발점이 됩니다.
