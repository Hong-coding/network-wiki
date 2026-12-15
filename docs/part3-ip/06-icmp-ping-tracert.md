---
title: ICMP와 ping · tracert로 길 따라가기
---

# ICMP와 ping · tracert로 길 따라가기

<LessonMeta level="초급" :minutes="40" prev="라우터가 라우팅 표와 최장 일치로 다음 홉을 고르고, 홉마다 TTL이 1씩 준다는 것을 배웠습니다." />

## 이번에 배울 것

- ICMP가 무엇이고 왜 필요한지
- 자주 보는 ICMP 메시지: Echo Request · Echo Reply · Destination Unreachable · Time Exceeded
- `ping`의 동작 원리와 출력 읽기: 응답 시간 · TTL · 손실률
- `ping`이 실패할 때 나오는 메시지별 의미
- `ping`으로 MTU 확인하기
- `tracert`가 TTL을 이용해 경로를 알아내는 원리
- `tracert` 출력 읽기와 `*`의 의미
- `Test-Connection` · `Test-NetConnection` · `pathping`

## 먼저 알아 둘 것

- 라우터는 패킷을 전달할 때마다 TTL을 1씩 줄이고, 0이 되면 버립니다. [라우팅](./05-routing)에서 배웠습니다.
- IPv4 헤더의 프로토콜 칸 값 1은 ICMP입니다. [IP 주소](./01-ipv4)를 참고합니다.
- `ping`은 [실습 도구 준비](../part0-start/03-tools)에서 한 번 쳐 봤습니다. 이번에는 출력의 뜻을 하나하나 읽습니다.
- 예시 값: 내 PC `192.168.0.10`, 공유기 `192.168.0.1`, `example.com`은 `203.0.113.10`으로 표시합니다.

## 비유로 이해하기

**ping**은 깜깜한 동굴에서 **"야호!"** 하고 외친 뒤 메아리가 돌아오는 시간을 재는 것과 같습니다. 메아리가 돌아오면 저쪽에 벽(상대)이 있고, 돌아오는 시간으로 거리를 짐작합니다. 메아리가 안 돌아오면 벽이 없거나, 소리를 흡수하는 벽(방화벽)일 수 있습니다.

**tracert**는 택배가 지나는 터미널을 알아내는 장난과 비슷합니다. 택배에 **"터미널 1곳만 지나면 폐기하고 보낸 사람에게 알려 주세요"** 라고 적어 보내면, 첫 번째 터미널이 "여기서 폐기했습니다, ○○ 터미널"이라고 알려 옵니다. 다음에는 "2곳", 그다음엔 "3곳"... 이렇게 늘려 가면 지나는 터미널을 차례로 모두 알 수 있습니다.

## 개념 설명

### ICMP: 네트워크의 알림 · 진단 메시지

IP는 패킷이 사라져도 알려 주지 않습니다. 그러면 길이 막혔는지, 상대가 없는지 알 방법이 없습니다. **ICMP**(Internet Control Message Protocol, 인터넷 제어 메시지 프로토콜)는 라우터와 기기가 **오류와 상태를 알려 주는** 메시지 체계입니다. ICMP 메시지는 IP 패킷 안에 담겨 다닙니다(IP 헤더의 프로토콜 = 1).

| 타입 | 이름 | 언제 |
|---|---|---|
| 8 | Echo Request | "살아 있나요?" (`ping`이 보냄) |
| 0 | Echo Reply | "네, 살아 있어요" (`ping`에 대한 응답) |
| 3 | Destination Unreachable | 목적지에 갈 수 없음(경로 없음, 포트 닫힘, 조각내야 하는데 금지됨 등) |
| 11 | Time Exceeded | TTL이 0이 되어 패킷을 버렸음 (`tracert`가 이용함) |

ICMP는 TCP · UDP처럼 포트 번호가 없습니다. 그래서 "ping이 된다"는 것은 **3계층(IP)까지 통신이 된다**는 뜻이지, 웹 서버(포트 443)가 동작한다는 뜻은 아닙니다.

### ping의 동작

```mermaid
sequenceDiagram
    participant P as 내 PC
    participant T as 대상 203.0.113.10
    P->>T: ICMP Echo Request 1
    T->>P: ICMP Echo Reply 1
    Note over P: 왕복 시간 계산 35ms
    P->>T: ICMP Echo Request 2
    T->>P: ICMP Echo Reply 2
    Note over P: 4번 반복 후 통계 출력
```

`ping`은 대상에게 Echo Request를 보내고 Echo Reply가 돌아올 때까지 걸린 **왕복 시간**(RTT, Round Trip Time)을 잽니다. Windows는 기본으로 4번 보내고 마지막에 통계를 보여 줍니다.

### ping 출력 읽기

```powershell
PS> ping example.com
```

```text
Pinging example.com [203.0.113.10] with 32 bytes of data:
Reply from 203.0.113.10: bytes=32 time=35ms TTL=52
Reply from 203.0.113.10: bytes=32 time=34ms TTL=52
Reply from 203.0.113.10: bytes=32 time=36ms TTL=52
Reply from 203.0.113.10: bytes=32 time=35ms TTL=52

Ping statistics for 203.0.113.10:
    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss),
Approximate round trip times in milli-seconds:
    Minimum = 34ms, Maximum = 36ms, Average = 35ms
```

| 부분 | 뜻 |
|---|---|
| `example.com [203.0.113.10]` | 이름을 IP 주소로 바꾼 결과(DNS, Part 5) |
| `with 32 bytes of data` | 각 Echo Request에 32바이트 데이터를 실음 |
| `time=35ms` | 왕복 시간. 작을수록 빠름 |
| `TTL=52` | **응답 패킷**이 내게 도착했을 때 남은 TTL |
| `Lost = 0 (0% loss)` | 잃어버린 패킷 수와 비율 |
| `Minimum / Maximum / Average` | 왕복 시간의 최소 · 최대 · 평균 |

한국어 Windows에서는 `203.0.113.10의 응답: 바이트=32 시간=35ms TTL=52`처럼 나옵니다.

**TTL로 거리 짐작하기:** 운영체제는 패킷을 보낼 때 TTL을 정해진 값으로 시작합니다. 흔히 Windows는 128, Linux · macOS는 64를 쓰는 것으로 알려져 있습니다. 응답의 TTL이 52라면 아마 64에서 시작해 **12개 라우터**를 지나온 것으로 짐작할 수 있습니다. 다만 시작값은 설정으로 바꿀 수 있으므로 어디까지나 짐작입니다.

### 자주 쓰는 ping 옵션

| 옵션 | 뜻 | 예 |
|---|---|---|
| `-n 횟수` | 보낼 횟수 | `ping -n 10 192.168.0.1` |
| `-t` | 멈출 때까지 계속 보냄(`Ctrl+C`로 멈춤) | `ping -t 192.168.0.1` |
| `-l 크기` | 데이터 크기(바이트) | `ping -l 1000 192.168.0.1` |
| `-f` | 조각내기 금지(Don't Fragment) 표시 | `ping -f -l 1472 192.168.0.1` |
| `-4` / `-6` | IPv4 / IPv6로 강제 | `ping -4 example.com` |
| `-w 밀리초` | 응답을 기다릴 시간 | `ping -w 2000 example.com` |

`ping -t`는 Wi-Fi가 자꾸 끊길 때 켜 두고 관찰하기 좋습니다. 공유기에 계속 ping을 보내면서 `Request timed out`이 언제 나오는지 보면, 끊김이 집 안 구간(Wi-Fi)에서 생기는지 알 수 있습니다.

### ping이 실패할 때

| 메시지 | 한국어 Windows | 뜻 |
|---|---|---|
| `Request timed out.` | `요청 시간이 만료되었습니다.` | 기다리는 시간 안에 응답이 없음. 상대가 없거나, 방화벽이 ICMP를 막았거나, 중간에서 사라짐 |
| `Reply from 192.168.0.10: Destination host unreachable.` | `대상 호스트에 연결할 수 없습니다.` | 응답한 주소가 **내 PC 자신**이면, 같은 네트워크의 대상에게 ARP 응답을 못 받은 것. 라우터 주소면 그 라우터가 경로를 모름 |
| `Ping request could not find host example.com.` | `호스트 example.com을(를) 찾을 수 없습니다.` | 이름을 IP로 바꾸지 못함(DNS 문제, Part 5) |
| `General failure.` | `일반 오류입니다.` | 내 PC에서 보낼 수조차 없음. 어댑터 꺼짐, 경로 없음 등 |

::: tip `Destination host unreachable`인데 손실 0%?
같은 네트워크의 없는 주소에 ping을 보내면 `Reply from 192.168.0.10: Destination host unreachable.`이 나오면서 통계에는 `Received = 4, Lost = 0`으로 찍히는 경우가 있습니다. 내 PC가 스스로 만든 "도달 불가" 응답도 "받은 것"으로 세기 때문입니다. 통계만 보지 말고 **누가 무엇을 응답했는지** 줄을 읽어야 합니다.
:::

::: warning ping이 안 된다고 상대가 꺼진 것은 아닙니다
많은 서버와 방화벽은 보안을 위해 ICMP Echo Request에 응답하지 않습니다. Windows 방화벽도 기본 설정에서 들어오는 ping을 막는 경우가 많습니다. 웹 사이트가 잘 열리는데 ping만 안 되는 일은 흔합니다. 반대로 ping이 된다고 웹 서비스가 정상이라는 보장도 없습니다.
:::

### ping으로 MTU 확인하기

이더넷의 MTU는 1500바이트입니다([이더넷과 MAC 주소](../part2-link/02-ethernet-mac)). ping 패킷의 크기는 **데이터 + ICMP 헤더 8바이트 + IP 헤더 20바이트**이므로, 데이터를 1472바이트로 하면 1472 + 8 + 20 = 정확히 1500바이트가 됩니다.

```powershell
PS> ping -f -l 1472 -n 1 192.168.0.1
PS> ping -f -l 1473 -n 1 192.168.0.1
```

```text
Pinging 192.168.0.1 with 1472 bytes of data:
Reply from 192.168.0.1: bytes=1472 time=2ms TTL=64
...
Pinging 192.168.0.1 with 1473 bytes of data:
Packet needs to be fragmented but DF set.
...
```

`-f`(조각내기 금지)를 붙였기 때문에 1501바이트가 되는 1473은 보낼 수 없다는 메시지가 나옵니다. 경로 중간에 MTU가 더 작은 구간(일부 VPN, PPPoE 회선 등)이 있으면 1472보다 작은 크기에서 이 메시지가 나옵니다. 출력은 일부 줄였습니다.

### tracert: TTL로 경로 알아내기

`tracert`(trace route)는 목적지까지 거치는 라우터를 차례로 보여 줍니다. 원리는 **TTL을 일부러 작게** 하는 것입니다.

```mermaid
sequenceDiagram
    participant P as 내 PC
    participant R1 as 라우터1 공유기
    participant R2 as 라우터2
    participant T as 목적지
    P->>R1: Echo Request TTL 1
    Note over R1: TTL 0 됨, 버림
    R1->>P: Time Exceeded (나는 라우터1)
    P->>R2: Echo Request TTL 2
    Note over R2: TTL 0 됨, 버림
    R2->>P: Time Exceeded (나는 라우터2)
    P->>T: Echo Request TTL 3
    T->>P: Echo Reply (도착)
```

1. TTL을 **1**로 해서 보냅니다. 첫 번째 라우터가 TTL을 0으로 만들고 패킷을 버리면서 **Time Exceeded**를 돌려줍니다. 그 응답의 출발지 주소가 첫 번째 홉입니다.
2. TTL을 **2**로 해서 보내면 두 번째 라우터가 Time Exceeded를 돌려줍니다.
3. 이렇게 TTL을 하나씩 늘리다가 목적지에서 **Echo Reply**가 돌아오면 끝납니다.

Windows의 `tracert`는 홉마다 3번씩 보내서 왕복 시간 세 개를 보여 줍니다.

### tracert 출력 읽기

```powershell
PS> tracert -d example.com
```

```text
Tracing route to example.com [203.0.113.10]
over a maximum of 30 hops:

  1     1 ms     1 ms     1 ms  192.168.0.1
  2     3 ms     2 ms     3 ms  100.64.0.1
  3     *        *        *     Request timed out.
  4     5 ms     4 ms     5 ms  198.51.100.1
  5    35 ms    34 ms    36 ms  198.51.100.65
  6    36 ms    35 ms    35 ms  203.0.113.10

Trace complete.
```

| 부분 | 뜻 |
|---|---|
| 맨 앞 숫자 | 홉 번호(TTL 값) |
| `1 ms 1 ms 1 ms` | 그 홉까지 세 번 잰 왕복 시간 |
| 마지막 열 | 응답한 라우터의 주소(`-d`를 빼면 이름도 조회해서 보여 줌) |
| `*` | 그 시도에 응답이 없음 |
| `Trace complete.` | 목적지에 도착 |

이 예를 해석해 봅니다.

- **1번 홉** `192.168.0.1`: 집 공유기. 1ms로 매우 빠릅니다.
- **2번 홉** `100.64.0.1`: 통신사 장비. `100.64.0.0/10` 주소이니 CGNAT 구간일 수 있습니다([사설 IP와 NAT](./03-private-nat)).
- **3번 홉** `* * *`: 이 라우터가 Time Exceeded를 보내지 않도록 설정되어 있습니다. 4번 홉부터 다시 응답이 오므로 **길이 끊긴 것은 아닙니다.**
- **4 → 5번 홉:** 5ms에서 35ms로 크게 늘었습니다. 이 구간이 멀리 떨어진 곳(다른 지역 · 해외)으로 넘어가는 구간일 가능성이 큽니다.
- **6번 홉:** 목적지 도착.

::: tip `*`가 끝까지 이어질 때
중간 한두 홉의 `*`는 대개 문제가 아닙니다. 하지만 어느 홉부터 **끝까지** `*`만 나오면, 그 근처에서 패킷이 막히거나(방화벽) 목적지가 ICMP에 응답하지 않는 것입니다. 이때는 최대 30홉까지 기다려야 하므로 `Ctrl+C`로 멈춰도 됩니다.
:::

| 옵션 | 뜻 |
|---|---|
| `-d` | 주소를 이름으로 바꾸지 않음. 훨씬 빨라짐 |
| `-h 최대홉` | 최대 홉 수(기본 30) |
| `-w 밀리초` | 각 응답을 기다릴 시간 |
| `-4` / `-6` | IPv4 / IPv6로 강제 |

::: info macOS · Linux에서는
macOS · Linux는 `traceroute`를 씁니다. 기본으로 ICMP 대신 **UDP** 패킷을 보낸다는 점이 Windows `tracert`와 다르며, `-I` 옵션으로 ICMP를 쓸 수 있습니다. ping은 이름이 같지만 Linux · macOS의 `ping`은 멈출 때까지 계속 보내므로 `-c 4`처럼 횟수를 줍니다.
:::

### PowerShell 방식과 pathping

**`Test-Connection`**: ping을 PowerShell 객체로 돌려줍니다. 스크립트에서 결과를 다루기 좋습니다.

```powershell
PS> Test-Connection -ComputerName 192.168.0.1 -Count 2
```

```text
Source        Destination     IPV4Address      IPV6Address     Bytes    Time(ms)
------        -----------     -----------      -----------     -----    --------
MY-PC         192.168.0.1     192.168.0.1                      32       2
MY-PC         192.168.0.1     192.168.0.1                      32       1
```

**`Test-NetConnection`**: 한 번에 요약을 보여 주고, `-TraceRoute`로 경로도 볼 수 있습니다.

```powershell
PS> Test-NetConnection -ComputerName example.com -TraceRoute
```

```text
ComputerName           : example.com
RemoteAddress          : 203.0.113.10
InterfaceAlias         : Wi-Fi
SourceAddress          : 192.168.0.10
PingSucceeded          : True
PingReplyDetails (RTT) : 35 ms
TraceRoute             : 192.168.0.1
                         100.64.0.1
                         0.0.0.0
                         198.51.100.1
                         198.51.100.65
                         203.0.113.10
```

`TraceRoute`에서 응답이 없던 홉은 `0.0.0.0`으로 표시됩니다. `Test-NetConnection -Port 443`처럼 쓰면 ping 대신 특정 포트로 접속되는지도 확인할 수 있는데, 이것은 Part 4에서 다룹니다.

**`pathping`**: `tracert`로 경로를 찾은 뒤, 각 홉에 여러 번 ping을 보내 **홉별 손실률**을 계산합니다. 수 분이 걸리지만, 어느 구간에서 패킷이 사라지는지 볼 때 유용합니다.

```powershell
PS> pathping -n example.com
```

출력이 길어 생략합니다. 실행하면 경로를 먼저 보여 주고, 약 수십 초 ~ 수 분 동안 통계를 모은 뒤 홉별 `Lost/Sent` 비율을 보여 줍니다.

::: danger 남의 장비에 ping을 쏟아붓지 않습니다
`ping -t`나 큰 크기(`-l`)의 ping을 남의 서버나 네트워크에 오랫동안 보내는 것은 서비스 방해로 받아들여질 수 있습니다. 실습은 내 공유기, 내 PC, 또는 짧은 횟수의 공개 사이트 확인 정도로 합니다.
:::

## 자주 하는 오해

- **많이 하는 생각:** "ping이 안 되면 서버가 꺼진 것이다."
  **실제로는:** 많은 서버와 방화벽이 ICMP를 막아 둡니다. 웹 사이트는 잘 열리는데 ping만 안 되는 경우가 흔합니다.
- **많이 하는 생각:** "tracert에 `*`가 보이면 그 구간에서 연결이 끊긴 것이다."
  **실제로는:** 그 라우터가 Time Exceeded를 보내지 않도록 설정되어 있을 뿐인 경우가 많습니다. 다음 홉부터 응답이 오면 길은 이어져 있습니다.
- **많이 하는 생각:** "tracert의 어느 홉에서 시간이 크게 튀면 그 라우터가 느린 것이다."
  **실제로는:** 라우터는 지나가는 패킷 전달을 우선하고, 자기에게 온 ICMP 응답은 나중에 처리하는 경우가 많습니다. 한 홉만 튀고 다음 홉이 다시 정상이라면 그 라우터의 응답이 늦을 뿐 경로는 정상입니다. **이후 홉들이 계속 느려질 때** 그 구간을 의심합니다.
- **많이 하는 생각:** "ping의 TTL은 상대까지의 홉 수다."
  **실제로는:** 표시되는 TTL은 응답이 도착했을 때 **남은 값**입니다. 시작값(흔히 64 · 128 · 255)에서 빼야 대략적인 홉 수를 짐작할 수 있습니다.

## 직접 해 보기

### 문제 1. 공유기와 인터넷에 ping ⭐

공유기(기본 게이트웨이)와 `example.com`에 각각 `ping -n 4`를 보내고, 평균 왕복 시간과 TTL을 비교합니다.

::: details 정답 보기
```powershell
PS> ping -n 4 192.168.0.1
PS> ping -n 4 example.com
```

공유기는 보통 1 ~ 5ms, 인터넷 사이트는 수십 ms 이상입니다. 공유기 응답의 TTL은 64나 255처럼 시작값 그대로(거친 라우터 없음)이고, 인터넷 사이트는 시작값에서 몇십 줄어든 값입니다. Wi-Fi라면 공유기까지의 시간도 들쭉날쭉할 수 있습니다. `example.com`이 응답하지 않으면 다른 사이트로 해 봐도 됩니다.
:::

### 문제 2. 실패 메시지 구분하기 ⭐⭐

다음 세 가지를 실행해 각각 어떤 메시지가 나오는지 비교합니다.

1. 같은 네트워크에 없는 주소: `ping -n 2 192.168.0.250`(내 네트워크에 맞게 바꿈, 쓰지 않는 주소)
2. 존재하지 않는 이름: `ping -n 2 no-such-host.invalid`
3. 루프백: `ping -n 2 127.0.0.1`

::: details 정답 보기
1. `Reply from 192.168.0.10: Destination host unreachable.`(내 PC가 ARP 응답을 못 받음) 또는 `Request timed out.`이 나옵니다. 응답한 주소가 내 PC 자신이라는 점에 주목합니다.
2. `Ping request could not find host no-such-host.invalid. Please check the name and try again.` — `.invalid`는 실제로 존재하지 않도록 예약된 이름이라 DNS 단계에서 실패합니다.
3. `Reply from 127.0.0.1: bytes=32 time<1ms TTL=128` — 항상 성공합니다.

세 경우는 각각 2계층(ARP), 이름 조회(DNS), 내 PC 내부에서 결과가 갈린 것입니다.
:::

### 문제 3. MTU 경계 찾기 ⭐⭐

공유기에 `-f -l 1472`와 `-f -l 1473`으로 ping을 보내 결과를 비교하고, 왜 1472가 경계인지 계산으로 설명합니다.

::: details 정답 보기
```powershell
PS> ping -f -l 1472 -n 1 192.168.0.1
PS> ping -f -l 1473 -n 1 192.168.0.1
```

1472는 응답이 오고, 1473은 `Packet needs to be fragmented but DF set.`이 나옵니다. 데이터 1472 + ICMP 헤더 8 + IP 헤더 20 = 1500바이트(이더넷 MTU)이므로, 1바이트만 늘어도 MTU를 넘고 `-f` 때문에 조각낼 수 없습니다. VPN에 연결된 상태라면 경계가 더 작게 나올 수 있습니다.
:::

### 문제 4. 내 경로 따라가기 ⭐⭐

`tracert -d example.com`을 실행해 몇 번째 홉이 공유기인지, 몇 홉 만에 도착하는지, `*`가 있는지, 왕복 시간이 크게 늘어나는 구간이 어디인지 적어 봅니다.

::: details 정답 보기
```powershell
PS> tracert -d example.com
```

1번 홉은 거의 항상 공유기(기본 게이트웨이)입니다. 2 ~ 3번 홉은 통신사 장비이며, CGNAT 환경이면 `100.64.x.x` ~ `100.127.x.x`나 `10.x.x.x` 주소가 보일 수 있습니다. 해외 서버라면 어느 구간에서 왕복 시간이 수십 ~ 백여 ms 이상 크게 늘어나는데, 그곳이 해저 케이블 등 먼 거리를 건너는 구간일 가능성이 큽니다. 목적지가 ICMP에 응답하지 않으면 마지막까지 `*`가 이어질 수 있습니다.
:::

### 문제 5. TTL로 홉 수 짐작하기 ⭐⭐⭐

문제 4의 `tracert`에서 목적지까지의 홉 수를 세고, 같은 목적지에 `ping`을 보내 받은 TTL로 짐작한 홉 수와 비교합니다. 차이가 있다면 그 이유를 생각해 봅니다.

::: details 정답 보기
예를 들어 `tracert`에서 6번째 홉이 목적지였고, `ping`의 TTL이 59였다면 시작값 64에서 5를 뺀 것이니 5개 라우터를 거쳐 왔다고 짐작할 수 있습니다. tracert의 홉 수(목적지 포함 6)에서 목적지 자신을 빼면 라우터 5개로 일치합니다.

차이가 날 수 있는 이유:
- 응답이 돌아오는 길이 가는 길과 다를 수 있습니다(라우팅은 방향마다 따로 정해짐).
- 상대의 TTL 시작값이 64 · 128 · 255 중 무엇인지 확실하지 않습니다.
- 응답하지 않는 홉이나, TTL을 줄이지 않는 장비가 있을 수 있습니다.
:::

### 문제 6. 끊김 관찰하기 ⭐⭐⭐

Wi-Fi가 가끔 끊기는 것 같다면, 창 두 개를 열고 하나는 공유기로, 하나는 인터넷 사이트로 `ping -t`를 실행해 1 ~ 2분 관찰한 뒤 `Ctrl+C`로 멈춥니다. 결과로 무엇을 판단할 수 있을까요?

::: details 정답 보기
```powershell
PS> ping -t 192.168.0.1
PS> ping -t example.com
```

- **둘 다 같은 시각에 `Request timed out`:** 집 안 구간(Wi-Fi 신호, 공유기)의 문제일 가능성이 큽니다.
- **공유기는 정상, 인터넷만 실패:** 공유기 바깥(인터넷 회선, 통신사) 쪽 문제일 가능성이 큽니다.
- **둘 다 정상인데 체감상 끊김:** 3계층 아래는 정상이므로 DNS나 특정 서비스 쪽을 의심합니다.

`Ctrl+C`로 멈추면 그동안의 통계(손실률)가 나옵니다. 남의 서버에 너무 오래 보내지 않도록 짧게 관찰합니다.
:::

## 확인 퀴즈

1. `ping`이 보내는 ICMP 메시지와 돌아오는 메시지의 이름은 무엇인가요?
2. `tracert`는 어떤 ICMP 메시지를 이용해 중간 라우터의 주소를 알아내나요?
3. `ping` 데이터 크기를 1472로 했을 때 IP 패킷 전체 크기는 몇 바이트인가요?
4. `tracert`의 중간 홉에 `* * *`가 보이고 다음 홉부터 정상이라면 어떻게 해석해야 하나요?
5. ping이 성공하면 웹 서비스도 정상이라고 할 수 있나요? 그 이유는요?

::: details 정답 보기
1. 보내는 것은 Echo Request(타입 8), 돌아오는 것은 Echo Reply(타입 0)입니다.
2. Time Exceeded(타입 11)입니다. TTL이 0이 된 라우터가 보내 줍니다.
3. 1472 + 8(ICMP 헤더) + 20(IP 헤더) = 1500바이트입니다.
4. 그 라우터가 Time Exceeded를 보내지 않도록 설정되어 있을 뿐, 길은 이어져 있다고 봅니다.
5. 아닙니다. ping은 ICMP로 3계층까지만 확인합니다. 웹 서비스는 TCP 포트(80 · 443)에서 동작하므로 따로 확인해야 합니다.
:::

## 정리

- ICMP는 IP의 오류 · 상태 알림 메시지로, Echo Request · Reply, Destination Unreachable, Time Exceeded를 자주 봅니다.
- `ping`은 왕복 시간 · 남은 TTL · 손실률을 보여 주며, 실패 메시지(시간 초과, 도달 불가, 이름 못 찾음)로 문제 위치를 좁힐 수 있습니다.
- ping이 안 된다고 상대가 꺼진 것은 아닙니다. ICMP를 막는 곳이 많습니다.
- `ping -f -l 1472`로 이더넷 MTU 1500을 확인할 수 있습니다(1472 + 8 + 20).
- `tracert`는 TTL을 1부터 늘리며 Time Exceeded를 받아 경로를 알아냅니다. 중간의 `*`는 대개 응답 거부일 뿐입니다.
- `Test-Connection`, `Test-NetConnection -TraceRoute`, `pathping`으로 같은 확인을 PowerShell 방식이나 홉별 손실률로 할 수 있습니다.

## 다음 단계

지금까지 본 주소는 모두 IPv4였습니다. 주소가 모자라 사설 IP와 NAT로 버텨 왔다면, 근본적인 해결책은 무엇일까요? [IPv6 기초: 주소가 모자라서 생긴 새 주소](./07-ipv6)로 넘어갑니다.
