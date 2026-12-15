---
title: TCP 핸드셰이크와 재전송 캡처 읽기
---

# TCP 핸드셰이크와 재전송 캡처 읽기

<LessonMeta level="고급" :minutes="45" prev="DNS 질문 · 응답과 평문 HTTP를 캡처하고 TCP 스트림 따라가기로 대화를 읽어 봤습니다." />

## 이번에 배울 것

- TCP 헤더를 Wireshark 상세 창에서 펼쳐 읽기: 포트 · 순서 번호 · ACK 번호 · 플래그 · 윈도우 · 옵션
- 상대 순서 번호(relative sequence number)와 실제 값의 차이
- 3-way handshake 세 패킷을 하나씩 확인하기
- 데이터 전송 중 Seq · Ack 번호가 늘어나는 규칙
- 연결 종료(FIN)와 강제 종료(RST)
- Wireshark의 TCP 분석 표시: 재전송 · 중복 ACK · 순서 뒤바뀜 · Zero Window
- Flow Graph로 흐름을 그림으로 보기, 재전송을 안전하게 만들어 관찰하기

## 먼저 알아 둘 것

- [Part 4 TCP 연결 맺기와 끊기](../part4-transport/02-tcp-handshake)와 [TCP의 신뢰성](../part4-transport/03-tcp-reliability)에서 배운 SYN · ACK · FIN, 순서 번호, 재전송, 흐름 제어를 떠올려 둡니다.
- 앞 레슨의 캡처 파일을 그대로 써도 되고, 새로 캡처해도 됩니다. 실습은 **내 PC**에서만 합니다.

## 비유로 이해하기

TCP는 **번호를 매긴 소포를 보내고, 받는 쪽이 "몇 번까지 받았어요"라고 영수증을 보내는 택배**입니다.

| 택배 | TCP |
|---|---|
| 첫 거래 전에 "거래 시작할게요, 제 번호는 1000부터입니다" | SYN, 초기 순서 번호(ISN) |
| "좋아요, 제 번호는 5000부터, 1000번 확인했어요" | SYN-ACK |
| "확인했어요" | ACK |
| 상자마다 "몇 번째 바이트부터 몇 바이트" 표시 | Seq 번호와 데이터 길이 |
| 영수증 "다음엔 1501번을 주세요" | Ack 번호 = 다음에 받을 바이트 번호 |
| 영수증이 안 오면 같은 상자를 다시 보냄 | 재전송 |
| "창고가 꽉 찼어요, 잠깐 멈춰요" | 윈도우 크기 0(Zero Window) |
| "거래 끝" 인사를 서로 주고받음 | FIN과 ACK |

Wireshark는 이 영수증 번호들을 계속 지켜보다가, 번호가 어긋나면 "재전송", "중복 영수증" 같은 꼬리표를 붙여 줍니다.

## 개념 설명

### TCP 헤더 펼쳐 보기

캡처에서 `tcp.flags.syn == 1 and tcp.flags.ack == 0`으로 SYN 패킷 하나를 고르고, 상세 창의 `Transmission Control Protocol`을 펼칩니다.

```text
v Transmission Control Protocol, Src Port: 50000, Dst Port: 443, Seq: 0, Len: 0
    Source Port: 50000
    Destination Port: 443
    [Stream index: 5]
    [TCP Segment Len: 0]
    Sequence Number: 0    (relative sequence number)
    Sequence Number (raw): 2846619301
    [Next Sequence Number: 1    (relative sequence number)]
    Acknowledgment Number: 0
    1000 .... = Header Length: 32 bytes (8)
  > Flags: 0x002 (SYN)
    Window: 64240
    [Calculated window size: 64240]
    Checksum: 0x1a2b [unverified]
    Urgent Pointer: 0
  > Options: (12 bytes), Maximum segment size, No-Operation (NOP), Window scale, No-Operation (NOP), No-Operation (NOP), SACK permitted
```

| 항목 | 뜻 |
|---|---|
| Source · Destination Port | 출발지 · 목적지 포트. 내 쪽은 임시 포트(예: 50000), 서버는 443 |
| `[Stream index]` | Wireshark가 매긴 연결 번호. `tcp.stream eq 5`로 이 연결만 볼 수 있음 |
| Sequence Number (relative) | 이 연결의 첫 번호를 0으로 놓고 다시 센 **상대 번호** |
| Sequence Number (raw) | 패킷에 실제로 들어 있는 32비트 값(무작위로 시작) |
| Acknowledgment Number | 다음에 받기를 기대하는 상대방 바이트 번호(ACK 플래그가 있을 때만 의미) |
| Header Length | TCP 헤더 길이. 옵션이 있으면 20바이트보다 큼 |
| Flags | SYN · ACK · FIN · RST · PSH 등 |
| Window | 받는 쪽이 지금 더 받을 수 있는 양(흐름 제어) |
| Checksum `[unverified]` | 체크섬. 내 PC가 보낸 패킷은 네트워크 카드가 나중에 계산하므로(오프로딩) 확인하지 않는 것이 기본 |
| Options | MSS(한 세그먼트 최대 데이터 크기), Window scale(윈도우 배율), SACK permitted(선택적 확인 허용) |

실제 순서 번호는 보안을 위해 **무작위 값**에서 시작합니다. 그대로 보면 `2846619301` 같은 큰 수라서 읽기 어려우므로, Wireshark는 기본으로 첫 번호를 0으로 바꾼 **상대 번호**를 보여 줍니다. 이 위키의 설명도 상대 번호 기준입니다.

`Flags`를 펼치면 비트 하나하나가 켜졌는지(Set) 보입니다.

```text
v Flags: 0x002 (SYN)
    000. .... .... = Reserved: Not set
    ...0 .... .... = Accurate ECN: Not set
    .... 0... .... = Congestion Window Reduced: Not set
    .... .0.. .... = ECN-Echo: Not set
    .... ..0. .... = Urgent: Not set
    .... ...0 .... = Acknowledgment: Not set
    .... .... 0... = Push: Not set
    .... .... .0.. = Reset: Not set
    .... .... ..1. = Syn: Set
    .... .... ...0 = Fin: Not set
```

`Syn: Set`만 1이고 나머지는 0입니다. 표시 필터 `tcp.flags.syn == 1`이 바로 이 비트를 보는 것입니다. 항목 이름은 Wireshark 버전에 따라 조금 다를 수 있습니다.

### 3-way handshake 세 패킷

```mermaid
sequenceDiagram
  participant C as 내 PC 50000
  participant S as 서버 443
  C->>S: SYN Seq=0
  S->>C: SYN-ACK Seq=0 Ack=1
  C->>S: ACK Seq=1 Ack=1
  Note over C,S: 연결 수립, 이후 데이터 전송
  C->>S: PSH-ACK Seq=1 Ack=1 Len=517
  S->>C: ACK Seq=1 Ack=518
```

`tcp.stream eq 5`처럼 연결 하나만 걸러 보면 맨 앞에 그림의 세 패킷이 나옵니다. 목록의 Info 열에는 이렇게 보입니다(예시 값).

```text
50000 → 443 [SYN] Seq=0 Win=64240 Len=0 MSS=1460 WS=256 SACK_PERM
443 → 50000 [SYN, ACK] Seq=0 Ack=1 Win=65535 Len=0 MSS=1400 SACK_PERM WS=1024
50000 → 443 [ACK] Seq=1 Ack=1 Win=262144 Len=0
```

| 패킷 | 읽는 법 |
|---|---|
| 1 SYN | 내 PC가 "내 번호는 0부터"라고 알림. MSS 1460, 윈도우 배율 256, SACK 지원 |
| 2 SYN-ACK | 서버가 "내 번호도 0부터, 네 0번(SYN) 받았으니 다음은 1"(Ack=1) |
| 3 ACK | 내 PC가 "네 SYN 받았으니 다음은 1"(Ack=1). 이제 연결 완료 |

SYN과 FIN은 데이터가 없어도 **순서 번호를 1 소비**합니다. 그래서 SYN의 Seq가 0이면 그다음 Seq는 1이 됩니다. 세 번째 ACK의 `Win=262144`가 첫 SYN의 `Win=64240`보다 큰 것은 Window scale 옵션 때문입니다. 핸드셰이크 뒤부터는 헤더의 Window 값에 협상한 배율을 곱해서 실제 크기를 계산하고, Wireshark가 그 결과를 `[Calculated window size]`로 보여 줍니다.

핸드셰이크에 걸린 시간도 알 수 있습니다. SYN-ACK 패킷의 TCP 항목 아래 `[SEQ/ACK analysis]` → `[The RTT to ACK the segment was: ...]`나, 시간 열의 차이(SYN과 SYN-ACK 사이)가 대략 **서버까지의 왕복 시간(RTT)** 입니다.

### 데이터가 오갈 때 Seq와 Ack

핸드셰이크 뒤의 규칙은 하나입니다.

```text
다음 Seq  = 이번 Seq + 이번 데이터 길이(Len)
상대의 Ack = 내가 보낸 Seq + Len   (= 다음에 받고 싶은 번호)
```

그림의 마지막 두 줄에서 내 PC가 `Seq=1, Len=517`(TLS ClientHello 등)을 보내면, 서버는 1번부터 517바이트, 즉 517번까지 받았으므로 `Ack=518`로 답합니다. 상세 창의 `[Next Sequence Number: 518]`과 서버 ACK의 `[This is an ACK to the segment in frame: N]`을 클릭해 서로 짝을 확인할 수 있습니다.

PSH 플래그는 "모아 두지 말고 바로 응용 프로그램에 넘겨 달라"는 표시로, 데이터가 실린 패킷에 흔히 붙어 있습니다. 데이터 없는 ACK 패킷(`Len=0`)은 영수증 역할만 합니다. 받는 쪽은 패킷마다 ACK를 보내지 않고 두 개에 하나씩 묶어 보내는 경우가 많습니다(지연 ACK).

### 연결 종료: FIN과 RST

```mermaid
sequenceDiagram
  participant C as 내 PC
  participant S as 서버
  C->>S: FIN-ACK
  S->>C: ACK
  S->>C: FIN-ACK
  C->>S: ACK
  Note over C,S: 정상 종료 4-way, 3개로 합쳐 보이기도 함
```

정상 종료는 그림처럼 양쪽이 각자 FIN을 보내고 상대가 ACK하는 4-way handshake입니다. 실제 캡처에서는 서버가 ACK와 FIN을 한 패킷에 합쳐 `[FIN, ACK]` 세 개만 보이는 경우도 흔합니다.

**RST**(Reset)는 "이 연결을 즉시 끊는다" 또는 "그런 연결은 없다"는 강제 종료 신호입니다. 다음 상황에서 보입니다.

| 상황 | 캡처에서 보이는 모습 |
|---|---|
| 닫힌 포트에 연결 시도 | `[SYN]` 다음에 상대가 `[RST, ACK]` |
| 프로그램이 연결을 갑자기 닫음 | 데이터 도중 `[RST]` 또는 `[RST, ACK]` |
| 방화벽 · 중간 장비가 연결을 끊음 | 예상하지 못한 시점의 `[RST]` |

반대로 방화벽이 패킷을 조용히 버리면(drop) RST조차 오지 않아 SYN만 몇 번 반복되다 끝납니다. Part 6 06 레슨에서 본 "바로 거부"와 "한참 기다리다 실패"의 차이가 패킷으로는 이렇게 보입니다.

### Wireshark의 TCP 분석 표시

Wireshark는 Seq · Ack 번호를 추적하다가 이상한 점을 발견하면 Info 열 앞에 대괄호 꼬리표를 붙이고, 기본 색 규칙에서 **검은 바탕에 빨간 글자**로 표시합니다. 상세 창의 `[SEQ/ACK analysis]`를 펼치면 이유가 나옵니다.

| 꼬리표 | 뜻 | 흔한 원인 |
|---|---|---|
| `[TCP Retransmission]` | 이미 보낸 데이터를 다시 보냄 | 패킷 손실, ACK 손실, 응답 지연 |
| `[TCP Fast Retransmission]` | 중복 ACK 3개를 받고 타이머를 기다리지 않고 바로 재전송 | 중간 패킷 하나 손실 |
| `[TCP Dup ACK 12#1]` | 같은 Ack 번호를 반복 전송(12번 패킷의 1번째 중복) | 받는 쪽이 중간 패킷을 못 받음 |
| `[TCP Out-Of-Order]` | 순서 번호가 앞선 패킷이 늦게 도착 | 경로 차이, 재전송과 겹침 |
| `[TCP Previous segment not captured]` | 앞 구간이 캡처에 없음 | 실제 손실 또는 **캡처 시작 시점 · 캡처 누락** |
| `[TCP ZeroWindow]` | 받는 쪽 윈도우가 0, "더 못 받음" | 받는 프로그램이 처리를 못 따라감 |
| `[TCP Window Full]` | 보내는 쪽이 상대 윈도우를 꽉 채움 | 흐름 제어로 전송이 멈춤 |
| `[TCP Keep-Alive]` | 연결이 살아 있는지 확인하는 작은 패킷 | 오래 조용한 연결 |

문제 있는 패킷만 모아 보는 필터는 다음과 같습니다.

```text
tcp.analysis.flags
tcp.analysis.retransmission or tcp.analysis.fast_retransmission
tcp.analysis.duplicate_ack
tcp.analysis.zero_window
```

`tcp.analysis.flags`는 위 꼬리표 중 하나라도 붙은 패킷 전체입니다(Keep-Alive 등 문제가 아닌 것도 포함). **Analyze → Expert Information** 메뉴를 열면 이런 분석 결과를 경고 · 주의 · 정보 수준별로 묶어 개수와 함께 보여 줍니다.

::: tip 꼬리표를 보고 바로 "네트워크 장애"라고 단정하지 않습니다
가정용 Wi-Fi에서도 재전송 몇 개는 흔히 보입니다. 비율이 높거나 특정 연결에 몰려 있을 때 의미가 있습니다. 또 `Previous segment not captured`는 캡처를 연결 도중에 시작했거나 PC가 캡처를 놓친 경우에도 나오므로, 실제 손실인지 함께 따져 봅니다.
:::

### 재전송을 안전하게 만들어 보기

일부러 네트워크를 망가뜨리지 않고 재전송을 관찰하는 방법이 있습니다. **문서용으로 예약된 주소**(`203.0.113.1`, 실제로 응답하는 기기가 없음)에 TCP 연결을 시도하면, SYN에 대한 응답이 오지 않아 내 PC가 SYN을 재전송합니다.

1. Wireshark 캡처를 시작합니다.
2. PowerShell에서 다음을 실행합니다. 약 20초 정도 기다리면 실패로 끝납니다.

```powershell
PS> Test-NetConnection 203.0.113.1 -Port 80
```

```text
WARNING: TCP connect to (203.0.113.1 : 80) failed
WARNING: Ping to 203.0.113.1 failed with status: TimedOut

ComputerName           : 203.0.113.1
RemoteAddress          : 203.0.113.1
RemotePort             : 80
InterfaceAlias         : Wi-Fi
SourceAddress          : 192.168.0.10
PingSucceeded          : False
PingReplyDetails (RTT) : 0 ms
TcpTestSucceeded       : False
```

3. 캡처를 멈추고 표시 필터에 `ip.addr == 203.0.113.1`을 넣습니다.

```text
Time       Source         Destination   Protocol  Info
3.002148   192.168.0.10   203.0.113.1   TCP       50123 → 80 [SYN] Seq=0 Win=64240 Len=0 MSS=1460 ...
4.010551   192.168.0.10   203.0.113.1   TCP       [TCP Retransmission] 50123 → 80 [SYN] Seq=0 ...
6.025871   192.168.0.10   203.0.113.1   TCP       [TCP Retransmission] 50123 → 80 [SYN] Seq=0 ...
```

같은 포트 · 같은 Seq=0의 SYN이 **간격을 점점 늘려 가며** 다시 나가는 것이 보입니다(위 시간 값은 예시이며, 재전송 횟수와 간격은 Windows 버전과 설정에 따라 다릅니다). 응답이 없으면 기다리는 시간을 두 배씩 늘리는 **지수 백오프**(exponential backoff)입니다. `Test-NetConnection`은 TCP 시도 전에 ping(ICMP)도 보내므로 ICMP 패킷도 함께 보입니다.

### Flow Graph로 흐름 보기

**Statistics → Flow Graph**를 열고 아래쪽 옵션에서 "Limit to display filter"에 체크한 뒤 Flow type을 TCP Flows로 고르면, 지금 필터로 걸러진 패킷을 **시간 순서의 화살표 그림**으로 보여 줍니다. 이 위키의 sequenceDiagram과 거의 같은 모양으로 SYN · SYN-ACK · ACK · 데이터 · FIN이 그려지므로, 핸드셰이크와 재전송 흐름을 한눈에 확인하기 좋습니다.

## 자주 하는 오해

- **많이 하는 생각**: Wireshark에 보이는 Seq=0이 실제 패킷의 값이다.
  **실제로는**: 상대 번호입니다. 실제 값은 무작위로 시작하며 `Sequence Number (raw)`에 따로 보입니다.
- **많이 하는 생각**: Ack 번호는 "마지막으로 받은 바이트 번호"다.
  **실제로는**: "다음에 받기를 기대하는 바이트 번호"입니다. 517번까지 받았으면 Ack=518입니다.
- **많이 하는 생각**: 재전송 꼬리표가 하나라도 있으면 네트워크가 고장 난 것이다.
  **실제로는**: 무선 환경에서는 가끔 생기는 정상적인 현상이며, TCP가 바로 그 문제를 해결하려고 재전송하는 것입니다. 비율과 패턴을 봐야 합니다.
- **많이 하는 생각**: 내 PC가 보낸 패킷의 Checksum이 틀려 보이면 문제가 있는 것이다.
  **실제로는**: 체크섬 계산을 네트워크 카드에 맡기는 오프로딩 때문에, 캡처 시점에는 아직 계산되지 않은 값이 보일 수 있습니다. Wireshark는 기본으로 체크섬을 검증하지 않습니다.

## 직접 해 보기

**1. ⭐ 핸드셰이크 세 패킷 찾기**
HTTPS 사이트 하나를 열며 캡처하고, `tcp.flags.syn == 1`로 SYN · SYN-ACK를 찾은 뒤, 그 연결의 세 번째 ACK까지 확인합니다.

::: details 정답 보기
SYN 패킷을 오른쪽 클릭 → Conversation Filter → TCP를 고르거나, 상세 창의 `[Stream index]`를 오른쪽 클릭 → Apply as Filter → Selected로 `tcp.stream eq N` 필터를 만듭니다. 맨 앞 세 줄이 `[SYN]`, `[SYN, ACK]`, `[ACK]`입니다.
:::

**2. ⭐ 상대 번호와 실제 번호 비교하기**
SYN 패킷의 `Sequence Number`와 `Sequence Number (raw)`를 비교하고, 같은 사이트에 다시 접속한 새 연결의 raw 값과도 비교합니다.

::: details 정답 보기
상대 번호는 둘 다 0이지만 raw 값은 연결마다 완전히 다른 큰 수입니다. 초기 순서 번호를 예측할 수 없게 해서 연결 가로채기 공격을 어렵게 하려는 것입니다.
:::

**3. ⭐⭐ Ack 번호 계산하기**
내 PC가 `Seq=1, Len=517`인 패킷을 보낸 뒤 서버가 `Seq=1, Len=1400`인 패킷 두 개를 보냈습니다. 내 PC가 두 번째 서버 패킷까지 받고 보내는 ACK의 Seq와 Ack 값은 얼마입니까?

::: details 정답 보기
내 PC의 다음 Seq = 1 + 517 = **518**. 서버 데이터는 1~1400, 1401~2800번이므로 다음에 받을 번호는 **2801**, 즉 `Seq=518 Ack=2801`입니다.
:::

**4. ⭐⭐ SYN 재전송 관찰하기**
위의 `Test-NetConnection 203.0.113.1 -Port 80` 실습을 하고, SYN 재전송이 몇 번, 몇 초 간격으로 일어났는지 기록합니다.

::: details 정답 보기
시간 열을 **View → Time Display Format → Seconds Since Previous Displayed Packet**으로 바꾸면 간격을 바로 읽을 수 있습니다. 간격이 대략 두 배씩 늘어나는 것을 확인합니다. 정확한 횟수 · 간격은 PC마다 다를 수 있습니다.
:::

**5. ⭐⭐⭐ Expert Information 읽기**
몇 분 동안 동영상을 보며 캡처한 파일에서 **Analyze → Expert Information**을 열고, 재전송 · 중복 ACK 개수를 확인한 뒤, 전체 TCP 패킷 수 대비 비율을 어림합니다.

::: details 정답 보기
Expert Information 창의 Warning · Note 항목에서 `Retransmission`, `Duplicate ACK` 등의 개수를 봅니다. 전체 TCP 패킷 수는 표시 필터 `tcp`를 걸었을 때 상태 표시줄의 Displayed 값입니다. 비율이 아주 낮다면(일반적으로 1% 미만으로 알려져 있음) 정상 범위로 볼 수 있지만, 기준은 환경마다 다르므로 같은 네트워크에서 평소 값과 비교하는 것이 좋습니다. 동영상 서비스가 HTTP/3(QUIC, UDP)를 쓰면 TCP 패킷이 거의 없을 수도 있습니다.
:::

## 확인 퀴즈

**1.** SYN 패킷의 Seq가 0일 때, 같은 쪽이 보내는 다음 패킷의 Seq는 얼마입니까? 그 이유는 무엇입니까?

::: details 정답 보기
1입니다. SYN은 데이터가 없어도 순서 번호를 1 소비하기 때문입니다.
:::

**2.** 연결 요청 SYN만 고르는 표시 필터를 쓰십시오.

::: details 정답 보기
`tcp.flags.syn == 1 and tcp.flags.ack == 0`입니다.
:::

**3.** 닫힌 포트에 연결을 시도하면 캡처에서 어떤 응답이 보입니까? 방화벽이 조용히 버리면 어떻게 다릅니까?

::: details 정답 보기
닫힌 포트면 SYN 뒤에 `[RST, ACK]`가 옵니다. 방화벽이 버리면 응답 없이 SYN 재전송만 반복됩니다.
:::

**4.** `[TCP Previous segment not captured]`가 반드시 패킷 손실을 뜻하지 않는 이유는 무엇입니까?

::: details 정답 보기
캡처를 연결 도중에 시작했거나 PC가 캡처를 놓친 경우에도 앞 구간이 없어 같은 표시가 나오기 때문입니다.
:::

## 정리

- TCP 헤더에서 포트 · Seq · Ack · 플래그 · 윈도우 · 옵션을 펼쳐 읽을 수 있고, Wireshark는 기본으로 상대 순서 번호를 보여 줍니다.
- 3-way handshake는 `[SYN]` → `[SYN, ACK]` → `[ACK]`이며, SYN과 FIN은 순서 번호를 1 소비합니다.
- 다음 Seq = 이번 Seq + Len, Ack = 다음에 받을 바이트 번호입니다.
- FIN은 정상 종료, RST는 강제 종료이며, 응답 없는 SYN은 지수 백오프로 재전송됩니다.
- `tcp.analysis.flags`와 Expert Information으로 재전송 · 중복 ACK 등을 모아 보고, 비율과 패턴으로 판단합니다.

## 다음 단계

TCP 연결 위에서 TLS가 어떻게 시작되는지 볼 차례입니다. [TLS 캡처 읽기: Client Hello와 SNI](./05-tls-capture)로 이어집니다.
