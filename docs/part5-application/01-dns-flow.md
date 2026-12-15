---
title: 'DNS: 이름을 주소로 바꾸는 전화번호부'
---

# DNS: 이름을 주소로 바꾸는 전화번호부

<LessonMeta level="중급" :minutes="40" prev="netstat과 Get-NetTCPConnection으로 내 PC의 연결 · 대기 포트 · 프로그램을 읽었습니다." />

## 이번에 배울 것

- DNS가 왜 필요한지: 사람은 이름, 컴퓨터는 숫자
- 도메인 이름의 구조: 루트 · TLD · 2단계 도메인 · 서브도메인
- 이름이 주소로 바뀌는 순서: 캐시 → hosts 파일 → 리졸버 → 루트 → TLD → 권한 있는 네임서버
- 재귀 질의와 반복 질의의 차이
- TTL과 캐시: 같은 질문을 매번 하지 않는 방법
- 내 PC가 쓰는 DNS 서버 확인하기, DNS 캐시 들여다보기

## 먼저 알아 둘 것

- [IP 주소](../part3-ip/01-ipv4)에서 인터넷의 모든 통신은 IP 주소로 이루어진다는 것을 배웠습니다.
- [UDP](../part4-transport/04-udp)에서 DNS가 주로 UDP 53번을 쓴다는 것을 봤습니다.
- 예시 값: 내 PC `192.168.0.10`, 공유기 `192.168.0.1`, `example.com`의 주소 `203.0.113.10`(실제 주소가 아닌 문서용 주소로 바꿔 적었습니다)

## 비유로 이해하기

DNS(Domain Name System)는 **전화번호부와 114 안내**를 합친 것과 비슷합니다.

| 전화 | DNS |
|---|---|
| "한빛 피자" 가게 이름 | 도메인 이름 `example.com` |
| 전화번호 02-123-4567 | IP 주소 `203.0.113.10` |
| 내 휴대폰 최근 통화 목록 | 내 PC의 DNS 캐시 |
| 114 안내원 | 리졸버(대신 찾아 주는 DNS 서버) |
| "서울 지역은 저쪽 안내처에 물어보세요" | 루트 · TLD 서버의 안내 |
| 가게가 직접 등록한 번호 | 권한 있는 네임서버의 답 |

114 안내원은 모든 번호를 외우고 있지 않습니다. 모르면 지역 안내처에 묻고, 거기서 다시 가게 쪽 안내처를 알려 주면 그곳에 물어서 번호를 받아 옵니다. 그리고 한 번 찾은 번호는 **한동안 메모해 두었다가** 다음에 같은 질문이 오면 바로 답합니다. DNS도 정확히 이렇게 동작합니다.

## 개념 설명

### DNS가 왜 필요한가

컴퓨터끼리는 `203.0.113.10` 같은 IP 주소로만 통신합니다. 하지만 사람이 수많은 숫자를 외울 수는 없고, 서버를 옮기면 IP가 바뀔 수도 있습니다. 그래서 **이름**과 **주소**를 따로 두고, 이름을 주소로 바꿔 주는 체계를 만들었습니다. 이것이 DNS입니다.

DNS 덕분에 서비스 운영자는 서버를 옮겨도 DNS의 주소만 바꾸면 되고, 사용자는 늘 같은 이름으로 접속할 수 있습니다.

### 도메인 이름의 구조

```mermaid
flowchart TD
  root["루트 (.)"] --> com["com"]
  root --> kr["kr"]
  root --> org["org"]
  com --> ex["example.com"]
  kr --> cokr["co.kr"]
  ex --> www["www.example.com"]
  ex --> api["api.example.com"]
```

도메인 이름은 **오른쪽에서 왼쪽으로** 갈수록 범위가 좁아지는 나무 구조입니다.

| 부분 | 예 | 이름 |
|---|---|---|
| 맨 오른쪽 점 | `.` (보통 생략) | 루트(root) |
| `com`, `kr`, `org`, `net` | `com` | 최상위 도메인(TLD, Top-Level Domain) |
| 그 왼쪽 | `example` | 2단계 도메인(사용자가 등록하는 부분) |
| 더 왼쪽 | `www`, `api` | 서브도메인(등록한 사람이 자유롭게 만듦) |

`www.example.com`은 사실 맨 끝에 점이 하나 숨어 있는 `www.example.com.`입니다. 이 마지막 점이 루트입니다. 각 단계는 자기 바로 아래 단계가 **어느 서버에 정보가 있는지**만 알고 있습니다. 루트는 `com`을 맡은 서버를, `com` 서버는 `example.com`을 맡은 서버를 압니다. 이렇게 관리를 나눠 맡기는 것을 **위임**(delegation)이라고 합니다.

### 이름이 주소로 바뀌는 순서

브라우저에 `www.example.com`을 쳤을 때 일어나는 일입니다.

```mermaid
sequenceDiagram
  participant B as 브라우저
  participant OS as 내 PC (스텁 리졸버)
  participant R as 리졸버 (공유기 또는 ISP DNS)
  participant Root as 루트 서버
  participant TLD as com 서버
  participant Auth as example.com 네임서버
  B->>OS: www.example.com 주소는?
  Note over OS: 캐시 · hosts 파일 확인
  OS->>R: www.example.com 주소는? (재귀 질의)
  Note over R: 캐시 확인, 없으면 직접 찾아감
  R->>Root: www.example.com?
  Root->>R: com은 이 서버들에게 물어봐
  R->>TLD: www.example.com?
  TLD->>R: example.com은 이 네임서버에게 물어봐
  R->>Auth: www.example.com?
  Auth->>R: 203.0.113.10 (TTL 300초)
  R->>OS: 203.0.113.10
  OS->>B: 203.0.113.10
```

1. **브라우저 · 운영체제 캐시**: 최근에 찾아본 적이 있으면 그 답을 바로 씁니다. 브라우저도 자체 캐시를 갖고 있습니다.
2. **hosts 파일**: Windows의 `C:\Windows\System32\drivers\etc\hosts` 파일에 이름과 주소를 직접 적어 두었다면 그 값을 씁니다.
3. **리졸버에게 묻기**: 내 PC의 DNS 담당 부분(**스텁 리졸버**, stub resolver)은 직접 찾아다니지 않고, 설정된 DNS 서버(**리졸버**, 재귀 리졸버라고도 함)에게 "답을 찾아서 알려 줘"라고 맡깁니다. 집에서는 보통 공유기가 이 질문을 받아 인터넷 회사(ISP)의 DNS 서버로 넘깁니다.
4. **리졸버가 직접 찾아가기**: 리졸버는 자기 캐시에 없으면 **루트 서버** → **TLD 서버**(`com`) → **권한 있는 네임서버**(authoritative name server, `example.com`의 정보를 실제로 관리하는 서버) 순서로 물어 갑니다. 루트와 TLD는 답을 주지 않고 "다음에 물어볼 곳"만 알려 줍니다.
5. **답 전달과 캐시**: 권한 있는 네임서버가 IP 주소를 알려 주면, 리졸버는 그 답을 캐시에 넣고 내 PC에 전달합니다. 내 PC도 캐시에 넣습니다.

이 모든 과정이 보통 수 ms ~ 수십 ms 안에 끝납니다. 캐시에 답이 있으면 1 ~ 3단계에서 바로 끝나므로 훨씬 빠릅니다.

### 재귀 질의와 반복 질의

| 구분 | 재귀 질의(recursive) | 반복 질의(iterative) |
|---|---|---|
| 누가 누구에게 | 내 PC → 리졸버 | 리졸버 → 루트 · TLD · 권한 서버 |
| 요청의 뜻 | "끝까지 찾아서 최종 답을 줘" | "아는 만큼만 알려 줘" |
| 돌아오는 답 | 최종 IP 주소(또는 "없음") | 최종 답 또는 "다음엔 저기 물어봐" |
| 비유 | 114에 맡기기 | 안내처를 하나씩 돌아다니기 |

내 PC는 리졸버에게 **한 번만** 묻고 결과를 기다립니다. 실제로 여러 곳을 돌아다니는 수고는 리졸버가 합니다. 그래서 리졸버의 캐시가 많이 쌓일수록 모든 사용자의 조회가 빨라집니다.

### TTL과 캐시

DNS 답에는 **TTL**(Time To Live, 이 답을 캐시에 보관해도 되는 시간, 초 단위)이 붙어 있습니다. 위 그림에서 `TTL 300초`는 "5분 동안은 다시 묻지 말고 이 답을 써도 된다"는 뜻입니다.

| TTL | 장점 | 단점 |
|---|---|---|
| 길게(예: 86400초 = 하루) | 조회가 적어 빠르고 서버 부담이 적음 | 주소를 바꾸면 전 세계에 퍼지는 데 오래 걸림 |
| 짧게(예: 60초) | 주소 변경이 빨리 반영됨 | 조회가 잦아짐 |

서버를 옮길 계획이 있으면 미리 TTL을 짧게 줄여 두었다가 옮기는 이유가 이것입니다. "DNS를 바꿨는데 아직 옛날 서버로 가요"라는 현상은 대부분 어딘가의 캐시에 옛 답이 TTL만큼 남아 있기 때문입니다.

### 내 PC가 쓰는 DNS 서버 확인하기

```powershell
PS> Get-DnsClientServerAddress -AddressFamily IPv4
```

```text
InterfaceAlias               Interface Address ServerAddresses
                             Index     Family
--------------               --------- ------- ---------------
Wi-Fi                               12 IPv4    {192.168.0.1}
이더넷                              8 IPv4    {}
Loopback Pseudo-Interface 1          1 IPv4    {}
```

Wi-Fi 연결이 DNS 서버로 `192.168.0.1`(공유기)을 쓰고 있습니다. 이 값은 보통 [DHCP](../part3-ip/04-dhcp-router)로 IP 주소와 함께 자동으로 받아 옵니다. 연결되지 않은 네트워크 카드는 비어 있습니다. `ipconfig /all`의 `DNS 서버` 줄에서도 같은 값을 볼 수 있습니다.

### DNS 캐시 들여다보기

Windows가 지금 기억하고 있는 DNS 답을 볼 수 있습니다.

```powershell
PS> Get-DnsClientCache | Select-Object -First 3
```

```text
Entry                     RecordName                Record Status    Section TimeTo Data L Data
                                                    Type                     Live   ength
-----                     ----------                ------ ------    ------- ------ ------ ----
example.com               example.com               A      Success   Answer     245      4 203.0.113.10
www.example.com           www.example.com           A      Success   Answer     187      4 203.0.113.10
localhost                 localhost                 A      Success   Answer   86400      4 127.0.0.1
```

| 칸 | 뜻 |
|---|---|
| `Entry` · `RecordName` | 조회한 이름 |
| `Record Type` | 레코드 종류(A는 IPv4 주소, [다음 레슨](./02-dns-records)에서 자세히) |
| `TimeToLive` | 앞으로 몇 초 더 캐시에 남는지 |
| `Data` | 답(IP 주소) |

`TimeToLive`는 시간이 지날수록 줄어들고, 0이 되면 캐시에서 사라집니다. 몇 초 뒤 다시 실행하면 숫자가 줄어든 것을 볼 수 있습니다. `ipconfig /displaydns`로도 같은 내용을 볼 수 있습니다.

::: tip DNS 캐시 비우기
캐시에 옛 답이 남아 접속이 이상할 때는 캐시를 비울 수 있습니다.

```powershell
PS> ipconfig /flushdns
```

```text
Windows IP 구성

DNS 확인자 캐시를 플러시했습니다.
```

캐시가 비워질 뿐 설정은 바뀌지 않으므로 되돌릴 필요가 없습니다. 다음 조회부터 다시 채워집니다. 브라우저는 자체 캐시가 따로 있어 브라우저를 다시 시작해야 반영되기도 합니다.
:::

### hosts 파일

hosts 파일은 DNS보다 먼저 확인되는 **내 PC 전용 전화번호부**입니다. 내용을 읽어 보면 대부분 `#`으로 시작하는 설명 줄입니다.

```powershell
PS> Get-Content "$env:SystemRoot\System32\drivers\etc\hosts" | Select-Object -Last 4
```

```text
# localhost name resolution is handled within DNS itself.
#	127.0.0.1       localhost
#	::1             localhost
```

`#`이 붙은 줄은 설명(주석)이라 효과가 없습니다. 개발자는 `127.0.0.1  myapp.test`처럼 줄을 추가해 테스트용 이름을 내 PC로 연결하기도 합니다. 반대로 악성 프로그램이 이 파일을 고쳐 은행 이름을 가짜 서버로 연결하는 경우도 있어서, 접속이 이상할 때 확인해 볼 곳 중 하나입니다.

::: warning hosts 파일 수정은 신중하게
hosts 파일을 고치려면 관리자 권한이 필요하고, 잘못 적으면 특정 사이트가 열리지 않습니다. 고치기 전에 파일을 복사해 두고, 문제가 생기면 추가한 줄을 지우거나 줄 앞에 `#`을 붙여 되돌립니다. 이 레슨에서는 읽기만 합니다.
:::

### 이름 조회를 명령으로 해 보기

```powershell
PS> Resolve-DnsName www.example.com -Type A
```

```text
Name                                           Type   TTL   Section    IPAddress
----                                           ----   ---   -------    ---------
www.example.com                                A      231   Answer     203.0.113.10
www.example.com                                A      231   Answer     203.0.113.11
```

`www.example.com`에 IPv4 주소가 두 개 등록되어 있다는 답입니다. 하나의 이름에 주소를 여러 개 두면 접속을 나눠 받거나 한쪽이 고장 났을 때 다른 쪽으로 갈 수 있습니다. `Resolve-DnsName`과 `nslookup`의 자세한 사용법은 [다음 레슨](./02-dns-records)에서 배웁니다.

::: info 공개 DNS 리졸버
공유기나 ISP 대신 공개 리졸버를 쓸 수도 있습니다. 널리 알려진 것으로 Cloudflare `1.1.1.1`, Google `8.8.8.8`, Quad9 `9.9.9.9` 등이 있습니다. 어떤 리졸버를 쓰느냐에 따라 속도와 개인정보 처리 방침이 다르므로, 바꾸기 전에 각 서비스의 공식 안내를 확인합니다. 기본 DNS 질문은 암호화되지 않는데, 이를 암호화하는 DoH · DoT는 [Part 8](../part8-internet/04-privacy-tech)에서 다룹니다.
:::

## 자주 하는 오해

- **많이 하는 생각**: "DNS 서버 하나가 세상의 모든 이름과 주소를 알고 있다."
  **실제로는**: 루트는 TLD를, TLD는 각 도메인의 네임서버를 알 뿐입니다. 정보는 수많은 권한 있는 네임서버에 **나뉘어** 있고, 리졸버가 위에서부터 따라 내려가며 찾습니다.

- **많이 하는 생각**: "DNS 주소를 바꾸면 바로 모든 사람에게 반영된다."
  **실제로는**: 전 세계 리졸버와 PC가 옛 답을 **TTL만큼** 캐시에 들고 있습니다. TTL이 하루라면 길게는 하루 가까이 옛 주소로 가는 사람이 있을 수 있습니다.

- **많이 하는 생각**: "인터넷이 안 되면 무조건 회선 문제다."
  **실제로는**: `ping 8.8.8.8`(IP로 직접)은 되는데 `ping example.com`(이름으로)이 안 된다면, 회선은 멀쩡하고 **DNS만** 문제인 경우입니다. 이 구분이 진단의 첫걸음입니다([단계별 진단](../part9-master/02-troubleshooting)에서 다시 다룹니다).

- **많이 하는 생각**: "`www.example.com`과 `example.com`은 같은 이름이다."
  **실제로는**: DNS에서는 서로 다른 이름이고 따로 등록합니다. 같은 주소를 가리키게 설정하는 경우가 많을 뿐입니다.

## 직접 해 보기

### 1. ⭐ 도메인 이름 나누기

`api.shop.example.co.kr`에서 TLD, 등록한 도메인, 서브도메인을 나눠 보세요.

::: details 정답 보기
- TLD: `kr`
- `co.kr`은 한국의 기업용 2단계 영역이고, 사용자가 등록한 도메인은 `example.co.kr`입니다.
- 서브도메인: `shop`, 그리고 그 아래 `api`

오른쪽에서부터 읽으면 `.`(루트) → `kr` → `co` → `example` → `shop` → `api` 순서로 범위가 좁아집니다.
:::

### 2. ⭐ 내 DNS 서버 찾기

`Get-DnsClientServerAddress -AddressFamily IPv4`를 실행해, 지금 연결된 네트워크가 어떤 DNS 서버를 쓰는지 확인하세요.

::: details 정답 보기
집에서는 보통 공유기 주소(`192.168.0.1` 같은 값)가 나옵니다. 회사에서는 회사 내부 DNS 서버 주소가 나올 수 있습니다. `ServerAddresses`가 `{}`로 비어 있는 줄은 연결되지 않은 네트워크 카드입니다.
:::

### 3. ⭐⭐ TTL이 줄어드는 것 보기

`Resolve-DnsName example.com`을 실행한 직후 `Get-DnsClientCache -Entry example.com`을 실행하고, 30초 뒤에 다시 실행해 `TimeToLive` 값을 비교해 보세요.

::: details 정답 보기
두 번째 실행에서 `TimeToLive`가 약 30 줄어 있습니다. 0이 되면 캐시에서 사라지고, 다음 조회 때 리졸버에게 다시 묻습니다. 리졸버도 캐시를 갖고 있어서, 처음 받은 TTL이 원래 값보다 작게 나올 수 있습니다(리졸버 캐시에 이미 일정 시간 머물렀기 때문).
:::

### 4. ⭐⭐ 조회 과정 그리기

캐시가 모두 비어 있다고 가정하고, 내 PC가 `blog.example.org`의 주소를 받기까지 리졸버가 물어보는 서버를 순서대로 쓰세요.

::: details 정답 보기
1. 루트 서버: "`org`는 이 서버에 물어봐"
2. `org` TLD 서버: "`example.org`는 이 네임서버에 물어봐"
3. `example.org`의 권한 있는 네임서버: "`blog.example.org`는 이 주소야"

내 PC는 리졸버에게 한 번만(재귀 질의) 묻고, 위 세 번(반복 질의)은 리졸버가 합니다.
:::

### 5. ⭐⭐⭐ 이름 문제인지 회선 문제인지 구분하기

"인터넷이 안 된다"는 PC에서 다음 결과가 나왔습니다. 무엇이 문제입니까?

- `Test-NetConnection 8.8.8.8 -Port 443` → `TcpTestSucceeded : True`
- `Resolve-DnsName example.com` → 오류: DNS 이름이 존재하지 않거나 서버 응답 없음

::: details 정답 보기
IP 주소로 인터넷 서버에 TCP 연결이 되므로 회선과 라우팅은 정상입니다. 이름 조회만 실패하므로 **DNS 문제**입니다. `Get-DnsClientServerAddress`로 DNS 서버 설정을 확인하고, `Resolve-DnsName example.com -Server 8.8.8.8`처럼 다른 리졸버를 지정해 보면 설정된 DNS 서버의 문제인지 가려낼 수 있습니다.
:::

## 확인 퀴즈

**1. 루트 서버와 TLD 서버는 최종 IP 주소를 알려 줍니까?**

::: details 정답 보기
아닙니다. "다음에 물어볼 서버"만 알려 줍니다. 최종 주소는 해당 도메인의 **권한 있는 네임서버**가 알려 줍니다.
:::

**2. 내 PC가 리졸버에게 하는 질의는 재귀입니까, 반복입니까?**

::: details 정답 보기
재귀 질의입니다. "끝까지 찾아서 최종 답을 달라"고 맡깁니다.
:::

**3. TTL이 3600인 답은 얼마 동안 캐시에 보관할 수 있습니까?**

::: details 정답 보기
3600초, 즉 1시간입니다.
:::

**4. DNS보다 먼저 확인되는 내 PC의 파일은?**

::: details 정답 보기
hosts 파일(`C:\Windows\System32\drivers\etc\hosts`)입니다. 정확히는 캐시를 먼저 보고, Windows는 hosts 파일 내용도 캐시에 올려 두고 씁니다.
:::

## 정리

- DNS는 사람이 쓰는 도메인 이름을 컴퓨터가 쓰는 IP 주소로 바꿔 주는 체계입니다.
- 도메인 이름은 오른쪽부터 루트 → TLD → 2단계 도메인 → 서브도메인으로 좁아지는 나무 구조이고, 각 단계가 아래 단계를 위임합니다.
- 조회 순서는 캐시 → hosts 파일 → 리졸버이고, 리졸버는 루트 → TLD → 권한 있는 네임서버를 차례로 묻습니다.
- 내 PC → 리졸버는 재귀 질의, 리졸버 → 각 서버는 반복 질의입니다.
- 답에는 TTL이 붙고, 그 시간 동안 캐시에 남아 같은 질문을 줄입니다.
- `Get-DnsClientServerAddress`로 내 DNS 서버를, `Get-DnsClientCache`로 캐시를 볼 수 있습니다.

## 다음 단계

DNS에는 IP 주소 말고도 메일 서버, 별명, 인증용 문자열 등 여러 종류의 정보가 들어 있습니다. [DNS 레코드와 nslookup · Resolve-DnsName](./02-dns-records)에서 레코드 종류와 조회 명령을 배웁니다.
