---
title: '내 PC의 연결 보기: netstat · Get-NetTCPConnection'
---

# 내 PC의 연결 보기: netstat · Get-NetTCPConnection

<LessonMeta level="중급" :minutes="35" prev="UDP는 확인 없이 빠르게 보내는 방식이고, QUIC처럼 그 위에 신뢰성을 직접 만들 수도 있다는 것을 배웠습니다." />

## 이번에 배울 것

- `netstat`의 주요 옵션(`-a` · `-n` · `-o` · `-p` · `-b`)과 출력 읽는 법
- 로컬 주소 · 외부 주소 · 상태 · PID가 각각 무엇을 뜻하는지
- `0.0.0.0`, `127.0.0.1`, `[::]`처럼 특별한 주소 읽기
- PID로 어떤 프로그램인지 찾기(`Get-Process`, `tasklist`)
- PowerShell의 `Get-NetTCPConnection`으로 원하는 연결만 골라 보기
- 실무에서 자주 하는 질문에 답하기: "이 포트를 누가 쓰고 있나요?", "지금 어디와 연결돼 있나요?"

## 먼저 알아 둘 것

- [포트 번호](./01-ports)의 출발지 · 목적지 포트, [TCP 연결 맺기와 끊기](./02-tcp-handshake)의 TCP 상태 이름(LISTENING, ESTABLISHED, TIME_WAIT 등)을 알고 있어야 출력이 읽힙니다.
- 이 레슨의 출력에 나오는 IP · 포트 · PID는 모두 예시 값입니다. 내 PC의 실제 출력에는 다른 값과 다른 프로그램이 보이며, 출력을 다른 사람에게 공유할 때는 IP와 프로그램 이름을 가리는 것이 좋습니다.

## 비유로 이해하기

`netstat`은 **건물 관리실의 출입 기록부**입니다.

| 출입 기록부 | netstat |
|---|---|
| 몇 호(내 쪽) | 로컬 주소 · 포트 |
| 누가 방문했나(상대) | 외부 주소 · 포트 |
| 지금 상태(대기 중 · 통화 중 · 퇴실 정리 중) | 상태(LISTENING · ESTABLISHED · TIME_WAIT) |
| 그 호실에 사는 사람 | PID(프로세스 번호) → 프로그램 이름 |
| "손님 받습니다" 팻말을 건 호실 | LISTENING 포트 |

관리실 기록부를 보면 "지금 어느 호실에 누가 와 있는지", "어느 호실이 손님을 받으려고 문을 열어 두었는지"를 알 수 있습니다. 모르는 호실이 문을 열어 두었다면 확인해 봐야 하듯이, 모르는 프로그램이 포트를 열고 있다면 확인해 볼 만합니다.

## 개념 설명

### 내 PC 연결의 전체 그림

```mermaid
flowchart LR
  subgraph pc["내 PC 192.168.0.10"]
    br["브라우저<br/>PID 8120"]
    sv["로컬 개발 서버<br/>PID 5512"]
    os["운영체제<br/>연결 표"]
  end
  br -->|"50312 → 443"| web["웹 서버<br/>203.0.113.10"]
  br -->|"50320 → 443"| cdn["다른 서버<br/>198.51.100.25"]
  sv -->|"3000번 LISTENING"| os
```

운영체제는 TCP 연결과 열린 포트를 모두 **표**로 관리합니다. 브라우저가 서버 두 곳에 연결한 것(ESTABLISHED), 개발 서버가 3000번에서 기다리는 것(LISTENING)이 모두 이 표에 들어 있습니다. `netstat`과 `Get-NetTCPConnection`은 이 표를 보여 주는 명령입니다. 운영체제가 들고 있는 정보를 읽기만 하므로 실행해도 아무것도 바뀌지 않습니다.

### netstat 옵션

`netstat`(network statistics)은 Windows · macOS · Linux에 모두 있는 오래된 명령입니다. Windows에서는 옵션을 붙여 씁니다.

| 옵션 | 뜻 |
|---|---|
| `-a` | 연결 중인 것뿐 아니라 **대기 중(LISTENING)인 포트까지 모두** 보여 줌 |
| `-n` | 주소와 포트를 이름으로 바꾸지 않고 **숫자로** 보여 줌(빠름) |
| `-o` | 각 줄의 **PID**(프로세스 번호)를 보여 줌 |
| `-p tcp` · `-p udp` | 특정 프로토콜만 보여 줌 |
| `-b` | PID 대신 **실행 파일 이름**을 보여 줌(관리자 권한 필요) |
| `-s` | 프로토콜별 통계(재전송 수 등) |
| `-r` | 라우팅 표(`route print`와 같음) |

가장 많이 쓰는 조합은 `-ano`(모두 · 숫자로 · PID 포함)입니다.

```powershell
PS> netstat -ano
```

```text
활성 연결

  프로토콜  로컬 주소              외부 주소              상태            PID
  TCP    0.0.0.0:135            0.0.0.0:0              LISTENING       1180
  TCP    0.0.0.0:445            0.0.0.0:0              LISTENING       4
  TCP    127.0.0.1:3000         0.0.0.0:0              LISTENING       5512
  TCP    192.168.0.10:50312     203.0.113.10:443       ESTABLISHED     8120
  TCP    192.168.0.10:50320     198.51.100.25:443      ESTABLISHED     8120
  TCP    192.168.0.10:50288     198.51.100.40:443      TIME_WAIT       0
  TCP    [::]:135               [::]:0                 LISTENING       1180
  UDP    0.0.0.0:5353           *:*                                    2840
...
```

출력이 길어 일부만 남겼습니다(`...`). 영어 Windows에서는 머리글이 `Active Connections`, `Proto  Local Address  Foreign Address  State  PID`로 나오고, 상태 이름은 한국어 Windows에서도 영어로 나옵니다.

::: info macOS · Linux에서는
| Windows | macOS | Linux |
|---|---|---|
| `netstat -ano` | `netstat -an`, `lsof -i -P` | `ss -tunap`(관리자 권한이면 프로그램 이름까지) |

Linux에서는 `netstat`보다 `ss`(socket statistics)를 더 많이 씁니다.
:::

### 한 줄 읽기

```text
  TCP    192.168.0.10:50312     203.0.113.10:443       ESTABLISHED     8120
  ----   ------------------     ----------------       -----------     ----
  프로토콜 로컬(내 쪽) IP:포트    외부(상대) IP:포트       상태             PID
```

"내 PC `192.168.0.10`의 50312번 포트가 `203.0.113.10`의 443번과 TCP로 연결되어 있고, 이 연결을 PID 8120인 프로그램이 쓰고 있다"는 뜻입니다. 내 쪽 포트가 임시 포트(49152번 이후)이고 상대 포트가 443이므로, **내 PC가 클라이언트로 HTTPS 서버에 접속한** 연결입니다.

반대로 이런 줄은 내 PC가 서버 역할을 하고 있다는 뜻입니다.

```text
  TCP    127.0.0.1:3000         0.0.0.0:0              LISTENING       5512
```

PID 5512인 프로그램이 3000번 포트를 열고 연결을 기다리고 있습니다. 아직 상대가 없으므로 외부 주소는 `0.0.0.0:0`으로 나옵니다.

### 특별한 로컬 주소 읽기

LISTENING 줄의 로컬 주소는 **어디서 오는 연결을 받는지**를 알려 줍니다. 보안상 중요한 차이입니다.

| 로컬 주소 | 뜻 | 누가 접속할 수 있나 |
|---|---|---|
| `0.0.0.0:포트` | 이 PC의 **모든 IPv4 주소**에서 받음 | 같은 네트워크의 다른 기기도(방화벽이 허용하면) |
| `[::]:포트` | 이 PC의 모든 IPv6 주소에서 받음 | 위와 같음(IPv6) |
| `127.0.0.1:포트` | **루프백**(loopback, 자기 자신을 가리키는 주소)에서만 받음 | 이 PC 안의 프로그램만 |
| `[::1]:포트` | IPv6 루프백 | 이 PC 안의 프로그램만 |
| `192.168.0.10:포트` | 이 특정 주소로 오는 것만 받음 | 그 주소로 닿는 기기 |

개발 서버를 띄웠는데 다른 PC나 휴대폰에서 접속이 안 된다면, 먼저 그 포트가 `127.0.0.1`에서만 기다리고 있지 않은지 봅니다. 반대로 외부에 공개할 생각이 없는 프로그램이 `0.0.0.0`에서 기다리고 있다면 설정을 다시 확인할 만합니다.

### PID로 프로그램 찾기

PID(Process ID)는 운영체제가 실행 중인 프로그램마다 붙이는 번호입니다. 프로그램을 다시 실행하면 번호가 바뀝니다.

```powershell
PS> Get-Process -Id 8120
```

```text
Handles  NPM(K)    PM(K)      WS(K)     CPU(s)     Id  SI ProcessName
-------  ------    -----      -----     ------     --  -- -----------
   1520      62   185432     210876      48.25   8120   1 msedge
```

PID 8120은 `msedge`(Microsoft Edge 브라우저)입니다. CMD에서 쓰던 `tasklist`로도 찾을 수 있습니다.

```powershell
PS> tasklist /FI "PID eq 8120"
```

```text
이미지 이름                    PID 세션 이름              세션#  메모리 사용
========================= ======== ================ =========== ============
msedge.exe                    8120 Console                    1    210,876 K
```

::: tip PID 4와 PID 0
PID **4**는 Windows 커널(`System`)입니다. 파일 공유(445번) 같은 운영체제 기능이 여기에 묶여 보입니다. PID **0**은 실제 프로그램이 아니라, TIME_WAIT처럼 프로그램이 이미 손을 뗀 연결에 붙는 값입니다.
:::

### Get-NetTCPConnection: 골라 보기

`netstat`은 글자를 그대로 출력하지만, PowerShell의 `Get-NetTCPConnection`은 **객체**(이름 붙은 칸을 가진 데이터)를 돌려줍니다. 그래서 원하는 조건으로 거르고, 정렬하고, 세기 쉽습니다. Windows 8 · Windows Server 2012 이후에 들어 있습니다.

```powershell
PS> Get-NetTCPConnection -State Established | Select-Object -First 3
```

```text
LocalAddress   LocalPort RemoteAddress   RemotePort State       AppliedSetting OwningProcess
------------   --------- -------------   ---------- -----       -------------- -------------
192.168.0.10   50312     203.0.113.10    443        Established Internet       8120
192.168.0.10   50320     198.51.100.25   443        Established Internet       8120
192.168.0.10   50344     198.51.100.60   443        Established Internet       6240
```

| 칸 | netstat의 어느 부분 |
|---|---|
| `LocalAddress` · `LocalPort` | 로컬 주소 |
| `RemoteAddress` · `RemotePort` | 외부 주소 |
| `State` | 상태(`Listen`, `Established`, `TimeWait`처럼 표기가 조금 다름) |
| `OwningProcess` | PID |

자주 쓰는 골라 보기 예입니다.

```powershell
PS> Get-NetTCPConnection -State Listen | Sort-Object LocalPort | Select-Object LocalAddress, LocalPort, OwningProcess
```

```text
LocalAddress LocalPort OwningProcess
------------ --------- -------------
0.0.0.0            135          1180
::                 135          1180
0.0.0.0            445             4
127.0.0.1         3000          5512
...
```

대기 중인 포트만 번호순으로 보았습니다(일부 줄임). 상태별로 몇 개씩 있는지도 셀 수 있습니다.

```powershell
PS> Get-NetTCPConnection | Group-Object State | Select-Object Name, Count
```

```text
Name        Count
----        -----
Listen         24
Established    31
TimeWait        9
CloseWait       2
Bound           6
```

`Bound`는 포트 번호만 잡아 두고 아직 연결 · 대기를 시작하지 않은 상태입니다.

### PID와 프로그램 이름을 한 번에

`Get-NetTCPConnection`과 `Get-Process`를 이어 붙이면, 연결마다 프로그램 이름을 붙여 볼 수 있습니다.

```powershell
PS> Get-NetTCPConnection -State Established |
>>   Select-Object RemoteAddress, RemotePort, OwningProcess,
>>     @{Name='Process'; Expression={(Get-Process -Id $_.OwningProcess).ProcessName}} |
>>   Select-Object -First 3
```

```text
RemoteAddress  RemotePort OwningProcess Process
-------------  ---------- ------------- -------
203.0.113.10          443          8120 msedge
198.51.100.25         443          8120 msedge
198.51.100.60         443          6240 svchost
```

`>>`는 PowerShell이 "명령이 이어집니다"라는 뜻으로 보여 주는 표시이므로 입력하지 않습니다. 한 줄로 이어서 쳐도 됩니다. `@{Name=...; Expression=...}`는 계산한 값으로 새 칸을 만드는 PowerShell 문법입니다. `svchost`는 Windows 서비스들을 실행하는 공용 프로그램입니다.

### 실무 질문 1: "이 포트를 누가 쓰고 있나요?"

개발 서버를 3000번으로 띄우려는데 "이미 사용 중인 포트"라는 오류가 났다면, 누가 3000번을 잡고 있는지 찾습니다.

```powershell
PS> Get-NetTCPConnection -LocalPort 3000 -State Listen
```

```text
LocalAddress  LocalPort RemoteAddress RemotePort State  AppliedSetting OwningProcess
------------  --------- ------------- ---------- -----  -------------- -------------
127.0.0.1     3000      0.0.0.0       0          Listen                5512
```

```powershell
PS> Get-Process -Id 5512
```

```text
Handles  NPM(K)    PM(K)      WS(K)     CPU(s)     Id  SI ProcessName
-------  ------    -----      -----     ------     --  -- -----------
    310      28    52104      61220       3.12   5512   1 node
```

전에 띄워 둔 `node` 개발 서버가 아직 떠 있었다는 것을 알 수 있습니다. 해당 터미널을 찾아 `Ctrl+C`로 끄면 됩니다. 아무 줄도 나오지 않으면 `Get-NetTCPConnection`이 "찾을 수 없음" 오류를 내는데, 이는 그 포트를 쓰는 프로그램이 없다는 뜻입니다. `netstat -ano | Select-String ':3000 '`으로도 같은 것을 찾을 수 있습니다.

::: warning 프로그램을 강제로 끄기 전에
`Stop-Process -Id 번호`나 `taskkill /PID 번호 /F`로 프로그램을 강제로 끌 수 있지만, 저장하지 않은 작업이 사라지고 PID 4(System)나 `svchost` 같은 Windows 구성 요소를 끄면 PC가 불안정해집니다. **내가 띄운 프로그램이 확실할 때만** 쓰고, 가능하면 그 프로그램을 정상적으로 종료합니다. 강제 종료한 프로그램은 다시 실행하면 됩니다.
:::

### 실무 질문 2: "이 프로그램은 어디와 연결돼 있나요?"

특정 프로그램이 어떤 서버와 통신하는지 보려면 PID로 거릅니다.

```powershell
PS> Get-NetTCPConnection -OwningProcess 8120 -State Established | Select-Object RemoteAddress, RemotePort
```

```text
RemoteAddress  RemotePort
-------------  ----------
203.0.113.10          443
198.51.100.25         443
```

상대 IP가 어느 이름인지 궁금하면 [DNS 레코드와 nslookup · Resolve-DnsName](../part5-application/02-dns-records)에서 배우는 역방향 조회(PTR)를 쓸 수 있습니다. 다만 역방향 이름이 등록되지 않은 서버도 많고, CDN을 쓰는 사이트는 CDN 회사 이름이 나오므로 결과를 참고로만 봅니다.

### 실무 질문 3: "지금 내 PC에 접속해 온 것이 있나요?"

내 PC가 서버 역할을 하는 연결은 **로컬 포트가 LISTENING 포트와 같은** ESTABLISHED 연결입니다. 예를 들어 3000번에 다른 기기가 접속했다면 이렇게 보입니다.

```text
  TCP    192.168.0.10:3000      192.168.0.30:52110     ESTABLISHED     5512
```

로컬 쪽이 3000(잘 알려진 · 고정 포트)이고 상대 쪽이 임시 포트입니다. "누가 먼저 연결했나"는 **어느 쪽 포트가 임시 포트인지**로 짐작할 수 있습니다.

## 자주 하는 오해

- **많이 하는 생각**: "netstat에 연결이 많이 보이면 해킹당한 것이다."
  **실제로는**: 브라우저 탭 하나도 여러 서버(광고 · 이미지 · CDN)에 연결하고, Windows 업데이트 · 클라우드 동기화도 계속 통신합니다. 수십 줄은 정상입니다. 걱정되면 **PID로 프로그램 이름**을 확인하는 것이 먼저입니다.

- **많이 하는 생각**: "LISTENING 포트는 인터넷 전체에 열려 있다."
  **실제로는**: `127.0.0.1`에서 기다리는 포트는 이 PC 안에서만 접속할 수 있습니다. `0.0.0.0`이라도 Windows 방화벽과 공유기 NAT가 바깥에서 들어오는 연결을 막는 경우가 대부분입니다. 실제로 열려 있는지는 방화벽 설정까지 봐야 합니다([방화벽](../part6-security/06-firewall)에서 다룹니다).

- **많이 하는 생각**: "PID는 프로그램마다 정해진 번호다."
  **실제로는**: PID는 실행할 때마다 운영체제가 새로 붙이는 번호입니다. 어제 8120이던 브라우저가 오늘은 다른 번호일 수 있으므로 매번 확인합니다(PID 4 System은 예외적으로 고정).

- **많이 하는 생각**: "`netstat -b`가 안 되면 명령이 고장 난 것이다."
  **실제로는**: `-b`는 다른 프로그램 정보를 읽기 때문에 **관리자 권한**이 필요합니다. 일반 PowerShell에서는 "요청한 작업을 수행하려면 권한 상승이 필요합니다" 같은 오류가 납니다. 관리자 권한 없이도 `-o`로 PID를 본 뒤 `Get-Process`로 이름을 찾으면 됩니다.

## 직접 해 보기

### 1. ⭐ 한 줄 해석하기

다음 줄을 한 문장으로 해석해 보세요.

```text
  TCP    192.168.0.10:51022     198.51.100.25:443      ESTABLISHED     6240
```

::: details 정답 보기
내 PC(`192.168.0.10`)의 임시 포트 51022번이 `198.51.100.25`의 443번(HTTPS)과 TCP로 연결되어 있고, PID 6240인 프로그램이 쓰고 있습니다. 내 PC가 클라이언트로 HTTPS 서버에 접속한 연결입니다.
:::

### 2. ⭐ 내 PC의 대기 포트 세기

`Get-NetTCPConnection -State Listen | Measure-Object`를 실행해 내 PC에 LISTENING 중인 TCP 포트가 몇 개인지 세어 보세요.

::: details 정답 보기
`Count` 줄에 개수가 나옵니다. Windows 기본 서비스만 있어도 보통 십여 개 이상 나옵니다(IPv4 · IPv6가 따로 세어집니다). 정해진 정답은 없으며, 개수보다 **모르는 프로그램이 있는지**가 더 중요합니다.
:::

### 3. ⭐⭐ 브라우저 연결 찾기

브라우저로 `https://example.com`을 연 상태에서, `Resolve-DnsName example.com`으로 IP를 확인하고 `Get-NetTCPConnection -RemotePort 443`으로 그 IP와의 연결을 찾아보세요. 그 연결의 PID는 어떤 프로그램입니까?

::: details 정답 보기
`Resolve-DnsName`이 알려 준 IP 중 하나가 `RemoteAddress`에 보이고, 그 줄의 `OwningProcess`를 `Get-Process -Id 번호`로 확인하면 사용 중인 브라우저(예: `msedge`, `chrome`)가 나옵니다. 브라우저는 연결을 잠시 유지했다 닫으므로, 안 보이면 페이지를 새로 고친 직후에 다시 실행합니다.
:::

### 4. ⭐⭐ 상태별 개수

`Get-NetTCPConnection | Group-Object State | Select-Object Name, Count`를 실행하고, 브라우저로 사이트 몇 개를 연 직후와 2분 뒤를 비교해 보세요. 어느 상태가 늘었다 줄었습니까?

::: details 정답 보기
사이트를 연 직후에는 `Established`가 늘고, 탭을 닫거나 연결이 끝나면 `TimeWait`가 잠시 늘었다가 2분쯤 지나면 줄어듭니다. TIME_WAIT가 먼저 끊은 쪽에 잠시 남는다는 [02 레슨](./02-tcp-handshake)의 내용을 확인할 수 있습니다.
:::

### 5. ⭐⭐⭐ 포트 점유 프로그램 찾기

내 PC에서 LISTENING 중인 포트 하나를 골라, 그 포트를 쓰는 프로그램 이름을 한 줄 명령으로 찾아보세요. (힌트: `Get-NetTCPConnection`의 `OwningProcess`를 `Get-Process`에 넘깁니다.)

::: details 정답 보기
예를 들어 135번이라면 다음과 같이 씁니다.

```powershell
PS> Get-Process -Id (Get-NetTCPConnection -LocalPort 135 -State Listen | Select-Object -First 1).OwningProcess
```

135번은 보통 `svchost`(Windows RPC 서비스)가 나옵니다. 괄호 안이 먼저 실행되어 PID를 구하고, 그 값이 `Get-Process -Id`에 들어갑니다.
:::

## 확인 퀴즈

**1. `netstat -ano`의 세 옵션은 각각 무슨 뜻입니까?**

::: details 정답 보기
`-a`는 대기 중인 포트까지 모두, `-n`은 주소 · 포트를 숫자로, `-o`는 PID 표시입니다.
:::

**2. 로컬 주소가 `127.0.0.1:8080`인 LISTENING 포트에 같은 네트워크의 휴대폰이 접속할 수 있습니까?**

::: details 정답 보기
없습니다. `127.0.0.1`(루프백)에서만 기다리므로 이 PC 안의 프로그램만 접속할 수 있습니다. 외부에서 접속하려면 `0.0.0.0` 등에서 기다리도록 프로그램 설정을 바꾸고 방화벽도 허용해야 합니다.
:::

**3. 3000번 포트를 쓰는 프로그램을 PowerShell로 찾는 두 단계는?**

::: details 정답 보기
`Get-NetTCPConnection -LocalPort 3000`으로 `OwningProcess`(PID)를 찾고, `Get-Process -Id PID`로 프로그램 이름을 확인합니다.
:::

**4. `netstat` 출력에서 PID가 0으로 나오는 줄은 주로 어떤 상태입니까?**

::: details 정답 보기
TIME_WAIT처럼 프로그램이 이미 연결을 놓아 버리고 운영체제만 기록을 들고 있는 상태입니다.
:::

## 정리

- `netstat -ano`는 내 PC의 TCP · UDP 연결과 대기 포트를 프로토콜 · 로컬 주소 · 외부 주소 · 상태 · PID로 보여 줍니다.
- LISTENING의 로컬 주소가 `0.0.0.0`이면 모든 주소에서, `127.0.0.1`이면 이 PC 안에서만 연결을 받습니다.
- PID는 `Get-Process -Id`나 `tasklist`로 프로그램 이름을 찾습니다.
- `Get-NetTCPConnection`은 `-State`, `-LocalPort`, `-RemotePort`, `-OwningProcess`로 원하는 연결만 골라 보고, `Group-Object`로 셀 수 있습니다.
- 연결이 많은 것은 정상이며, 의심스러우면 프로그램 이름부터 확인하고 강제 종료는 신중하게 합니다.

## 다음 단계

Part 4를 마쳤습니다. 이제 TCP · UDP 위에서 실제로 오가는 내용, 즉 이름을 주소로 바꾸는 DNS와 웹 페이지를 주고받는 HTTP를 배울 차례입니다. [Part 5. 응용 계층: DNS와 HTTP](../part5-application/)로 넘어갑니다.
