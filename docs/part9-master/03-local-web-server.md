---
title: 내 PC에 웹 서버 띄워 통신 관찰하기
---

# 내 PC에 웹 서버 띄워 통신 관찰하기

<LessonMeta level="마스터" :minutes="45" prev="'인터넷이 안 돼요'를 링크 → IP → 게이트웨이 → 인터넷 → DNS → 서비스 순서로 진단하는 법을 익혔습니다." />

## 이번에 배울 것

- Python의 `http.server`로 내 PC에 작은 웹 서버를 띄우기(`127.0.0.1`에만 묶어 안전하게)
- 루프백(loopback) 주소 `127.0.0.1`이 무엇이고 왜 실습에 좋은지
- 서버와 클라이언트를 동시에 관찰하기: 서버 로그, `curl.exe -v`, `netstat` · `Get-NetTCPConnection`
- Wireshark로 루프백 통신 캡처하기(Npcap 루프백 어댑터)
- 서버를 끈 상태 · 없는 파일 요청 같은 실패 상황을 일부러 만들어 관찰하기

## 먼저 알아 둘 것

- [포트 번호](../part4-transport/01-ports)와 [내 PC의 연결 보기: netstat](../part4-transport/05-netstat)의 `LISTENING` · `ESTABLISHED` · `TIME_WAIT` 상태를 알아야 합니다.
- [HTTP 요청과 응답 읽기](../part5-application/03-http-basics)의 요청 줄 · 상태 줄 · 헤더를 읽을 수 있어야 합니다.
- [TCP 핸드셰이크와 재전송 캡처 읽기](../part7-wireshark/04-tcp-capture)에서 SYN · FIN 패킷을 찾는 법을 배웠습니다.

## 비유로 이해하기

지금까지는 손님(클라이언트) 자리에 앉아 식당(서버)을 관찰했습니다. 주문이 어떻게 들어가는지는 봤지만 주방 안은 볼 수 없었습니다.

이번에는 **내 집 부엌에 작은 식당을 차리고**, 손님 역할도 내가 합니다. 주문서(요청)가 들어오는 순간, 주방(서버)이 기록하는 주문 장부(로그), 손님이 받는 음식(응답)을 모두 한자리에서 볼 수 있습니다. 문은 **집 안쪽으로만** 열어 두어(127.0.0.1), 바깥 사람은 들어올 수 없게 합니다.

## 개념 설명

### 전체 실험 구성

```mermaid
flowchart LR
  subgraph pc["내 PC 한 대"]
    cli["클라이언트<br/>curl.exe · 브라우저"] -->|"127.0.0.1 임시 포트 → 8000"| lo["루프백 인터페이스"]
    lo --> srv["서버<br/>python -m http.server"]
    ws["Wireshark<br/>Npcap 루프백 캡처"] -.->|"관찰"| lo
    ns["netstat<br/>Get-NetTCPConnection"] -.->|"관찰"| srv
  end
```

클라이언트와 서버가 모두 내 PC 안에 있고, 둘 사이의 통신은 **루프백 인터페이스**를 지납니다. 랜선이나 Wi-Fi로 나가지 않으므로 인터넷 연결이 없어도 실습할 수 있고, 다른 사람의 통신이 섞이지 않습니다. 우리는 세 군데(서버 로그, 클라이언트 출력, 연결 상태 · 패킷)에서 같은 통신을 동시에 봅니다.

### 루프백 주소 127.0.0.1

`127.0.0.0/8` 범위는 **자기 자신**을 가리키는 루프백 주소로 예약되어 있습니다. 보통 `127.0.0.1`을 쓰고, 이름으로는 `localhost`입니다. IPv6에서는 `::1`입니다.

| 묶는 주소(bind) | 누가 접속할 수 있나 |
|---|---|
| `127.0.0.1` | 내 PC 안의 프로그램만 |
| `192.168.0.10` (내 PC의 사설 IP) | 같은 집 네트워크의 다른 기기도 |
| `0.0.0.0` (모든 주소) | 내 PC의 모든 인터페이스로 들어오는 접속 |

서버를 띄울 때 어떤 주소에 **묶느냐(bind)** 에 따라 바깥에서 접속할 수 있는지가 정해집니다. 이 레슨은 안전을 위해 항상 `127.0.0.1`에만 묶습니다.

::: warning 바깥에 열지 마세요
`--bind 0.0.0.0`이나 옵션 없이 실행하면 같은 네트워크의 다른 기기가 내 폴더의 파일을 볼 수 있습니다. 이때 Windows 방화벽이 "액세스를 허용하시겠습니까?" 창을 띄우면 **허용하지 말고 취소**합니다. 이미 허용했다면 "Windows Defender 방화벽 → 앱 허용"에서 해당 Python 항목을 해제해 되돌립니다.
:::

### 준비 1: Python 확인 · 설치

`http.server`는 Python에 들어 있는 모듈입니다. 먼저 Python이 있는지 확인합니다.

```powershell
PS> python --version
```

```text
Python 3.12.7
```

버전이 나오면 준비된 것입니다. 아무 출력 없이 Microsoft Store가 열리거나 `python`을 찾을 수 없다고 나오면, Windows의 "앱 실행 별칭"만 있고 Python은 설치되지 않은 상태입니다. 다음 중 한 방법으로 설치합니다.

- [python.org](https://www.python.org/downloads/)에서 Windows 설치 프로그램을 내려받아 실행하고, 첫 화면에서 "Add python.exe to PATH"를 체크합니다.
- 또는 `winget install Python.Python.3.12`(winget이 있는 Windows 10 · 11)로 설치합니다.

설치 후 PowerShell 창을 새로 열어야 PATH가 반영됩니다. python.org 설치본에 함께 들어 있는 `py` 런처가 있다면 `python` 대신 `py`를 써도 됩니다. 회사 PC라면 설치 전에 사내 정책을 확인합니다.

### 준비 2: 실습 폴더와 페이지 만들기

```powershell
PS> mkdir C:\net-practice\web
PS> cd C:\net-practice\web
PS> Set-Content -Path index.html -Encoding UTF8 -Value '<html><head><meta charset="utf-8"><title>hello</title></head><body><h1>내 PC 웹 서버</h1></body></html>'
```

`http.server`는 **실행한 폴더**의 파일을 그대로 보여 주므로, 반드시 실습용 빈 폴더에서 실행합니다. 홈 폴더 같은 곳에서 실행하면 그 아래 파일 목록이 모두 보입니다.

### 서버 띄우기

```powershell
PS> python -m http.server 8000 --bind 127.0.0.1
```

```text
Serving HTTP on 127.0.0.1 port 8000 (http://127.0.0.1:8000/) ...
```

이 창은 서버가 차지하므로 **그대로 두고**, 명령을 칠 PowerShell 창을 하나 더 엽니다. 서버를 끌 때는 서버 창에서 `Ctrl+C`를 누릅니다.

### 관찰 1: 서버가 포트를 열고 기다리는 모습

```powershell
PS> netstat -ano | findstr :8000
```

```text
  TCP    127.0.0.1:8000         0.0.0.0:0              LISTENING       15236
```

`127.0.0.1:8000`에서 `LISTENING`(접속 대기)입니다. 마지막 숫자는 프로세스 ID(PID)이고, 어느 프로그램인지는 이렇게 확인합니다.

```powershell
PS> Get-Process -Id 15236
```

```text
Handles  NPM(K)    PM(K)      WS(K)     CPU(s)     Id  SI ProcessName
-------  ------    -----      -----     ------     --  -- -----------
    112      12    11240      18620       0.12  15236   1 python
```

### 관찰 2: 요청 보내고 양쪽에서 보기

```powershell
PS> curl.exe -v http://127.0.0.1:8000/
```

```text
*   Trying 127.0.0.1:8000...
* Connected to 127.0.0.1 (127.0.0.1) port 8000
> GET / HTTP/1.1
> Host: 127.0.0.1:8000
> User-Agent: curl/8.x
> Accept: */*
>
< HTTP/1.0 200 OK
< Server: SimpleHTTP/0.6 Python/3.12.7
< Date: Tue, 15 Dec 2026 02:30:11 GMT
< Content-type: text/html
< Content-Length: 117
< Last-Modified: Tue, 15 Dec 2026 02:25:40 GMT
<
<html><head><meta charset="utf-8"><title>hello</title></head><body><h1>내 PC 웹 서버</h1></body></html>
* shutting down connection #0
```

같은 순간 **서버 창**에는 이런 줄이 찍힙니다.

```text
127.0.0.1 - - [15/Dec/2026 11:30:11] "GET / HTTP/1.1" 200 -
```

| 위치 | 보이는 것 |
|---|---|
| 클라이언트(`curl.exe -v`) | 연결 시도 · 보낸 요청(`>`) · 받은 응답(`<`) |
| 서버 로그 | 접속한 주소 · 시각 · 요청 줄 · 상태 코드 |

눈여겨볼 점이 있습니다. 클라이언트는 `HTTP/1.1`로 요청했는데 서버는 `HTTP/1.0`으로 답했습니다. `http.server`는 기본적으로 HTTP/1.0으로 동작해 **응답 하나를 보내고 연결을 닫습니다.** 다음 관찰에서 그 흔적을 봅니다. 브라우저에서 `http://127.0.0.1:8000/`을 열어도 같은 페이지가 보이고, 서버 로그에는 `/favicon.ico` 요청이 `404`로 함께 찍힐 수 있습니다(브라우저가 사이트 아이콘을 자동으로 찾기 때문).

`Content-Length: 117`은 이 예시 파일 기준이며, 파일 인코딩(BOM 포함 여부)에 따라 달라집니다.

### 관찰 3: 연결이 끝난 뒤의 흔적

요청 직후 바로 연결 상태를 봅니다.

```powershell
PS> curl.exe -s -o NUL http://127.0.0.1:8000/ ; netstat -ano | findstr :8000
```

```text
  TCP    127.0.0.1:8000         0.0.0.0:0              LISTENING       15236
  TCP    127.0.0.1:8000         127.0.0.1:54811        TIME_WAIT       0
```

`TIME_WAIT`가 **서버 쪽 주소(`127.0.0.1:8000`)** 에 생겼습니다. TCP에서 `TIME_WAIT`는 연결을 **먼저 끊은 쪽**에 남습니다([Part 4-2](../part4-transport/02-tcp-handshake)). HTTP/1.0 서버가 응답 후 먼저 FIN을 보냈다는 증거입니다. `TIME_WAIT`는 잠시 뒤(보통 수십 초~몇 분) 저절로 사라집니다.

같은 정보를 PowerShell 방식으로도 볼 수 있습니다.

```powershell
PS> Get-NetTCPConnection -LocalPort 8000 | Select-Object LocalAddress,LocalPort,RemoteAddress,RemotePort,State
```

```text
LocalAddress LocalPort RemoteAddress RemotePort     State
------------ --------- ------------- ----------     -----
127.0.0.1         8000 127.0.0.1          54811  TimeWait
127.0.0.1         8000 0.0.0.0                0    Listen
```

루프백에서는 클라이언트와 서버가 모두 내 PC이므로, 연결이 살아 있는 순간에 보면 `127.0.0.1:54811 → 127.0.0.1:8000`과 `127.0.0.1:8000 → 127.0.0.1:54811` **두 줄**이 함께 보입니다. 한 연결을 양쪽 끝에서 본 것입니다.

### 관찰 4: Wireshark로 루프백 캡처

```mermaid
sequenceDiagram
  participant C as curl.exe (54811)
  participant S as http.server (8000)
  C->>S: SYN
  S-->>C: SYN, ACK
  C->>S: ACK
  C->>S: GET / HTTP/1.1
  S-->>C: HTTP/1.0 200 OK + 본문
  S->>C: FIN (서버가 먼저 끊음)
  C-->>S: ACK
  C->>S: FIN
  S-->>C: ACK
```

1. Wireshark 시작 화면의 인터페이스 목록에서 **`Adapter for loopback traffic capture`**(Npcap 루프백 어댑터)를 고릅니다. Wi-Fi · 이더넷 인터페이스로는 루프백 통신이 잡히지 않습니다. 목록에 없다면 Npcap 설치 때 루프백 지원 옵션이 빠졌을 수 있으니 [Part 7-1](../part7-wireshark/01-install-ui)을 보고 다시 설치합니다.
2. 캡처를 시작하고 `curl.exe http://127.0.0.1:8000/`을 한 번 실행합니다.
3. 표시 필터에 `tcp.port == 8000`을 넣습니다.

위 그림처럼 3-way handshake → HTTP 요청 → 응답 → **서버가 먼저 FIN** → 연결 종료가 보입니다. 이번에는 암호화하지 않은 HTTP라서, 응답 패킷을 펼치면 `Hypertext Transfer Protocol` 아래에 헤더와 HTML 본문이 그대로 보입니다. Part 7에서 HTTPS 캡처의 `Application Data`와 비교해 봅니다.

루프백 캡처에는 이더넷 헤더가 없고 `Null/Loopback`이라는 간단한 링크 계층 헤더가 보입니다. 실제 선으로 나가지 않으므로 MAC 주소가 필요 없기 때문입니다.

### 관찰 5: 실패 상황 만들기

정상만 보면 반쪽입니다. 일부러 실패를 만들어 봅니다.

**없는 파일 요청**

```powershell
PS> curl.exe -sI http://127.0.0.1:8000/no-such-file.html
```

```text
HTTP/1.0 404 File not found
Server: SimpleHTTP/0.6 Python/3.12.7
...
```

TCP 연결은 성공했고, HTTP 계층에서 "그런 파일 없음"으로 답했습니다. 서버 로그에도 `404`가 찍힙니다.

**서버를 끈 상태에서 요청** (서버 창에서 `Ctrl+C` 후)

```powershell
PS> curl.exe -v http://127.0.0.1:8000/
```

```text
*   Trying 127.0.0.1:8000...
* connect to 127.0.0.1 port 8000 from 127.0.0.1 port 54830 failed: Connection refused
* Failed to connect to 127.0.0.1 port 8000 after 2041 ms: Could not connect to server
curl: (7) Failed to connect to 127.0.0.1 port 8000 after 2041 ms: Could not connect to server
```

이번에는 TCP 단계에서 실패합니다. 아무도 8000번에서 기다리지 않으므로 OS가 SYN에 **RST**로 답합니다(`Connection refused`). Wireshark에서는 `[SYN]` 다음에 `[RST, ACK]`가 보입니다. Windows는 거부당한 SYN을 몇 번 다시 시도한 뒤 포기하므로 2초가량 걸릴 수 있습니다. 문구는 curl 버전에 따라 조금 다릅니다.

| 상황 | 실패한 계층 | 클라이언트가 보는 것 |
|---|---|---|
| 없는 파일 | 응용(HTTP) | `404` 응답 |
| 서버 꺼짐 | 전송(TCP) | `Connection refused`, Wireshark에 RST |
| 엉뚱한 주소(`127.0.0.2:8000` 등) | 전송(TCP) | 같은 거부 또는 시간 초과 |

이것이 앞 레슨 6단계에서 `TcpTestSucceeded`와 HTTP 상태 코드를 따로 본 이유입니다.

### 정리하기: 서버 끄기와 뒷정리

1. 서버 창에서 `Ctrl+C`로 서버를 끕니다.
2. `netstat -ano | findstr :8000`으로 `LISTENING`이 사라졌는지 확인합니다.
3. 실습 폴더 `C:\net-practice\web`은 다음에 다시 써도 되고, 필요 없으면 지웁니다.

## 자주 하는 오해

- **많이 하는 생각**: `localhost`와 `127.0.0.1`은 항상 똑같다.
  **실제로는**: `localhost`는 IPv6 `::1`로 먼저 풀릴 수 있습니다. 서버를 `127.0.0.1`에만 묶었다면 `::1` 시도는 실패하고 IPv4로 다시 시도하느라 느려질 수 있습니다. 실습에서는 `127.0.0.1`을 직접 씁니다.
- **많이 하는 생각**: 내 PC 안의 통신이니 Wireshark 아무 인터페이스에서나 보인다.
  **실제로는**: 루프백 통신은 랜카드를 지나지 않으므로 Npcap 루프백 어댑터에서만 잡힙니다.
- **많이 하는 생각**: `Connection refused`와 `404`는 둘 다 "서버가 거절한 것"이라 같다.
  **실제로는**: `Connection refused`는 TCP 연결 자체가 안 된 것(포트에 아무도 없음), `404`는 연결 후 HTTP 서버가 "그 파일이 없다"고 답한 것입니다. 계층이 다릅니다.
- **많이 하는 생각**: `TIME_WAIT`가 남아 있으면 문제가 생긴 것이다.
  **실제로는**: 먼저 연결을 끊은 쪽에 잠시 남는 정상 상태입니다. 늦게 도착한 패킷이 다음 연결에 섞이지 않게 해 줍니다.

## 직접 해 보기

**1. ⭐** 서버를 띄운 뒤 `netstat -ano | findstr :8000`으로 `LISTENING` 줄을 찾고, PID로 프로그램 이름을 확인하세요.

::: details 정답 보기
`127.0.0.1:8000 ... LISTENING PID`가 보이고, `Get-Process -Id PID`의 `ProcessName`이 `python`(또는 `py`)으로 나옵니다.
:::

**2. ⭐** `hello.txt` 파일을 실습 폴더에 만들고 `curl.exe -v http://127.0.0.1:8000/hello.txt`로 받아 보세요. `Content-type`은 무엇으로 나오나요?

::: details 정답 보기
```powershell
PS> Set-Content -Path hello.txt -Value 'hi'
PS> curl.exe -v http://127.0.0.1:8000/hello.txt
```
`Content-type: text/plain`으로 나옵니다. `http.server`는 확장자로 형식을 정합니다. 서버 로그에 `"GET /hello.txt HTTP/1.1" 200 -`이 찍힙니다.
:::

**3. ⭐⭐** 요청 직후 `netstat`에서 `TIME_WAIT`가 서버 쪽 주소에 생기는 이유를 Wireshark 캡처로 증명하세요.

::: details 정답 보기
루프백 캡처에서 `tcp.port == 8000 && tcp.flags.fin == 1` 필터를 걸면, 첫 FIN의 출발지 포트가 8000(서버)인 것이 보입니다. 먼저 FIN을 보낸 쪽이 `TIME_WAIT`에 들어가므로 서버 쪽 주소에 생깁니다.
:::

**4. ⭐⭐** 서버를 끈 상태에서 `Test-NetConnection 127.0.0.1 -Port 8000`을 실행하고, 서버를 켠 상태와 결과를 비교하세요.

::: details 정답 보기
꺼진 상태에서는 `TcpTestSucceeded : False`, 켠 상태에서는 `True`가 나옵니다. 꺼진 상태를 Wireshark로 보면 SYN에 RST가 돌아오는 것이 보입니다.
:::

**5. ⭐⭐⭐** 서버를 포트 8001로 하나 더 띄우고(`python -m http.server 8001 --bind 127.0.0.1`), 두 서버에 번갈아 요청한 뒤 `Get-NetTCPConnection -State Listen | Where-Object LocalPort -in 8000,8001`로 확인하세요. 한 PC에서 두 서버가 동시에 동작할 수 있는 이유는 무엇인가요?

::: details 정답 보기
TCP 연결은 (출발지 IP, 출발지 포트, 목적지 IP, 목적지 포트)로 구분되므로, 같은 IP라도 포트가 다르면 서로 다른 서비스로 동작할 수 있습니다. 두 줄의 `Listen`이 각각 다른 PID로 보입니다. 같은 포트로 두 번째 서버를 띄우려 하면 "주소가 이미 사용 중" 오류가 납니다.
:::

## 확인 퀴즈

**1.** 서버를 `127.0.0.1`에 묶는 것과 `0.0.0.0`에 묶는 것의 차이는 무엇인가요?

::: details 정답 보기
`127.0.0.1`은 내 PC 안의 프로그램만 접속할 수 있고, `0.0.0.0`은 내 PC의 모든 인터페이스로 들어오는 접속(같은 네트워크의 다른 기기 등)을 받습니다.
:::

**2.** 루프백 통신을 Wireshark로 보려면 어떤 인터페이스를 골라야 하나요?

::: details 정답 보기
Npcap의 `Adapter for loopback traffic capture`(루프백 어댑터)를 골라야 합니다.
:::

**3.** `curl: (7) ... Connection refused`는 어느 계층의 실패이고, 패킷으로는 무엇이 오갔나요?

::: details 정답 보기
전송 계층(TCP)의 실패입니다. 클라이언트의 SYN에 OS가 RST로 답했습니다.
:::

**4.** `http.server`의 응답이 `HTTP/1.0`인 것과 서버 쪽에 `TIME_WAIT`가 남는 것은 어떤 관계인가요?

::: details 정답 보기
HTTP/1.0 방식은 응답 하나를 보낸 뒤 서버가 연결을 닫습니다. 먼저 연결을 끊는(FIN을 먼저 보내는) 쪽에 `TIME_WAIT`가 남으므로 서버 쪽 주소에 생깁니다.
:::

## 정리

- `python -m http.server 8000 --bind 127.0.0.1`로 내 PC 안에서만 접속되는 웹 서버를 띄울 수 있습니다.
- 서버 로그 · `curl.exe -v` · `netstat` · Wireshark로 같은 통신을 서버와 클라이언트 양쪽에서 봅니다.
- 루프백 통신은 Npcap 루프백 어댑터로 캡처하며, 이더넷 헤더 대신 `Null/Loopback` 헤더가 보입니다.
- `404`는 HTTP 계층, `Connection refused`는 TCP 계층의 실패입니다.
- `TIME_WAIT`는 먼저 끊은 쪽에 남는 정상 상태입니다.

## 다음 단계

모든 파트를 마쳤습니다. 이제 내 실력을 점검할 차례입니다. [단계별 자가 진단](./04-self-assessment)으로 넘어갑니다.
