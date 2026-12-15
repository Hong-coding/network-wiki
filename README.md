# 통신 · 네트워크 기초 위키

통신 지식이 하나도 없는 사람이 인터넷이 어떻게 동작하는지 계층별로 이해하도록 만든 학습 위키입니다.
편지 비유에서 출발해 비트와 신호, MAC · IP 주소, TCP · UDP, DNS · HTTP, 암호화 · TLS, Wireshark 패킷 분석, 인터넷의 구조까지 다룹니다.

- 사이트: https://hong-coding.github.io/network-wiki/
- 기준 환경: Windows 11 · PowerShell 5.1 · Wireshark 4.x (출력의 주소는 예시 값)

## 구성

| 파트 | 내용 |
|---|---|
| Part 0 시작하기 | 통신이란, 인터넷의 모양, 실습 도구, 비트 · 2진수 · 16진수 |
| Part 1 계층 모델 | OSI 7계층, TCP/IP 4계층, 캡슐화 |
| Part 2 물리 · 데이터링크 | 신호, 이더넷 · MAC, 스위치, Wi-Fi, ARP |
| Part 3 IP와 라우팅 | IPv4, 서브넷, NAT, DHCP, 라우팅, ping · tracert, IPv6 |
| Part 4 TCP와 UDP | 포트, handshake, 재전송 · 흐름 제어, netstat |
| Part 5 DNS와 HTTP | DNS, nslookup, HTTP, 상태 코드, 쿠키 |
| Part 6 보안 통신 | 암호화, 인증서, TLS, SNI, VPN · 프록시, 방화벽 |
| Part 7 Wireshark | 필터, DNS · TCP · HTTP · TLS 캡처 |
| Part 8 인터넷의 구조와 정책 | BGP, CDN, 차단 방식, DoH · ECH, 측정 연구 |
| Part 9 실전과 마스터 | URL에서 화면까지, 장애 진단, 자가 진단 |

## 로컬에서 보기

```bash
npm ci
npm run dev        # http://localhost:5188
```

Docker로 띄우기:

```bash
docker compose up -d --build   # http://localhost:8098
```

## 문서 추가

레슨 목록은 `docs/.vitepress/curriculum.mts` 한 곳에서 관리합니다. 작성 규칙은 [문서 작성 규칙](docs/guide/writing-guide.md)을 따릅니다.

`main`에 push하면 GitHub Actions가 빌드해 GitHub Pages에 배포합니다.
