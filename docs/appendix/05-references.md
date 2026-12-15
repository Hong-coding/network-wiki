---
title: 참고 자료
---

# 참고 자료

이 위키를 쓰며 기준으로 삼은 표준 문서와, 더 공부할 때 볼 자료입니다. 공식 문서와 무료 자료를 위주로 골랐습니다. 주소는 바뀔 수 있으니 열리지 않으면 자료 이름으로 검색합니다. 공부 방향은 [다음 단계](../part9-master/05-next-steps)에서 안내합니다.

## 표준 문서(RFC)

RFC(Request for Comments)는 IETF(Internet Engineering Task Force, 인터넷 기술 표준을 만드는 단체)가 펴내는 인터넷 표준 · 기술 문서입니다. 영어로 되어 있고 분량이 많으므로, 처음부터 끝까지 읽기보다 **레슨에서 배운 내용의 원문을 확인하는 용도**로 씁니다. 모든 RFC는 RFC Editor 사이트에서 무료로 볼 수 있고, 어떤 RFC가 다른 RFC로 대체(Obsoleted)되었는지도 문서 첫머리에 적혀 있습니다.

| 문서 | 주소 | 내용 |
|---|---|---|
| RFC Editor | [https://www.rfc-editor.org](https://www.rfc-editor.org) | RFC 검색 · 원문 |
| IETF Datatracker | [https://datatracker.ietf.org](https://datatracker.ietf.org) | RFC와 아직 표준이 되기 전 초안(Internet-Draft)의 진행 상황 |
| RFC 791 | [https://www.rfc-editor.org/rfc/rfc791](https://www.rfc-editor.org/rfc/rfc791) | IPv4. IP 헤더 구조와 TTL · 단편화 → [IP 주소](../part3-ip/01-ipv4) |
| RFC 792 | [https://www.rfc-editor.org/rfc/rfc792](https://www.rfc-editor.org/rfc/rfc792) | ICMP. ping과 tracert가 쓰는 메시지 → [ICMP와 ping · tracert](../part3-ip/06-icmp-ping-tracert) |
| RFC 826 | [https://www.rfc-editor.org/rfc/rfc826](https://www.rfc-editor.org/rfc/rfc826) | ARP → [ARP](../part2-link/05-arp) |
| RFC 1918 | [https://www.rfc-editor.org/rfc/rfc1918](https://www.rfc-editor.org/rfc/rfc1918) | 사설 IP 주소 범위 → [사설 IP와 NAT](../part3-ip/03-private-nat) |
| RFC 2131 | [https://www.rfc-editor.org/rfc/rfc2131](https://www.rfc-editor.org/rfc/rfc2131) | DHCP(IPv4) → [공유기가 하는 일](../part3-ip/04-dhcp-router) |
| RFC 5737 | [https://www.rfc-editor.org/rfc/rfc5737](https://www.rfc-editor.org/rfc/rfc5737) | 문서 예시용 IPv4 주소(`192.0.2.0/24`, `198.51.100.0/24`, `203.0.113.0/24`). 이 위키의 예시 공인 IP가 여기서 왔습니다 |
| RFC 8200 | [https://www.rfc-editor.org/rfc/rfc8200](https://www.rfc-editor.org/rfc/rfc8200) | IPv6 → [IPv6 기초](../part3-ip/07-ipv6) |
| RFC 793 | [https://www.rfc-editor.org/rfc/rfc793](https://www.rfc-editor.org/rfc/rfc793) | 최초의 TCP 명세(1981). 지금은 RFC 9293으로 대체되었습니다 |
| RFC 9293 | [https://www.rfc-editor.org/rfc/rfc9293](https://www.rfc-editor.org/rfc/rfc9293) | 현재의 TCP 명세(2022). 3-way handshake와 상태 전이 → [TCP 연결 맺기와 끊기](../part4-transport/02-tcp-handshake) |
| RFC 768 | [https://www.rfc-editor.org/rfc/rfc768](https://www.rfc-editor.org/rfc/rfc768) | UDP. 세 쪽 남짓으로 짧아 처음 읽어 보는 RFC로 알맞습니다 → [UDP](../part4-transport/04-udp) |
| RFC 6335 | [https://www.rfc-editor.org/rfc/rfc6335](https://www.rfc-editor.org/rfc/rfc6335) | 포트 번호 범위와 IANA 등록 절차 → [포트 번호](../part4-transport/01-ports) |
| RFC 1034 | [https://www.rfc-editor.org/rfc/rfc1034](https://www.rfc-editor.org/rfc/rfc1034) | DNS 개념과 구조 → [DNS](../part5-application/01-dns-flow) |
| RFC 1035 | [https://www.rfc-editor.org/rfc/rfc1035](https://www.rfc-editor.org/rfc/rfc1035) | DNS 구현과 메시지 형식, 레코드 종류 → [DNS 레코드](../part5-application/02-dns-records) |
| RFC 9110 | [https://www.rfc-editor.org/rfc/rfc9110](https://www.rfc-editor.org/rfc/rfc9110) | HTTP 의미(메서드 · 상태 코드 · 헤더). HTTP 버전과 관계없는 공통 규칙 → [HTTP 메서드 · 상태 코드 · 헤더](../part5-application/04-http-methods-status) |
| RFC 9114 | [https://www.rfc-editor.org/rfc/rfc9114](https://www.rfc-editor.org/rfc/rfc9114) | HTTP/3 |
| RFC 9000 | [https://www.rfc-editor.org/rfc/rfc9000](https://www.rfc-editor.org/rfc/rfc9000) | QUIC |
| RFC 6265 | [https://www.rfc-editor.org/rfc/rfc6265](https://www.rfc-editor.org/rfc/rfc6265) | HTTP 쿠키 → [쿠키와 세션](../part5-application/05-cookie-session) |
| RFC 8446 | [https://www.rfc-editor.org/rfc/rfc8446](https://www.rfc-editor.org/rfc/rfc8446) | TLS 1.3 → [TLS 핸드셰이크](../part6-security/03-tls-handshake) |
| RFC 7858 | [https://www.rfc-editor.org/rfc/rfc7858](https://www.rfc-editor.org/rfc/rfc7858) | DNS over TLS(DoT) → [프라이버시 기술](../part8-internet/04-privacy-tech) |
| RFC 8484 | [https://www.rfc-editor.org/rfc/rfc8484](https://www.rfc-editor.org/rfc/rfc8484) | DNS over HTTPS(DoH) → [프라이버시 기술](../part8-internet/04-privacy-tech) |
| ECH 초안(draft-ietf-tls-esni) | [https://datatracker.ietf.org/doc/draft-ietf-tls-esni/](https://datatracker.ietf.org/doc/draft-ietf-tls-esni/) | TLS Encrypted Client Hello. 오랫동안 초안으로 진행되었으므로, RFC 번호가 붙었는지와 최신 판은 이 페이지에서 확인합니다 → [프라이버시 기술](../part8-internet/04-privacy-tech) |
| IANA 포트 번호 등록부 | [https://www.iana.org/assignments/service-names-port-numbers/service-names-port-numbers.xhtml](https://www.iana.org/assignments/service-names-port-numbers/service-names-port-numbers.xhtml) | 공식 포트 번호 목록 → [자주 쓰는 포트 번호표](./02-ports) |

## 명령 · 도구 공식 문서

| 자료 | 주소 | 내용 |
|---|---|---|
| Windows 명령 레퍼런스 | [https://learn.microsoft.com/ko-kr/windows-server/administration/windows-commands/windows-commands](https://learn.microsoft.com/ko-kr/windows-server/administration/windows-commands/windows-commands) | `ipconfig`, `ping`, `tracert`, `netstat`, `nslookup`, `route` 같은 명령의 공식 설명서 |
| PowerShell NetTCPIP 모듈 | [https://learn.microsoft.com/powershell/module/nettcpip/](https://learn.microsoft.com/powershell/module/nettcpip/) | `Get-NetIPAddress`, `Get-NetTCPConnection`, `Test-NetConnection` 등 |
| curl 설명서 | [https://curl.se/docs/manpage.html](https://curl.se/docs/manpage.html) | `curl.exe`의 모든 옵션 |
| Wireshark 사용자 가이드 | [https://www.wireshark.org/docs/wsug_html_chunked/](https://www.wireshark.org/docs/wsug_html_chunked/) | 설치, 화면 구성, 캡처 · 표시 필터 사용법 → [Wireshark 설치와 화면 구성](../part7-wireshark/01-install-ui) |
| Wireshark 표시 필터 레퍼런스 | [https://www.wireshark.org/docs/dfref/](https://www.wireshark.org/docs/dfref/) | 프로토콜별 필터 필드 이름(`tcp.flags.syn`, `tls.handshake.type` 등) → [캡처 필터와 표시 필터](../part7-wireshark/02-filters) |
| Wireshark 다운로드 | [https://www.wireshark.org/download.html](https://www.wireshark.org/download.html) | 공식 설치 파일. 다른 사이트의 설치 파일은 쓰지 않습니다 |

## 개념 학습 사이트

| 자료 | 주소 | 내용 |
|---|---|---|
| MDN HTTP 문서(한국어) | [https://developer.mozilla.org/ko/docs/Web/HTTP](https://developer.mozilla.org/ko/docs/Web/HTTP) | HTTP 개요, 메서드, 상태 코드, 헤더, 쿠키. 일부 문서는 영어판이 더 최신입니다 |
| MDN HTTP 문서(영어) | [https://developer.mozilla.org/en-US/docs/Web/HTTP](https://developer.mozilla.org/en-US/docs/Web/HTTP) | 원문 |
| Cloudflare Learning Center | [https://www.cloudflare.com/learning/](https://www.cloudflare.com/learning/) | DNS, CDN, TLS, BGP, DDoS 같은 개념을 그림과 함께 설명. 일부 문서는 한국어로도 제공됩니다(회사 자료이므로 자사 서비스 소개가 섞여 있습니다) |
| Julia Evans의 zine | [https://wizardzines.com](https://wizardzines.com) | 네트워크 · DNS · HTTP 같은 주제를 손그림 만화로 짧게 설명한 소책자. 일부는 유료이고 영어입니다 |

## 인터넷 측정 · 관찰

| 자료 | 주소 | 내용 |
|---|---|---|
| OONI | [https://ooni.org](https://ooni.org) | 세계 각지의 인터넷 차단을 측정하는 비영리 프로젝트. 측정 방법론과 보고서 → [인터넷 측정 연구와 실습 윤리](../part8-internet/05-measurement) |
| OONI Explorer | [https://explorer.ooni.org](https://explorer.ooni.org) | 공개된 측정 결과 검색 |
| Qualys SSL Labs 서버 테스트 | [https://www.ssllabs.com/ssltest/](https://www.ssllabs.com/ssltest/) | 공개 웹 사이트의 TLS 설정 · 인증서 점검. 결과를 공개 목록에 올리지 않는 옵션이 있습니다 |

::: warning 측정 도구를 쓸 때
측정 앱 · 도구를 쓰는 것 자체가 나라 · 환경에 따라 위험할 수 있습니다. OONI도 측정 전에 위험 안내를 읽도록 권합니다. 이 위키는 원리와 관찰 방법까지만 다루며, 법적 판단이 필요한 부분은 전문가에게 확인합니다.
:::

## 책

국내에 번역 · 출간된 입문서입니다. 판(개정판)과 출판사가 바뀌는 경우가 있으니 서점에서 최신 판을 확인합니다.

| 책 | 내용 |
|---|---|
| 「모두의 네트워크」(미즈구치 카츠야) | 그림이 많은 네트워크 입문서. 이 위키의 파트 1~5와 범위가 비슷합니다 |
| 「성공과 실패를 결정하는 1%의 네트워크 원리」(Tsutomu Tone) | 브라우저에 URL을 입력한 뒤 응답이 돌아오기까지를 따라가며 설명합니다. [주소창에 URL을 치면](../part9-master/01-url-to-screen) 레슨과 함께 읽기 좋습니다 |
| 「후니의 쉽게 쓴 시스코 네트워킹」(진강훈) | 스위치 · 라우터 같은 네트워크 장비 운영 중심의 국내 입문서 |
| 「컴퓨터 네트워킹: 하향식 접근」(James F. Kurose, Keith W. Ross) | 대학 교재로 널리 쓰는 책. 응용 계층부터 아래로 내려가며 깊이 있게 다룹니다 |
| 「HTTP 완벽 가이드」(데이빗 고울리 외) | HTTP를 깊이 다루는 두꺼운 참고서. 출간 시점 이후의 HTTP/2 · HTTP/3는 다루지 않으므로 RFC 9110과 함께 봅니다 |

::: info 자료를 고를 때
- 네트워크 기술은 바뀌는 속도가 빠릅니다. 책 · 블로그의 내용이 지금도 맞는지 RFC와 공식 문서로 한 번 더 확인합니다.
- 출처가 분명하지 않은 사이트에서 도구 · 설치 파일을 받지 않습니다.
:::
