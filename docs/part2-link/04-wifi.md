---
title: 'Wi-Fi 기초: SSID · 주파수 · 보안 방식'
---

# Wi-Fi 기초: SSID · 주파수 · 보안 방식

<LessonMeta level="초급" :minutes="35" prev="스위치가 MAC 주소 표를 배워 프레임을 필요한 포트로만 보낸다는 것을 배웠습니다." />

## 이번에 배울 것

- Wi-Fi가 무엇이고 유선 이더넷과 무엇이 다른지
- AP · SSID · BSSID가 각각 무엇인지
- 2.4GHz · 5GHz · 6GHz 대역과 채널
- Wi-Fi 4 · 5 · 6 · 7과 802.11 규격 이름
- Wi-Fi에 연결되는 과정
- 보안 방식: 개방 · WEP · WPA2 · WPA3, Personal과 Enterprise
- 신호 세기(%, dBm) 읽기
- `netsh wlan show interfaces` · `netsh wlan show networks`로 내 Wi-Fi 상태 읽기

## 먼저 알아 둘 것

- 전파는 같은 공간을 여러 기기가 나눠 쓰고, 간섭과 장애물의 영향을 받습니다. [신호는 어떻게 전달되나](./01-signals)에서 배웠습니다.
- Wi-Fi도 이더넷과 같은 형식의 MAC 주소를 씁니다. [이더넷과 MAC 주소](./02-ethernet-mac)를 참고합니다.
- 이 레슨의 명령은 **무선 카드가 있는 PC**(대부분의 노트북)에서 실행합니다. 출력의 SSID · MAC 주소는 예시 값입니다.

## 비유로 이해하기

Wi-Fi는 **큰 강당에서 사회자를 통해 이야기하는 모임**과 비슷합니다.

- 강당 가운데에 **사회자**(AP)가 있습니다. 참가자(노트북 · 스마트폰)는 서로 직접 말하지 않고 사회자를 통해 이야기합니다.
- 사회자는 주기적으로 **"여기는 ○○ 모임입니다"** 라고 외칩니다. 이 모임 이름이 **SSID**입니다.
- 한 건물에 강당이 여러 개 있어도, 각 강당은 서로 다른 **주파수 대역 · 채널**(목소리 높이)을 쓰면 덜 섞입니다. 옆 강당이 같은 높이로 말하면 시끄러워집니다.
- 모임에 들어오려면 입구에서 **암호**를 대야 합니다. 들어온 뒤에는 둘만 아는 **비밀 언어**로 이야기해서, 강당 밖에서 엿들어도 알아들을 수 없습니다. 이것이 **WPA2 · WPA3 보안**입니다.
- 한 번에 한 사람만 말할 수 있어서, 사람이 많아지면 차례를 기다리는 시간이 늘어납니다.

## 개념 설명

### Wi-Fi와 무선 LAN

**Wi-Fi**는 전파로 LAN을 만드는 기술로, 표준 이름은 **IEEE 802.11**입니다. "Wi-Fi"는 원래 Wi-Fi Alliance라는 업계 단체가 "이 제품은 802.11 규격을 지키고 다른 회사 제품과 잘 연결된다"고 인증할 때 쓰는 상표 이름입니다. **무선 LAN**(WLAN, Wireless LAN)이라고도 부릅니다.

Wi-Fi는 1계층(전파로 비트 보내기)과 2계층(MAC 주소로 프레임 주고받기)을 함께 정합니다. 그 위의 IP · TCP · HTTP는 유선과 똑같이 동작합니다.

### AP · SSID · BSSID

```mermaid
flowchart LR
  net["유선 네트워크<br/>공유기의 스위치"] --- ap1["AP 1<br/>BSSID 00-11-22-33-44-01"]
  net --- ap2["AP 2<br/>BSSID 00-11-22-33-44-02"]
  ap1 -.->|"SSID HOME-WIFI"| ph["스마트폰"]
  ap1 -.->|"SSID HOME-WIFI"| nb["노트북"]
  ap2 -.->|"SSID HOME-WIFI"| tv["스마트 TV"]
```

| 용어 | 뜻 |
|---|---|
| **AP**(Access Point, 무선 접속 장치) | 무선 기기들을 모아 유선 네트워크에 이어 주는 장비. 집 공유기 안에 들어 있습니다 |
| **SSID**(Service Set Identifier) | 사람이 고르는 **Wi-Fi 이름**. 예: `HOME-WIFI` |
| **BSSID**(Basic SSID) | AP 하나(정확히는 AP의 무선 하나)를 구분하는 **MAC 주소** |

그림처럼 AP 두 대가 같은 SSID `HOME-WIFI`를 쓸 수 있습니다. 사용자에게는 하나의 Wi-Fi로 보이지만, 실제로는 BSSID가 다른 두 AP가 있고 기기는 그중 신호가 좋은 쪽에 붙습니다. 집 안 곳곳에 두는 **메시**(mesh) Wi-Fi가 이런 구성입니다.

AP는 1초에 약 10번 정도 **비컨**(beacon)이라는 프레임을 보내 "여기 이런 SSID가 있다"고 알립니다. 노트북의 Wi-Fi 목록은 이 비컨을 듣고 만든 것입니다.

::: tip 공유기 하나에 SSID가 두 개 보이는 이유
`HOME-WIFI`와 `HOME-WIFI-5G`처럼 두 개가 보이는 경우가 많습니다. 하나의 공유기가 2.4GHz와 5GHz 무선을 따로 켜고 이름을 다르게 붙인 것입니다. 두 이름을 하나로 합쳐 기기가 알아서 대역을 고르게 하는 설정(밴드 스티어링)도 있습니다.
:::

### 주파수 대역과 채널

Wi-Fi는 정부가 허가 없이 쓸 수 있도록 열어 둔 주파수를 씁니다.

| 대역 | 장점 | 단점 |
|---|---|---|
| **2.4GHz** | 멀리 가고 벽을 잘 통과함 | 쓸 수 있는 폭이 좁고, 블루투스 · 전자레인지 · 이웃 Wi-Fi와 많이 겹쳐 혼잡함 |
| **5GHz** | 넓은 폭을 써서 빠르고 덜 혼잡함 | 2.4GHz보다 거리가 짧고 벽에 약함 |
| **6GHz** | 가장 넓고 깨끗함(Wi-Fi 6E · 7부터) | 거리가 더 짧고, 지원 기기와 국가별 허용 범위를 확인해야 함 |

각 대역은 다시 **채널**(channel)로 잘게 나뉩니다. 2.4GHz 대역에서 채널 하나는 폭이 약 20MHz인데 채널 번호 간격은 5MHz라서 **이웃 채널끼리 겹칩니다.** 그래서 서로 겹치지 않는 **1 · 6 · 11번** 채널을 쓰는 것이 일반적인 권장 사항입니다.

```mermaid
flowchart LR
  c1["채널 1"] ---|"겹치지 않음"| c6["채널 6"] ---|"겹치지 않음"| c11["채널 11"]
  c3["채널 3"] -.->|"겹침"| c1
  c3 -.->|"겹침"| c6
```

채널 1 · 6 · 11은 서로 겹치지 않아 이웃집과 나눠 쓰기 좋습니다. 반면 채널 3처럼 그 사이에 있는 채널은 1번과 6번 양쪽과 겹쳐서 양쪽 모두에 간섭을 일으킵니다. 5GHz와 6GHz는 겹치지 않는 채널이 훨씬 많아서 아파트처럼 Wi-Fi가 빽빽한 곳에서 유리합니다.

### Wi-Fi 세대와 802.11 규격 이름

Wi-Fi Alliance는 2018년부터 어려운 규격 이름 대신 세대 번호를 붙여 부르기 시작했습니다.

| 세대 이름 | 규격 | 대역 | 비고 |
|---|---|---|---|
| (이름 없음) | 802.11b · a · g | 2.4 또는 5GHz | 오래된 규격 |
| Wi-Fi 4 | 802.11n | 2.4 · 5GHz | |
| Wi-Fi 5 | 802.11ac | 5GHz | |
| Wi-Fi 6 | 802.11ax | 2.4 · 5GHz | 기기가 많을 때 효율이 좋아짐 |
| Wi-Fi 6E | 802.11ax | + 6GHz | 6GHz 대역 추가 |
| Wi-Fi 7 | 802.11be | 2.4 · 5 · 6GHz | 여러 대역을 동시에 쓰는 기능 등 |

제품 상자에 적힌 "최대 몇 Gbps"는 이상적인 조건에서의 이론값이고, 실제 속도는 훨씬 낮습니다. 공유기와 기기 **둘 다** 같은 세대를 지원해야 그 세대의 기능을 쓸 수 있습니다.

### Wi-Fi에 연결되는 과정

```mermaid
sequenceDiagram
    participant N as 노트북
    participant A as AP
    A-->>N: 비컨 (SSID 알림)
    N->>A: 연결 요청 (인증 · 결합)
    A->>N: 연결 허락
    N->>A: 4-way handshake 1~4
    Note over N,A: 비밀번호로 암호 키를 만들어<br/>서로 같은 키인지 확인
    N->>A: 암호화된 데이터
    Note over N: 이후 IP 주소 받기<br/>(Part 3 DHCP)
```

1. AP가 비컨으로 SSID를 알립니다. 노트북이 먼저 "이 SSID 있나요?"라고 물어볼 수도 있습니다(프로브 요청).
2. 노트북이 연결을 요청하고 AP가 받아들입니다(인증 · 결합 단계).
3. WPA2 · WPA3 Wi-Fi라면 **4-way handshake**(네 번 주고받는 인사)로 비밀번호를 직접 보내지 않고도 서로 같은 비밀번호를 알고 있는지 확인하고, 이번 연결에서 쓸 암호 키를 만듭니다.
4. 이제부터 모든 데이터는 암호화되어 오갑니다.
5. 여기까지가 2계층 연결입니다. 인터넷을 쓰려면 그다음에 IP 주소를 받아야 하는데, 이것은 Part 3의 DHCP 레슨에서 다룹니다.

"Wi-Fi는 연결됨, 인터넷 없음"이라는 표시는 5번 이전(2계층 연결)까지는 성공했지만 IP 주소나 그 위 단계에서 문제가 있다는 뜻입니다.

### 공유 매체와 CSMA/CA

Wi-Fi는 같은 채널을 쓰는 모든 기기가 공기를 나눠 쓰기 때문에, 동시에 보내면 신호가 섞입니다. 그런데 무선에서는 내가 보내는 중에 다른 신호를 듣기 어려워 충돌을 알아채기 힘듭니다. 그래서 Wi-Fi는 **CSMA/CA**(Collision Avoidance, 충돌 회피)를 씁니다.

1. 보내기 전에 채널이 조용한지 듣습니다.
2. 조용해도 바로 보내지 않고 **무작위로 잠깐** 기다립니다(여럿이 동시에 시작하는 것을 피함).
3. 보낸 뒤 받는 쪽이 **확인 응답**(ACK)을 돌려주면 성공, 오지 않으면 다시 보냅니다.

이렇게 차례를 지키는 데 시간이 들기 때문에 같은 AP에 기기가 많을수록 각자의 속도가 떨어집니다.

### 보안 방식

| 방식 | 상태 | 설명 |
|---|---|---|
| **개방**(Open) | 암호 없음 | 비밀번호 없이 누구나 연결. 전파가 암호화되지 않습니다 |
| **WEP** | 사용 금지 | 오래전에 깨진 방식. 짧은 시간에 풀 수 있는 것으로 알려져 있습니다 |
| **WPA** | 사용 비권장 | WEP를 급히 보완한 과도기 방식 |
| **WPA2** | 현재 가장 흔함 | AES 기반 암호화(CCMP). 비밀번호가 짧으면 추측 공격에 약합니다 |
| **WPA3** | 권장 | 비밀번호 추측 공격에 더 강한 SAE 방식. 6GHz 대역은 WPA3가 필수입니다 |

WPA2와 WPA3는 다시 두 가지로 나뉩니다.

- **Personal**(PSK · SAE): 모두가 **같은 비밀번호** 하나를 씁니다. 집과 작은 가게에 알맞습니다.
- **Enterprise**(802.1X): 사람마다 **각자의 계정**(아이디 · 비밀번호 또는 인증서)으로 접속합니다. 퇴사자 한 명의 계정만 막을 수 있어 회사 · 학교에서 씁니다.

::: warning 공개 Wi-Fi에서 주의할 점
카페 · 공항의 개방(Open) Wi-Fi는 전파가 암호화되지 않습니다. 비밀번호가 걸린 Wi-Fi라도 그 비밀번호를 아는 사람이 많으면 안전하다고 보기 어렵습니다. 공개 Wi-Fi에서는 주소가 `https://`로 시작하는 사이트만 쓰고, 중요한 작업은 피하거나 회사가 허용한 VPN을 씁니다. HTTPS와 VPN은 Part 6에서 다룹니다.
:::

### 신호 세기 읽기

Windows는 신호 세기를 **%** 로 보여 주고, 더 정확한 값은 **RSSI**(Received Signal Strength Indicator, 받은 신호의 세기)를 **dBm** 단위로 보여 줍니다. dBm은 음수로 표시되며 **0에 가까울수록 강합니다.**

| RSSI(dBm) | 일반적인 느낌 |
|---|---|
| -30 ~ -50 | 매우 좋음(AP 바로 근처) |
| -50 ~ -67 | 좋음. 영상 통화도 무난 |
| -67 ~ -75 | 보통. 웹은 되지만 속도가 떨어질 수 있음 |
| -75 이하 | 약함. 끊김이 생기기 쉬움 |

위 구간은 흔히 쓰이는 대략적인 기준이며, 장비와 환경에 따라 다를 수 있습니다.

### 내 PC에서 Wi-Fi 상태 확인하기

**지금 연결된 Wi-Fi 정보: `netsh wlan show interfaces`**

```powershell
PS> netsh wlan show interfaces
```

```text
There is 1 interface on the system:

    Name                   : Wi-Fi
    Description            : Intel(R) Wi-Fi 6 AX201 160MHz
    GUID                   : 12345678-abcd-...
    Physical address       : 00:11:22:33:44:55
    Interface type         : Primary
    State                  : connected
    SSID                   : HOME-WIFI
    AP BSSID               : 00:11:22:33:44:01
    Band                   : 5 GHz
    Channel                : 36
    Network type           : Infrastructure
    Radio type             : 802.11ax
    Authentication         : WPA2-Personal
    Cipher                 : CCMP
    Connection mode        : Auto Connect
    Receive rate (Mbps)    : 961
    Transmit rate (Mbps)   : 865
    Signal                 : 88%
    Rssi                   : -48
    Profile                : HOME-WIFI
    ...
```

출력 뒷부분은 `...`로 줄였습니다. 한국어 Windows에서는 항목 이름이 한국어(`상태`, `신호`, `인증` 등)로 나옵니다. Windows 버전에 따라 `Band`, `Rssi` 같은 줄은 보이지 않을 수 있습니다.

| 항목 | 읽는 법 |
|---|---|
| `Physical address` | 내 무선 카드의 MAC 주소(Wi-Fi는 콜론 표기) |
| `State` | `connected`면 2계층 연결 성공 |
| `SSID` · `AP BSSID` | 연결한 Wi-Fi 이름과 AP의 MAC 주소 |
| `Band` · `Channel` | 쓰는 대역과 채널 |
| `Radio type` | 규격. `802.11ax`는 Wi-Fi 6 |
| `Authentication` · `Cipher` | 보안 방식과 암호화 방식 |
| `Receive rate` · `Transmit rate` | 무선 링크 속도(실제 전송량 아님) |
| `Signal` · `Rssi` | 신호 세기 |

**주변 Wi-Fi 목록: `netsh wlan show networks mode=bssid`**

```powershell
PS> netsh wlan show networks mode=bssid
```

```text
Interface name : Wi-Fi
There are 2 networks currently visible.

SSID 1 : HOME-WIFI
    Network type            : Infrastructure
    Authentication          : WPA2-Personal
    Encryption              : CCMP
    BSSID 1                 : 00:11:22:33:44:01
         Signal             : 88%
         Radio type         : 802.11ax
         Band               : 5 GHz
         Channel            : 36
    BSSID 2                 : 00:11:22:33:44:02
         Signal             : 92%
         Radio type         : 802.11ax
         Band               : 2.4 GHz
         Channel            : 6

SSID 2 : NEIGHBOR-AP
    Network type            : Infrastructure
    Authentication          : WPA3-Personal
    ...
```

같은 `HOME-WIFI` 안에 BSSID가 두 개 보입니다. 공유기 하나가 5GHz와 2.4GHz 무선을 같은 이름으로 켜 둔 경우입니다. 출력 뒷부분은 줄였습니다.

::: info 목록이 비어 있거나 거부될 때
Windows 11 일부 버전에서는 이 명령이 주변 Wi-Fi 목록을 보여 주려면 **위치 서비스** 권한이 필요하다고 알려져 있습니다. 오류 메시지에 위치 관련 안내가 나오면 설정의 개인 정보 및 보안 → 위치에서 확인합니다. 권한을 바꾸고 싶지 않다면 작업 표시줄의 Wi-Fi 목록으로 대신 봐도 됩니다.
:::

::: warning 주변 Wi-Fi 정보 다루기
주변 Wi-Fi의 이름과 BSSID는 그 주인의 정보입니다. 목록을 보는 것은 괜찮지만, 남의 Wi-Fi에 허락 없이 접속하거나 비밀번호를 알아내려는 시도는 하지 않습니다. 법적 문제가 될 수 있습니다.
:::

::: info macOS · Linux에서는
macOS는 메뉴 막대의 Wi-Fi 아이콘을 Option 키와 함께 누르면 채널 · RSSI 등을 볼 수 있습니다. Linux는 `nmcli dev wifi list`, `iw dev <인터페이스이름> link`로 확인합니다.
:::

## 자주 하는 오해

- **많이 하는 생각:** "Wi-Fi 신호가 꽉 찼으니 인터넷도 빠르다."
  **실제로는:** 신호 세기는 AP까지의 무선 구간만 말해 줍니다. 같은 채널에 기기가 많거나, 이웃 Wi-Fi 간섭이 심하거나, 인터넷 회선이 느리면 신호가 좋아도 느립니다.
- **많이 하는 생각:** "5GHz가 항상 2.4GHz보다 좋다."
  **실제로는:** 가까운 곳에서는 5GHz가 빠르지만, 벽이 여러 개 있거나 멀리 떨어지면 2.4GHz가 더 안정적일 수 있습니다.
- **많이 하는 생각:** "SSID를 숨기면 아무도 내 Wi-Fi를 못 찾는다."
  **실제로는:** SSID를 숨겨도 연결된 기기가 주고받는 프레임에서 SSID를 알아낼 수 있습니다. 숨기기는 보안 수단이 아니고, 강한 비밀번호와 WPA2 · WPA3가 보안 수단입니다.
- **많이 하는 생각:** "비밀번호가 걸린 카페 Wi-Fi는 안전하다."
  **실제로는:** 그 비밀번호를 아는 다른 손님도 같은 네트워크에 들어옵니다. 중요한 통신은 HTTPS나 VPN처럼 그 위에서 따로 암호화해야 합니다.

## 직접 해 보기

### 문제 1. 내 Wi-Fi 정보 읽기 ⭐

`netsh wlan show interfaces`를 실행해 지금 연결된 Wi-Fi의 대역 · 채널 · 규격(Radio type) · 보안 방식 · 신호 세기를 적어 봅니다.

::: details 정답 보기
```powershell
PS> netsh wlan show interfaces
```

`Band`, `Channel`, `Radio type`, `Authentication`, `Signal`(또는 `Rssi`) 줄을 읽습니다. 예를 들어 `5 GHz`, `36`, `802.11ax`(Wi-Fi 6), `WPA2-Personal`, `88%`처럼 적을 수 있습니다. 유선만 연결된 PC라면 무선 인터페이스가 없거나 `disconnected`로 나옵니다.
:::

### 문제 2. 규격을 세대 이름으로 ⭐

`Radio type`이 `802.11ac`이면 Wi-Fi 몇입니까? `802.11n`이면요?

::: details 정답 보기
`802.11ac` = **Wi-Fi 5**, `802.11n` = **Wi-Fi 4**입니다. `802.11ax`는 Wi-Fi 6(6GHz를 쓰면 6E), `802.11be`는 Wi-Fi 7입니다.
:::

### 문제 3. 자리를 옮기며 신호 재기 ⭐⭐

노트북을 들고 공유기 바로 옆, 방 하나 건너, 가장 먼 곳에서 각각 신호를 재 봅니다. 신호만 짧게 보려면 다음 명령을 씁니다.

```powershell
PS> netsh wlan show interfaces | Select-String 'Signal', 'Rssi', 'Band'
```

::: details 정답 보기
멀어지고 벽이 많아질수록 `Signal`(%)은 낮아지고 `Rssi`는 더 큰 음수(-48 → -65 → -78 처럼)가 됩니다. 한국어 Windows라면 `Select-String '신호', 'Rssi', '대역'`처럼 한국어 항목 이름으로 찾습니다. 5GHz는 2.4GHz보다 거리에 따라 더 빨리 약해지는 것을 볼 수 있습니다.
:::

### 문제 4. 채널 혼잡 살펴보기 ⭐⭐

`netsh wlan show networks mode=bssid`로 주변 Wi-Fi 목록을 보고, 2.4GHz 대역에서 1 · 6 · 11번이 아닌 채널을 쓰는 AP가 있는지 찾아봅니다.

::: details 정답 보기
`Band : 2.4 GHz`인 BSSID의 `Channel` 값을 봅니다. 3번이나 9번처럼 1 · 6 · 11 사이의 채널을 쓰는 AP는 양옆 채널과 겹쳐 간섭을 키웁니다. 내 공유기가 사람이 많은 채널을 쓰고 있다면 공유기 관리 화면에서 채널을 바꾸거나 5GHz를 쓰는 것을 고려할 수 있습니다(공유기 설정 변경은 관리자만 합니다).
:::

### 문제 5. 보안 방식 판단하기 ⭐⭐⭐

새로 산 공유기의 보안 설정 화면에 `Open`, `WEP`, `WPA2-Personal`, `WPA2/WPA3-Personal`, `WPA3-Personal` 다섯 가지가 있습니다. 집에서 쓸 때 무엇을 고르고, 무엇을 피해야 하는지 이유와 함께 적습니다.

::: details 정답 보기
- 피할 것: `Open`(암호화 없음), `WEP`(깨진 방식)
- 가장 권장: `WPA3-Personal`. 다만 오래된 기기가 WPA3를 지원하지 않으면 연결되지 않습니다.
- 현실적인 선택: 오래된 기기가 섞여 있다면 `WPA2/WPA3-Personal`(혼합 모드)로 새 기기는 WPA3, 오래된 기기는 WPA2로 연결되게 합니다.
- 어떤 방식이든 **길고 추측하기 어려운 비밀번호**를 씁니다.
:::

## 확인 퀴즈

1. SSID와 BSSID의 차이는 무엇인가요?
2. 2.4GHz 대역에서 1 · 6 · 11번 채널을 권장하는 이유는 무엇인가요?
3. Wi-Fi 6의 규격 이름은 무엇인가요?
4. WPA2-Personal과 WPA2-Enterprise의 차이는 무엇인가요?
5. "Wi-Fi 연결됨, 인터넷 없음"은 어느 단계까지 성공했다는 뜻인가요?

::: details 정답 보기
1. SSID는 사람이 고르는 Wi-Fi 이름이고, BSSID는 AP의 무선 하나를 구분하는 MAC 주소입니다. 같은 SSID 아래 BSSID가 여러 개 있을 수 있습니다.
2. 2.4GHz 채널은 서로 겹치는데, 1 · 6 · 11번은 서로 겹치지 않아 간섭이 적기 때문입니다.
3. 802.11ax입니다.
4. Personal은 모두가 비밀번호 하나를 같이 쓰고, Enterprise는 사람마다 각자의 계정으로 인증합니다(802.1X).
5. AP와의 무선 연결(2계층)까지는 성공했고, IP 주소를 받거나 그 위 단계에서 문제가 있다는 뜻입니다.
:::

## 정리

- Wi-Fi(IEEE 802.11)는 전파로 1 · 2계층을 대신하는 기술이며, 그 위의 IP · TCP는 유선과 같습니다.
- AP는 무선 기기를 유선 네트워크에 이어 주고, SSID는 Wi-Fi 이름, BSSID는 AP 무선의 MAC 주소입니다.
- 2.4GHz는 멀리 가지만 혼잡하고, 5 · 6GHz는 빠르고 깨끗하지만 거리가 짧습니다. 2.4GHz에서는 1 · 6 · 11번 채널이 겹치지 않습니다.
- Wi-Fi는 공기를 나눠 쓰는 공유 매체라서 CSMA/CA로 차례를 지키고, 기기가 많을수록 느려집니다.
- 보안은 WPA3 또는 WPA2를 쓰고, 개방과 WEP는 피합니다.
- `netsh wlan show interfaces`로 SSID · 대역 · 채널 · 규격 · 보안 방식 · 신호 세기를 확인할 수 있습니다.

## 다음 단계

유선이든 무선이든, 같은 네트워크 안에서 프레임을 보내려면 상대의 MAC 주소를 알아야 합니다. 그런데 우리는 보통 IP 주소만 알고 있습니다. 둘을 이어 주는 [ARP: IP 주소로 MAC 주소 찾기](./05-arp)로 넘어갑니다.
