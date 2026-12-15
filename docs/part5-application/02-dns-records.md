---
title: DNS 레코드와 nslookup · Resolve-DnsName
---

# DNS 레코드와 nslookup · Resolve-DnsName

<LessonMeta level="중급" :minutes="40" prev="캐시 → 리졸버 → 루트 → TLD → 권한 있는 네임서버 순으로 이름이 주소로 바뀌는 과정을 배웠습니다." />

## 이번에 배울 것

- DNS 레코드가 무엇이고 어떤 칸으로 이루어지는지
- 주요 레코드 종류: A · AAAA · CNAME · MX · NS · TXT · SOA · PTR (그리고 SRV · CAA)
- `nslookup`으로 조회하기: 기본 조회, 종류 지정, DNS 서버 지정
- `Resolve-DnsName`으로 조회하기: 결과를 골라 보기
- 역방향 조회(IP → 이름)
- "권한 없는 응답"과 "권한 있는 응답"의 차이

## 먼저 알아 둘 것

- [DNS: 이름을 주소로 바꾸는 전화번호부](./01-dns-flow)에서 리졸버, 권한 있는 네임서버, TTL을 배웠습니다.
- 이 레슨의 출력에서 `example.com`의 IP 주소와 네임서버 이름, 일부 값은 예시로 바꿔 적었습니다. 실제 조회 결과는 시점에 따라 달라집니다.

## 비유로 이해하기

DNS의 한 도메인은 **회사 안내 데스크의 연락처 카드 묶음**과 같습니다.

| 연락처 카드 | DNS 레코드 |
|---|---|
| 사무실 주소 | A(IPv4 주소) · AAAA(IPv6 주소) |
| "홍보팀은 본사 번호로 연결" 같은 별칭 | CNAME(다른 이름을 가리키는 별명) |
| 우편물 받는 곳 | MX(메일 서버) |
| 이 카드 묶음을 관리하는 안내 데스크 목록 | NS(네임서버) |
| 메모 칸(인증 문구, 정책) | TXT(자유로운 문자열) |
| 카드 묶음의 관리 정보(담당자, 버전) | SOA(영역 관리 정보) |
| 전화번호로 이름 찾기 | PTR(역방향 조회) |

같은 회사 이름으로도 "주소를 알려 주세요", "우편은 어디로 보내요?"처럼 **무엇을 묻느냐**에 따라 다른 카드가 나옵니다. DNS 조회도 이름과 함께 **레코드 종류**를 지정해서 묻습니다.

## 개념 설명

### 레코드의 생김새

DNS 레코드 하나는 다음 다섯 칸으로 이루어집니다. 네임서버 설정 파일에서는 이렇게 한 줄로 씁니다.

```text
이름               TTL     클래스  종류    값
www.example.com.   300     IN      A       203.0.113.10
example.com.       3600    IN      MX      10 mail.example.com.
```

| 칸 | 뜻 |
|---|---|
| 이름 | 어떤 이름에 대한 정보인지 |
| TTL | 캐시에 보관해도 되는 시간(초) |
| 클래스 | 거의 항상 `IN`(Internet) |
| 종류 | A, MX 등 레코드 종류 |
| 값 | 종류에 따라 IP 주소, 다른 이름, 문자열 등 |

### 주요 레코드 종류

| 종류 | 이름 | 값 | 쓰임 |
|---|---|---|---|
| A | Address | IPv4 주소 | 이름 → IPv4 |
| AAAA | IPv6 Address | IPv6 주소 | 이름 → IPv6 |
| CNAME | Canonical Name | 다른 도메인 이름 | 별명. "이 이름은 저 이름과 같다" |
| MX | Mail Exchanger | 우선순위 + 메일 서버 이름 | 이 도메인의 메일을 받는 서버 |
| NS | Name Server | 네임서버 이름 | 이 도메인을 관리하는 권한 있는 네임서버 |
| TXT | Text | 자유 문자열 | 도메인 소유 확인, 메일 발신 정책(SPF 등) |
| SOA | Start of Authority | 주 네임서버, 관리자, 일련번호 등 | 영역(zone) 전체의 관리 정보 |
| PTR | Pointer | 도메인 이름 | IP → 이름(역방향) |
| SRV | Service | 우선순위, 가중치, 포트, 서버 | 특정 서비스의 서버와 포트 안내 |
| CAA | Certification Authority Authorization | 인증 기관 이름 | 이 도메인의 인증서를 발급해도 되는 기관 지정 |

처음에는 **A · AAAA · CNAME · MX · NS · TXT** 여섯 개를 먼저 익히면 충분합니다.

### CNAME이 이어지는 모습

```mermaid
flowchart LR
  q["www.example.com<br/>주소는?"] --> c1["CNAME<br/>example.cdn-provider.net"]
  c1 --> c2["CNAME<br/>edge12.cdn-provider.net"]
  c2 --> a["A<br/>198.51.100.77"]
```

`www.example.com`이 CNAME으로 다른 이름을 가리키면, 리졸버는 그 이름을 다시 조회합니다. 위 그림은 두 번 이어진 뒤 마지막에 A 레코드에서 IP를 얻는 모습입니다. 웹사이트가 [CDN](../part8-internet/02-cdn)을 쓸 때 이런 연결을 자주 봅니다. CDN 회사가 주소를 바꿔도 사이트 쪽 설정은 그대로 둘 수 있다는 것이 CNAME의 장점입니다. 위 이름들은 설명용 예시입니다.

::: info CNAME 규칙 하나
어떤 이름에 CNAME을 두면 같은 이름에 다른 레코드(A, MX 등)를 함께 둘 수 없습니다. 그래서 `example.com`처럼 도메인 맨 꼭대기(apex)에는 NS · SOA가 반드시 있으므로 CNAME을 쓸 수 없습니다. 일부 DNS 서비스는 이를 우회하는 자체 기능(ALIAS, CNAME flattening 등)을 제공합니다.
:::

### nslookup: 기본 조회

`nslookup`은 Windows · macOS · Linux에 모두 있는 오래된 DNS 조회 도구입니다.

```powershell
PS> nslookup example.com
```

```text
Server:  UnKnown
Address:  192.168.0.1

Non-authoritative answer:
Name:    example.com
Addresses:  2001:db8::10
          203.0.113.10
```

| 줄 | 뜻 |
|---|---|
| `Server` · `Address` | 질문을 받은 DNS 서버(여기서는 공유기). 이름을 모르면 `UnKnown`으로 나옵니다 |
| `Non-authoritative answer` | **권한 없는 응답**. 권한 있는 네임서버가 아니라 리졸버의 캐시 등에서 온 답이라는 뜻 |
| `Name` | 조회한 이름 |
| `Addresses` | 찾은 주소(IPv6 · IPv4 모두) |

한국어 Windows에서는 `서버:`, `권한 없는 응답:`, `이름:`처럼 한국어로 나옵니다. "권한 없는 응답"은 틀린 답이라는 뜻이 아닙니다. 대부분의 조회는 리졸버를 거치므로 이렇게 나오는 것이 정상입니다.

::: info dig
Linux · macOS에서는 더 자세한 정보를 보여 주는 `dig` 명령을 많이 씁니다. 예: `dig example.com MX`. Windows에는 기본으로 들어 있지 않습니다.
:::

### nslookup: 종류와 서버 지정

`-type=종류`로 레코드 종류를, 맨 뒤에 서버 주소를 적어 질문할 DNS 서버를 고릅니다.

```powershell
PS> nslookup -type=mx example.com 8.8.8.8
```

```text
Server:  dns.google
Address:  8.8.8.8

Non-authoritative answer:
example.com	MX preference = 0, mail exchanger = (root)
```

`8.8.8.8`(Google 공개 DNS)에게 `example.com`의 MX를 물었습니다. 값이 `(root)`, 즉 `.`인 MX는 **"이 도메인은 메일을 받지 않는다"** 는 특별한 표시입니다(Null MX, RFC 7505). `example.com`은 예제용 도메인이라 메일을 받지 않기 때문입니다. 일반 도메인이라면 이렇게 나옵니다(예시).

```text
example.org	MX preference = 10, mail exchanger = mail1.example.org
example.org	MX preference = 20, mail exchanger = mail2.example.org
```

`preference`(우선순위)는 **숫자가 작을수록 먼저** 시도합니다. `mail1`이 응답하지 않으면 `mail2`로 보냅니다.

### Resolve-DnsName: PowerShell 방식

`Resolve-DnsName`은 Windows 8 · Windows Server 2012 이후 PowerShell에 들어 있는 명령입니다. `-Type`으로 종류를, `-Server`로 DNS 서버를 지정합니다.

```powershell
PS> Resolve-DnsName example.com -Type AAAA
```

```text
Name                                           Type   TTL   Section    IPAddress
----                                           ----   ---   -------    ---------
example.com                                    AAAA   300   Answer     2001:db8::10
example.com                                    AAAA   300   Answer     2001:db8::11
```

`Section` 칸의 `Answer`는 질문에 대한 직접적인 답이라는 뜻입니다. 답과 함께 참고용으로 따라오는 정보는 `Additional`로 표시됩니다.

NS 레코드를 조회하면 이 도메인을 관리하는 네임서버가 나옵니다.

```powershell
PS> Resolve-DnsName example.com -Type NS | Where-Object Section -eq 'Answer'
```

```text
Name                           Type   TTL   Section    NameHost
----                           ----   ---   -------    --------
example.com                    NS     21600 Answer     ns1.example-dns.net
example.com                    NS     21600 Answer     ns2.example-dns.net
```

그냥 실행하면 네임서버들의 IP 주소가 `Additional` 구역으로 길게 함께 나오므로, `Where-Object`로 `Answer`만 골랐습니다. 네임서버 이름은 예시이며, 실제로는 도메인이 맡긴 DNS 서비스 회사의 서버 이름이 나옵니다. 네임서버를 두 대 이상 두는 것은 한 대가 고장 나도 조회가 되게 하기 위해서입니다.

### TXT와 SOA

```powershell
PS> Resolve-DnsName example.com -Type TXT
```

```text
Name                                     Type   TTL   Section    Strings
----                                     ----   ---   -------    -------
example.com                              TXT    300   Answer     {v=spf1 -all}
example.com                              TXT    300   Answer     {verification-token-example}
```

TXT에는 자유로운 문자열이 들어갑니다. `v=spf1 -all`은 **SPF**(Sender Policy Framework, 이 도메인 이름으로 메일을 보낼 수 있는 서버 목록) 정책으로, `-all`은 "어떤 서버도 이 도메인 이름으로 메일을 보낼 수 없다"는 뜻입니다. 두 번째 줄처럼 외부 서비스가 "이 도메인의 주인이 맞는지" 확인하려고 요구하는 문자열을 넣기도 합니다(값은 예시).

```powershell
PS> Resolve-DnsName example.com -Type SOA
```

```text
Name                        Type TTL   Section    PrimaryServer               NameAdministrator           SerialNumber
----                        ---- ---   -------    -------------               -----------------           ------------
example.com                 SOA  1800  Answer     ns1.example-dns.net         dns.example-dns.net         2026121501
```

SOA는 영역 관리 정보입니다. `NameAdministrator`의 첫 점은 사실 `@`를 뜻해서 관리자 메일 주소를 나타내고, `SerialNumber`는 영역 내용을 고칠 때마다 올리는 번호입니다. 날짜 형식(YYYYMMDDnn)으로 매기는 곳이 많지만 규칙은 관리자 마음입니다.

### 역방향 조회: IP로 이름 찾기

IP 주소로 이름을 찾는 것을 **역방향 조회**(reverse lookup)라고 하고, PTR 레코드를 씁니다. IPv4 주소는 거꾸로 뒤집어 `in-addr.arpa`라는 특별한 도메인 아래에서 찾습니다.

```powershell
PS> Resolve-DnsName 8.8.8.8
```

```text
Name                           Type   TTL   Section    NameHost
----                           ----   ---   -------    --------
8.8.8.8.in-addr.arpa           PTR    3600  Answer     dns.google
```

`8.8.8.8`은 `8.8.8.8.in-addr.arpa`로 바뀌어 조회되었고, 이름은 `dns.google`입니다. 예를 들어 `203.0.113.10`이라면 `10.113.0.203.in-addr.arpa`로 조회합니다. PTR은 IP 주소를 관리하는 쪽(보통 인터넷 회사 · 호스팅 회사)이 등록하므로, 등록되지 않은 IP가 많습니다. 그때는 "이름이 존재하지 않음" 오류가 납니다. 메일 서버는 역방향 이름이 제대로 등록되어 있지 않으면 스팸으로 의심받기 쉽습니다.

### 원하는 칸만 골라 보기

`Resolve-DnsName`은 객체를 돌려주므로 필요한 값만 뽑기 쉽습니다.

```powershell
PS> (Resolve-DnsName example.com -Type A).IPAddress
```

```text
203.0.113.10
203.0.113.11
```

스크립트에서 "이 이름의 IP만" 필요할 때 이렇게 씁니다. `nslookup`은 글자를 출력할 뿐이라 이런 처리가 번거롭습니다.

### nslookup과 Resolve-DnsName 비교

| 하고 싶은 일 | nslookup | Resolve-DnsName |
|---|---|---|
| 기본 조회 | `nslookup example.com` | `Resolve-DnsName example.com` |
| 종류 지정 | `nslookup -type=mx example.com` | `Resolve-DnsName example.com -Type MX` |
| DNS 서버 지정 | `nslookup example.com 8.8.8.8` | `Resolve-DnsName example.com -Server 8.8.8.8` |
| 역방향 | `nslookup 8.8.8.8` | `Resolve-DnsName 8.8.8.8` |
| 캐시 · hosts 무시하고 DNS만 | 원래 DNS만 물음 | `-DnsOnly` |
| 결과 가공 | 어려움 | 쉬움(객체) |
| 다른 운영체제 | 있음 | Windows 전용 |

::: tip nslookup은 hosts 파일을 보지 않습니다
`nslookup`은 운영체제의 이름 찾기 과정을 거치지 않고 DNS 서버에 **직접** 묻습니다. 그래서 hosts 파일에 적어 둔 이름은 `nslookup`으로는 안 나오고, 브라우저와 `Resolve-DnsName`(기본값)에서는 나옵니다. 둘의 결과가 다르면 hosts 파일이나 캐시를 의심해 볼 수 있습니다.
:::

## 자주 하는 오해

- **많이 하는 생각**: "`Non-authoritative answer`(권한 없는 응답)는 믿을 수 없는 답이다."
  **실제로는**: 리졸버의 캐시에서 온 답이라는 뜻일 뿐, 원래 권한 있는 네임서버가 준 답을 그대로 전달한 것입니다. 대부분의 조회가 이렇게 나옵니다.

- **많이 하는 생각**: "도메인 하나에는 IP 주소가 하나다."
  **실제로는**: A 레코드를 여러 개 둘 수 있고, IPv6용 AAAA도 따로 있습니다. 위치나 시점에 따라 다른 IP를 주는 서비스(CDN 등)도 많습니다.

- **많이 하는 생각**: "MX의 숫자는 서버 번호다."
  **실제로는**: 우선순위이고, **작을수록 먼저** 씁니다. 같은 숫자면 번갈아 씁니다.

- **많이 하는 생각**: "역방향 조회로 어떤 IP든 주인 이름을 알 수 있다."
  **실제로는**: PTR은 등록된 경우에만 나오고, 나오더라도 인터넷 회사 · 클라우드 회사의 일반적인 이름인 경우가 많습니다. 실제 서비스 이름과 다를 수 있습니다.

## 직접 해 보기

### 1. ⭐ A와 AAAA 조회

`nslookup example.com`을 실행해, IPv4 주소와 IPv6 주소를 구분해서 적어 보세요.

::: details 정답 보기
`Addresses` 아래에 `:`가 들어 있는 주소가 IPv6(AAAA), 점으로 구분된 네 숫자가 IPv4(A)입니다. 실제 주소는 이 레슨의 예시 값과 다릅니다.
:::

### 2. ⭐ 메일 서버 확인

`Resolve-DnsName example.com -Type MX`를 실행하고, 결과의 의미를 설명해 보세요.

::: details 정답 보기
`NameExchange`가 `.`이고 `Preference`가 0인 결과가 나옵니다. Null MX로, "이 도메인은 메일을 받지 않는다"는 뜻입니다. 예제용 도메인이기 때문입니다.
:::

### 3. ⭐⭐ DNS 서버를 바꿔서 묻기

`Resolve-DnsName example.com -Server 1.1.1.1`과 `Resolve-DnsName example.com -Server 8.8.8.8`의 결과를 비교해 보세요. IP와 TTL이 같습니까?

::: details 정답 보기
IP는 보통 같지만 **TTL은 다를 수 있습니다**. 각 리졸버가 캐시에 답을 넣은 시점이 달라서, 남은 시간이 다르게 보이기 때문입니다. CDN을 쓰는 도메인이라면 리졸버 위치에 따라 IP 자체가 달라지기도 합니다. 회사 네트워크에서 외부 DNS가 막혀 있으면 오류가 날 수 있습니다.
:::

### 4. ⭐⭐ 네임서버와 SOA

`Resolve-DnsName example.com -Type NS | Where-Object Section -eq 'Answer'`와 `Resolve-DnsName example.com -Type SOA`를 실행해, NS 목록 중 SOA의 `PrimaryServer`와 같은 것이 있는지 확인해 보세요.

::: details 정답 보기
보통 SOA의 `PrimaryServer`는 NS 목록 중 하나와 같습니다. NS는 "이 도메인을 맡은 네임서버 목록"이고, SOA의 PrimaryServer는 그중 "원본을 관리하는 주 서버"를 가리킵니다. DNS 서비스에 따라 다르게 표시되기도 합니다.
:::

### 5. ⭐⭐⭐ 역방향 조회와 in-addr.arpa

`198.51.100.25`를 역방향 조회할 때 실제로 묻는 이름은 무엇입니까? 그리고 `Resolve-DnsName 1.1.1.1`을 실행해 결과 이름을 확인해 보세요.

::: details 정답 보기
`25.100.51.198.in-addr.arpa`입니다. 주소 네 덩어리를 거꾸로 뒤집고 뒤에 `in-addr.arpa`를 붙입니다. `1.1.1.1`을 조회하면 `1.1.1.1.in-addr.arpa`의 PTR로 `one.one.one.one`이 나옵니다(Cloudflare가 등록한 이름이며, 바뀔 수 있습니다).
:::

## 확인 퀴즈

**1. IPv6 주소를 담는 레코드 종류는?**

::: details 정답 보기
AAAA입니다.
:::

**2. CNAME 레코드의 값에는 무엇이 들어갑니까?**

::: details 정답 보기
IP 주소가 아니라 **다른 도메인 이름**이 들어갑니다. 리졸버는 그 이름을 다시 조회해 최종 주소를 찾습니다.
:::

**3. MX 우선순위가 10과 20인 서버가 있을 때 먼저 시도하는 쪽은?**

::: details 정답 보기
숫자가 작은 10번 서버입니다.
:::

**4. `nslookup example.com 8.8.8.8`에서 `8.8.8.8`은 무엇을 뜻합니까?**

::: details 정답 보기
질문을 보낼 DNS 서버입니다. 설정된 기본 DNS 서버 대신 `8.8.8.8`에게 묻습니다.
:::

**5. hosts 파일에 적은 이름이 `nslookup`으로는 안 나오는 이유는?**

::: details 정답 보기
`nslookup`은 운영체제의 이름 찾기 과정(캐시 · hosts 파일)을 거치지 않고 DNS 서버에 직접 묻기 때문입니다.
:::

## 정리

- DNS 레코드는 이름 · TTL · 클래스 · 종류 · 값으로 이루어집니다.
- A · AAAA는 주소, CNAME은 별명, MX는 메일 서버, NS는 네임서버, TXT는 문자열, SOA는 관리 정보, PTR은 역방향입니다.
- `nslookup 이름 [서버]`, `nslookup -type=종류`로 조회하고, "권한 없는 응답"은 리졸버를 거친 정상적인 답입니다.
- `Resolve-DnsName -Type -Server`는 결과를 객체로 돌려줘 원하는 칸만 고르기 쉽습니다.
- 역방향 조회는 IP를 뒤집어 `in-addr.arpa` 아래의 PTR을 찾습니다.

## 다음 단계

이름으로 주소를 찾았으니 이제 그 서버와 대화할 차례입니다. [HTTP 요청과 응답 읽기](./03-http-basics)에서 웹의 대화를 글자 그대로 읽어 봅니다.
