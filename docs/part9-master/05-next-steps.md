---
title: 다음 단계
---

# 다음 단계

<LessonMeta level="마스터" :minutes="20" prev="입문부터 마스터까지 다섯 단계의 체크 항목 · 개념 문항 · 실기 과제로 내 실력을 점검했습니다." />

## 이번에 배울 것

- 이 위키를 마친 뒤 읽을 **책과 무료 공개 자료**
- 프로토콜의 원본 문서인 **RFC**를 찾아 읽는 법
- 손으로 익히는 **실습 환경**: Wireshark 샘플 캡처, 네트워크 시뮬레이터, 소켓 프로그래밍
- 관심 분야(개발 · 운영 · 보안 · 연구)에 따라 다음으로 배우면 좋은 주제와 순서

## 먼저 알아 둘 것

- [단계별 자가 진단](./04-self-assessment)에서 막힌 단계가 있다면 이 레슨보다 그 단계의 복습이 먼저입니다.
- 아래 자료는 **무료로 볼 수 있는 공개 자료**를 중심으로 골랐고, 책은 널리 알려진 것만 이름을 적었습니다. 주소는 바뀔 수 있으니 열리지 않으면 자료 이름으로 검색합니다.
- 책의 판(edition)과 번역본 출간 여부는 바뀔 수 있으니 서점 · 출판사 정보를 확인합니다.

## 비유로 이해하기

운전면허를 딴 뒤에야 진짜 운전이 시작됩니다. 처음에는 익숙한 길(`ipconfig` · `ping` · `curl.exe`)만 다니다가, 고속도로(대규모 서비스 운영), 야간 운전(장애 대응), 정비(프로토콜 내부와 표준 문서) 같은 경험을 하나씩 늘려 갑니다. 이 레슨은 그다음 길을 고르는 **지도**입니다.

## 개념 설명

### 어느 길로 갈까

```mermaid
flowchart TD
  done["이 위키 완료"] --> dev["개발자 길<br/>소켓 · HTTP/2 · HTTP/3 · API"]
  done --> ops["운영 · 인프라 길<br/>Linux 네트워킹 · 클라우드 · DNS 운영"]
  done --> sec["보안 길<br/>웹 보안 · 패킷 분석 · 방어"]
  done --> res["연구 길<br/>인터넷 측정 · 라우팅"]
  dev --> rfc["공통 RFC와 표준 문서 읽기"]
  ops --> rfc
  sec --> rfc
  res --> rfc
```

네 갈래 중 지금 하는 일이나 관심에 가까운 길을 하나 고릅니다. 어느 길로 가든 결국 **표준 문서(RFC)를 직접 읽는 능력**이 필요해지므로, 아래에서 RFC 읽는 법도 함께 다룹니다.

### 1. 책

| 책 | 특징 | 이 위키 다음에 얻는 것 |
|---|---|---|
| Computer Networking: A Top-Down Approach (Kurose · Ross) | 대학 교재로 널리 쓰임. 응용 계층부터 아래로 설명 | 라우팅 알고리즘, 혼잡 제어의 수학적 설명, 무선 · 모바일 |
| TCP/IP Illustrated, Volume 1 (Stevens, 2판은 Fall 공저) | 실제 패킷을 보며 프로토콜을 설명하는 고전 | TCP · IP 헤더 필드 하나하나의 동작 |
| 성공과 실패를 결정하는 1%의 네트워크 원리 (도네 쓰토무) | 브라우저에서 서버까지를 따라가는 입문서로 국내에 번역되어 알려짐 | Part 9-1의 흐름을 더 자세히, 장비 내부 동작 |
| High Performance Browser Networking (Ilya Grigorik) | 웹 성능 관점의 네트워크. 저자가 웹에서 무료로 공개해 왔음 | 지연 시간 최적화, HTTP/2, TLS 성능 |

권하는 순서: 개발자라면 **High Performance Browser Networking → Top-Down Approach**, 운영 · 보안이라면 **TCP/IP Illustrated → Top-Down Approach** 순서가 이 위키 다음 단계로 무난합니다.

### 2. 무료 공개 자료

| 자료 | 주소 | 쓰는 때 |
|---|---|---|
| MDN HTTP 문서(한국어 일부) | [https://developer.mozilla.org/ko/docs/Web/HTTP](https://developer.mozilla.org/ko/docs/Web/HTTP) | HTTP 헤더 · 상태 코드 · 캐시 · CORS를 정확히 알고 싶을 때 |
| Cloudflare Learning Center | [https://www.cloudflare.com/learning/](https://www.cloudflare.com/learning/) | DNS · CDN · DDoS · TLS 개념을 짧은 글로 복습할 때 |
| Wireshark 사용자 안내서 | [https://www.wireshark.org/docs/](https://www.wireshark.org/docs/) | 필터 문법, 통계 기능, 프로토콜 해석기 |
| Beej's Guide to Network Programming | [https://beej.us/guide/bgnet/](https://beej.us/guide/bgnet/) | 소켓 프로그래밍을 C로 처음 배울 때 |
| RIPE NCC Academy · RIPE Labs | [https://www.ripe.net/](https://www.ripe.net/) | IPv6 · BGP · RPKI · 인터넷 측정 |
| OONI 문서 | [https://ooni.org/](https://ooni.org/) | 인터넷 측정 방법론과 공개 데이터(Part 8-5) |

회사 · 서비스가 운영하는 자료는 그 회사 제품 중심으로 설명하는 경우가 있으니, 개념은 다른 자료와 교차 확인합니다.

### 3. RFC 읽는 법

RFC(Request for Comments)는 인터넷 프로토콜의 표준과 관련 문서를 모은 문서 시리즈입니다. 이 위키에서 이름만 나왔던 번호들이 모두 RFC입니다.

| 프로토콜 | 대표 RFC (알려진 번호) |
|---|---|
| IP | RFC 791 (IPv4), RFC 8200 (IPv6) |
| TCP | RFC 9293 |
| DNS | RFC 1034 · 1035 |
| HTTP | RFC 9110 (의미), RFC 9112 (HTTP/1.1), RFC 9113 (HTTP/2), RFC 9114 (HTTP/3) |
| TLS 1.3 | RFC 8446 |
| DoT · DoH | RFC 7858 · RFC 8484 |
| HTTPS 레코드 | RFC 9460 |

RFC는 새 번호로 **개정 · 대체**되는 일이 많으므로, 읽기 전에 RFC Editor 사이트([https://www.rfc-editor.org/](https://www.rfc-editor.org/))에서 "Obsoleted by"(이 문서를 대체한 문서) 표시가 있는지 확인합니다.

처음 읽을 때는 이렇게 합니다.

1. **목차와 용어 정의(Terminology)** 부터 봅니다. `MUST` · `SHOULD` · `MAY`는 RFC 2119 등에서 정한 뜻(반드시 · 권장 · 선택)으로 쓰입니다.
2. 헤더 구조 그림과 상태 전이 그림을 먼저 보고, Wireshark 캡처에서 같은 필드를 찾아 맞춰 봅니다.
3. 한 번에 다 읽지 않습니다. 궁금한 필드 · 동작 하나를 정해서 그 절만 찾아 읽습니다.

### 4. 손으로 익히는 실습 환경

| 실습 | 무엇을 얻나 | 시작하는 법 |
|---|---|---|
| Wireshark 샘플 캡처 | 내 네트워크에 없는 프로토콜(BGP, OSPF, VoIP 등)을 안전하게 분석 | Wireshark 위키의 Sample Captures 페이지에서 공개 캡처 파일을 받아 엽니다 |
| 네트워크 시뮬레이터 | 라우터 · 스위치를 여러 대 두고 라우팅 · VLAN · NAT 설정 | Cisco Packet Tracer(Cisco Networking Academy 계정 필요로 알려짐), GNS3 등 |
| 가상 머신 · 컨테이너 | Linux 네트워킹(`ip`, `ss`, `tcpdump`, `iptables`/`nftables`) | 내 PC에 가상 머신이나 WSL을 두고 그 안에서 실습 |
| 소켓 프로그래밍 | 3-way handshake와 포트를 코드로 직접 다룸 | Python `socket` 모듈로 에코 서버 · 클라이언트를 `127.0.0.1`에서 만들기 |

Part 9-3에서 쓴 `http.server`의 다음 단계로, Python `socket` 모듈로 직접 작은 서버를 만들어 보는 것을 권합니다. 루프백에서만 띄우고 Wireshark로 보면 이 위키의 모든 실습이 이어집니다.

::: warning 실습 범위는 그대로입니다
시뮬레이터 · 가상 머신 안에서는 마음껏 실험해도 되지만, **진짜 네트워크**에서의 캡처 · 스캔은 계속 내 장비와 내가 관리하는 네트워크에서만 합니다. 공개 캡처 파일도 출처가 확실한 곳(Wireshark 공식 위키 등)에서만 받습니다.
:::

### 5. 길별 다음 주제와 순서

| 길 | 다음 주제(권하는 순서) |
|---|---|
| 개발자 | 소켓 프로그래밍 → HTTP/2 · HTTP/3(QUIC) → 브라우저 개발자 도구 네트워크 탭 심화 → REST · WebSocket · gRPC → 웹 보안(CORS, 쿠키 속성, OWASP Top 10) |
| 운영 · 인프라 | Linux 네트워킹 명령 → DNS 서버 운영 → 로드 밸런서 · 리버스 프록시 → 클라우드 네트워크(VPC, 서브넷, 보안 그룹) → 모니터링 · 장애 대응 |
| 보안 | 패킷 분석 심화(Wireshark 통계 · 전문가 정보) → 방화벽 · IDS 개념 → TLS · PKI 심화 → 웹 취약점 이론(허가된 실습 환경에서만) |
| 연구 | BGP · RPKI 심화 → 공개 측정 데이터(RIPE Atlas, OONI) 분석 → 측정 논문 읽기 → 연구 윤리 · 기관 심의 절차 |

자격증으로 목표를 잡고 싶다면 CCNA, CompTIA Network+, 국내의 네트워크관리사 같은 시험이 알려져 있습니다. 시험 범위와 제도는 바뀌므로 주관 기관의 최신 안내를 확인합니다.

## 자주 하는 오해

- **많이 하는 생각**: 이 위키를 다 읽었으니 네트워크는 끝났다.
  **실제로는**: 이 위키는 지도를 그린 단계입니다. 실제 장애 · 운영 경험이 쌓일 때마다 지도가 구체적으로 채워집니다.
- **많이 하는 생각**: RFC는 전문가만 읽는 문서다.
  **실제로는**: 이 위키를 마친 사람은 헤더 그림과 용어를 대부분 읽을 수 있습니다. 궁금한 절 하나부터 읽으면 됩니다.
- **많이 하는 생각**: 실습하려면 장비를 사야 한다.
  **실제로는**: 루프백 · 가상 머신 · 시뮬레이터 · 공개 캡처 파일로 대부분의 실습을 비용 없이 할 수 있습니다.

## 직접 해 보기

**1. ⭐** 네 갈래 길(개발자 · 운영 · 보안 · 연구) 중 하나를 고르고, 다음 한 달 동안 공부할 주제 세 가지를 순서대로 적으세요.

::: details 정답 보기
정답은 사람마다 다릅니다. 예: 개발자 길 → (1) Python `socket`으로 에코 서버, (2) HTTP/2와 HTTP/3 차이, (3) 브라우저 개발자 도구로 페이지 로딩 분석. 주제마다 "끝났다고 판단할 기준"(예: 에코 서버를 루프백 캡처로 확인)을 함께 적으면 좋습니다.
:::

**2. ⭐⭐** RFC Editor 사이트에서 RFC 2616을 찾아보고, 이 문서가 지금도 HTTP/1.1의 기준 문서인지 확인하세요.

::: details 정답 보기
RFC 2616은 "Obsoleted by" 표시가 붙어 있고, 여러 차례 개정을 거쳐 현재는 RFC 9110 · 9112 등이 HTTP의 기준 문서로 알려져 있습니다. 오래된 블로그 글이 옛 번호를 인용하는 경우가 많으니 항상 대체 여부를 확인합니다.
:::

**3. ⭐⭐⭐** Python `socket` 모듈로 `127.0.0.1:9000`에서 받은 글자를 그대로 돌려주는 에코 서버를 만들고, Wireshark 루프백 캡처로 3-way handshake와 데이터 패킷을 확인하세요.

::: details 정답 보기
```python
# echo_server.py - 127.0.0.1에만 묶어 내 PC 안에서만 접속되게 함
import socket

with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
    s.bind(("127.0.0.1", 9000))
    s.listen()
    conn, addr = s.accept()
    with conn:
        data = conn.recv(1024)
        conn.sendall(data)
```
`python echo_server.py`로 띄운 뒤 다른 창에서 접속해 글자를 보냅니다. 예를 들어 PowerShell에서 `$c = New-Object Net.Sockets.TcpClient('127.0.0.1', 9000)`로 연결하고 스트림으로 바이트를 보낼 수 있습니다. 루프백 캡처에서 `tcp.port == 9000` 필터로 SYN · SYN-ACK · ACK, 데이터, 돌아온 데이터, FIN을 확인합니다.
:::

## 정리

- 이 위키 다음에는 관심에 따라 개발 · 운영 · 보안 · 연구 중 한 길을 고릅니다.
- 책(Top-Down Approach, TCP/IP Illustrated 등)과 무료 공개 자료(MDN, Wireshark 문서 등)로 깊이를 더합니다.
- RFC는 번호가 대체되는 일이 많으므로 "Obsoleted by"를 확인하고, 궁금한 절부터 읽습니다.
- 루프백 · 가상 머신 · 시뮬레이터 · 공개 캡처 파일로 비용 없이 실습할 수 있고, 진짜 네트워크에서는 계속 내 장비에서만 실습합니다.

## 다음 단계

명령 · 포트 번호 · 용어를 빠르게 다시 찾아보려면 [부록](../appendix/)을 봅니다. [명령어 치트시트](../appendix/01-cheatsheet)와 [용어 사전](../appendix/03-glossary)은 공부하면서 옆에 띄워 두기 좋습니다. 수고하셨습니다.
