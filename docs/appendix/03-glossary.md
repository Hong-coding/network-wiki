---
title: 용어 사전
---

# 용어 사전

이 위키에 나오는 네트워크 용어를 **영문 약어 · 용어는 알파벳순**, **한글 용어는 가나다순**으로 모았습니다. 각 용어에 한 줄 설명을 달고, 자세히 배우는 레슨을 화살표(→) 뒤에 링크했습니다. 찾는 낱말이 없으면 브라우저의 찾기(`Ctrl+F`)를 씁니다.

## 숫자

- **2진수**(binary): 0과 1 두 숫자만으로 수를 나타내는 방법. 컴퓨터와 IP 주소 · 서브넷 마스크 계산의 기본입니다. → [단위와 숫자](../part0-start/04-bits-numbers)
- **16진수**(hexadecimal): 0~9와 A~F 열여섯 글자로 수를 나타내는 방법. MAC 주소 · IPv6 주소 · 패킷 내용을 적을 때 씁니다. → [단위와 숫자](../part0-start/04-bits-numbers)
- **3-way handshake**: TCP가 연결을 맺을 때 SYN → SYN-ACK → ACK 세 번 주고받는 인사. → [TCP 연결 맺기와 끊기](../part4-transport/02-tcp-handshake)
- **4-way handshake**: TCP가 연결을 끊을 때 양쪽이 FIN과 ACK를 주고받는 네 단계 과정. → [TCP 연결 맺기와 끊기](../part4-transport/02-tcp-handshake)

## 영문 (A~Z)

### A

- **A 레코드**(Address record): 도메인 이름에 대응하는 IPv4 주소를 적은 DNS 레코드. → [DNS 레코드](../part5-application/02-dns-records)
- **AAAA 레코드**: 도메인 이름에 대응하는 IPv6 주소를 적은 DNS 레코드. → [DNS 레코드](../part5-application/02-dns-records)
- **ACK**(Acknowledgment): "여기까지 잘 받았다"는 TCP의 확인 응답. → [TCP의 신뢰성](../part4-transport/03-tcp-reliability)
- **ARP**(Address Resolution Protocol): 같은 네트워크 안에서 IP 주소로 상대의 MAC 주소를 알아내는 프로토콜. → [ARP](../part2-link/05-arp)
- **AS**(Autonomous System, 자율 시스템): 하나의 라우팅 정책으로 운영되는 네트워크 묶음. ISP · 대형 서비스가 각자 AS 번호를 가집니다. → [ISP · IX · AS · BGP](../part8-internet/01-isp-as-bgp)

### B

- **BGP**(Border Gateway Protocol): AS끼리 "이 주소로 가려면 우리 쪽으로 오라"는 경로 정보를 주고받는 라우팅 프로토콜. → [ISP · IX · AS · BGP](../part8-internet/01-isp-as-bgp)
- **BPF**(Berkeley Packet Filter): Wireshark 캡처 필터가 쓰는 문법(`host 192.168.0.10`, `port 53`). → [캡처 필터와 표시 필터](../part7-wireshark/02-filters)

### C

- **CA**(Certificate Authority, 인증 기관): 서버 인증서에 서명해 "이 도메인의 주인이 맞다"고 보증하는 기관. → [인증서와 CA](../part6-security/02-certificate-ca)
- **CDN**(Content Delivery Network): 콘텐츠 복사본을 세계 여러 곳의 서버에 두고 사용자와 가까운 곳에서 내려 주는 서비스. → [CDN](../part8-internet/02-cdn)
- **CIDR**(Classless Inter-Domain Routing): `192.168.0.0/24`처럼 주소 뒤에 네트워크 부분의 비트 수를 붙여 쓰는 표기법. → [서브넷 마스크와 CIDR](../part3-ip/02-subnet-cidr)
- **Client Hello**: TLS 핸드셰이크에서 클라이언트가 처음 보내는 메시지. 지원하는 암호 방식과 SNI가 들어 있습니다. → [TLS 캡처 읽기](../part7-wireshark/05-tls-capture)
- **CNAME 레코드**(Canonical Name): "이 이름은 저 이름의 별명"이라고 적은 DNS 레코드. CDN 연결에 많이 씁니다. → [DNS 레코드](../part5-application/02-dns-records)

### D

- **DHCP**(Dynamic Host Configuration Protocol): 네트워크에 들어온 기기에 IP 주소 · 게이트웨이 · DNS 서버를 자동으로 나눠 주는 프로토콜. → [공유기가 하는 일](../part3-ip/04-dhcp-router)
- **DNS**(Domain Name System): 도메인 이름을 IP 주소로 바꿔 주는 전 세계 분산 체계. → [DNS](../part5-application/01-dns-flow)
- **DoH**(DNS over HTTPS): DNS 질의를 HTTPS 안에 넣어 암호화하는 방식. → [프라이버시 기술](../part8-internet/04-privacy-tech)
- **DoT**(DNS over TLS): DNS 질의를 TLS로 암호화해 853번 포트로 보내는 방식. → [프라이버시 기술](../part8-internet/04-privacy-tech)

### E

- **ECH**(Encrypted Client Hello): TLS Client Hello의 SNI 등 민감한 부분을 암호화하는 확장 기술. 표준화가 진행 중이며 지원 범위는 브라우저 · 서비스마다 다릅니다. → [프라이버시 기술](../part8-internet/04-privacy-tech)

### F

- **FTP**(File Transfer Protocol): 파일을 주고받는 옛 프로토콜. 기본은 암호화하지 않습니다. → [그 밖의 프로토콜](../part5-application/06-other-protocols)

### H

- **HTTP**(HyperText Transfer Protocol): 웹 브라우저와 웹 서버가 요청 · 응답을 주고받는 프로토콜. → [HTTP 요청과 응답](../part5-application/03-http-basics)
- **HTTP/2**: 연결 하나로 여러 요청을 동시에 주고받도록 개선한 HTTP 버전. → [HTTP 요청과 응답](../part5-application/03-http-basics)
- **HTTP/3**: TCP 대신 QUIC(UDP 기반) 위에서 동작하는 HTTP 버전. → [HTTP 요청과 응답](../part5-application/03-http-basics)
- **HTTPS**(HTTP Secure): TLS로 암호화한 HTTP. 기본 포트는 443입니다. → [HTTPS와 SNI](../part6-security/04-https-sni)

### I

- **IANA**(Internet Assigned Numbers Authority): IP 주소 블록 · 포트 번호 · 프로토콜 번호 같은 인터넷 번호 자원을 관리하는 기관. → [포트 번호](../part4-transport/01-ports)
- **ICMP**(Internet Control Message Protocol): 오류 알림과 진단용 메시지를 나르는 프로토콜. `ping` · `tracert`가 씁니다. → [ICMP와 ping · tracert](../part3-ip/06-icmp-ping-tracert)
- **IMAP**(Internet Message Access Protocol): 서버에 둔 메일을 여러 기기에서 읽고 정리하는 프로토콜. → [그 밖의 프로토콜](../part5-application/06-other-protocols)
- **IP**(Internet Protocol): 패킷에 출발지 · 목적지 주소를 붙여 네트워크를 건너 전달하는 인터넷 계층의 프로토콜. → [IP 주소](../part3-ip/01-ipv4)
- **IPv4**: 32비트 주소(`192.168.0.10`)를 쓰는 IP 버전. 주소 약 43억 개가 거의 다 할당되었습니다. → [IP 주소](../part3-ip/01-ipv4)
- **IPv6**: 128비트 주소(`2001:db8::10`)를 쓰는 IP 버전. → [IPv6 기초](../part3-ip/07-ipv6)
- **ISP**(Internet Service Provider): 가정 · 회사에 인터넷 회선을 제공하는 통신사. → [ISP · IX · AS · BGP](../part8-internet/01-isp-as-bgp)
- **IX**(Internet Exchange, 인터넷 교환 지점): 여러 ISP · 서비스가 한곳에 모여 트래픽을 직접 주고받는 시설. → [ISP · IX · AS · BGP](../part8-internet/01-isp-as-bgp)

### L

- **LAN**(Local Area Network, 근거리 통신망): 집 · 사무실처럼 한 장소 안의 네트워크. → [인터넷은 어떻게 생겼나](../part0-start/02-internet-shape)

### M

- **MAC 주소**(Media Access Control address): 네트워크 카드마다 붙은 48비트 하드웨어 주소(`00-11-22-33-44-55`). 같은 네트워크 안에서 상대를 구분합니다. → [이더넷과 MAC 주소](../part2-link/02-ethernet-mac)
- **MTU**(Maximum Transmission Unit): 한 프레임에 실을 수 있는 최대 데이터 크기. 이더넷은 보통 1500바이트입니다. → [ICMP와 ping · tracert](../part3-ip/06-icmp-ping-tracert)
- **MX 레코드**(Mail Exchanger): 이 도메인의 메일을 받는 서버를 적은 DNS 레코드. → [DNS 레코드](../part5-application/02-dns-records)

### N

- **NAT**(Network Address Translation): 사설 IP를 공인 IP로 바꿔 여러 기기가 공인 IP 하나를 함께 쓰게 하는 기술. → [사설 IP와 NAT](../part3-ip/03-private-nat)
- **NS 레코드**(Name Server): 이 도메인을 책임지는 권한 있는 네임서버를 적은 DNS 레코드. → [DNS 레코드](../part5-application/02-dns-records)
- **NTP**(Network Time Protocol): 네트워크로 컴퓨터 시계를 맞추는 프로토콜. UDP 123번 포트를 씁니다. → [UDP](../part4-transport/04-udp)

### O

- **OONI**(Open Observatory of Network Interference): 세계 각지의 인터넷 차단을 측정 · 공개하는 비영리 프로젝트. → [인터넷 측정 연구와 실습 윤리](../part8-internet/05-measurement)
- **OSI 7계층**(Open Systems Interconnection model): 통신 기능을 물리부터 응용까지 일곱 층으로 나눈 참고 모델. → [OSI 7계층](../part1-layers/02-osi-7)

### P

- **PDU**(Protocol Data Unit): 각 계층이 다루는 데이터 단위. 계층에 따라 비트 · 프레임 · 패킷 · 세그먼트라고 부릅니다. → [비트 · 프레임 · 패킷 · 세그먼트](../part1-layers/05-pdu-terms)

### Q

- **QUIC**: UDP 위에서 TLS 1.3 암호화와 연결 관리를 함께 하는 전송 프로토콜. HTTP/3의 바탕입니다. → [UDP](../part4-transport/04-udp)

### R

- **RFC**(Request for Comments): IETF가 펴내는 인터넷 표준 · 기술 문서 시리즈. 번호로 부릅니다(예: RFC 791 = IPv4). → [참고 자료](./05-references)
- **RTT**(Round-Trip Time, 왕복 시간): 신호가 상대에게 갔다가 응답이 돌아오기까지 걸린 시간. `ping`의 `시간=` 값입니다. → [ICMP와 ping · tracert](../part3-ip/06-icmp-ping-tracert)

### S

- **SMB**(Server Message Block): Windows 파일 · 프린터 공유 프로토콜. TCP 445번 포트를 씁니다. → [자주 쓰는 포트 번호표](./02-ports)
- **SMTP**(Simple Mail Transfer Protocol): 메일을 보내고 메일 서버끼리 전달하는 프로토콜. → [그 밖의 프로토콜](../part5-application/06-other-protocols)
- **SNI**(Server Name Indication): TLS Client Hello에 "어느 도메인에 접속하려는지"를 적는 확장. 일반 TLS에서는 암호화되지 않아 경로에서 보입니다. → [HTTPS와 SNI](../part6-security/04-https-sni)
- **SSH**(Secure Shell): 암호화된 원격 접속 프로토콜. TCP 22번 포트를 씁니다. → [그 밖의 프로토콜](../part5-application/06-other-protocols)
- **SSID**(Service Set Identifier): Wi-Fi 네트워크의 이름. → [Wi-Fi 기초](../part2-link/04-wifi)
- **SYN**(Synchronize): TCP 연결을 시작할 때 보내는 첫 세그먼트의 표시(플래그). → [TCP 연결 맺기와 끊기](../part4-transport/02-tcp-handshake)

### T

- **TCP**(Transmission Control Protocol): 연결을 맺고 순서 · 재전송을 관리해 데이터를 빠짐없이 전달하는 전송 프로토콜. → [TCP 연결 맺기와 끊기](../part4-transport/02-tcp-handshake)
- **TCP/IP 4계층**: 실제 인터넷이 쓰는 네트워크 접근 · 인터넷 · 전송 · 응용 4개 층 모델. → [TCP/IP 4계층](../part1-layers/03-tcpip-4)
- **TLS**(Transport Layer Security): 통신을 암호화하고 상대 서버가 진짜인지 확인하는 프로토콜. SSL의 후속입니다. → [TLS 핸드셰이크](../part6-security/03-tls-handshake)
- **TTL**(Time To Live): IP 패킷이 라우터를 하나 지날 때마다 1씩 줄고 0이 되면 버려지는 값. DNS에서는 캐시 보관 시간을 뜻합니다. → [ICMP와 ping · tracert](../part3-ip/06-icmp-ping-tracert)

### U

- **UDP**(User Datagram Protocol): 연결을 맺지 않고 확인 없이 바로 보내는 가벼운 전송 프로토콜. → [UDP](../part4-transport/04-udp)
- **URL**(Uniform Resource Locator): `https://example.com/path?q=1`처럼 자원의 위치를 나타내는 주소. → [주소창에 URL을 치면](../part9-master/01-url-to-screen)

### V

- **VPN**(Virtual Private Network): 공용 네트워크 위에 암호화된 터널을 만들어 다른 네트워크에 있는 것처럼 통신하게 하는 기술. → [VPN과 프록시](../part6-security/05-vpn-proxy)

### W

- **WAN**(Wide Area Network, 광역 통신망): 지역 · 도시 · 나라를 넘어 LAN들을 잇는 네트워크. 공유기의 WAN 포트는 인터넷 쪽입니다. → [공유기가 하는 일](../part3-ip/04-dhcp-router)
- **Wi-Fi**: IEEE 802.11 표준을 따르는 무선 LAN의 상표 이름. → [Wi-Fi 기초](../part2-link/04-wifi)
- **Wireshark**: 네트워크 패킷을 캡처해 계층별로 펼쳐 보여 주는 무료 분석 도구. → [Wireshark 설치와 화면 구성](../part7-wireshark/01-install-ui)

## 한글 (가나다)

### ㄱ

- **게이트웨이**(gateway): 내 네트워크 밖으로 나가는 출입구 역할을 하는 장비. 집에서는 보통 공유기입니다. → [공유기가 하는 일](../part3-ip/04-dhcp-router)
- **계층**(layer): 통신 기능을 역할별로 나눈 층. 각 층은 아래층의 서비스를 받아 위층에 서비스를 줍니다. → [계층이라는 생각](../part1-layers/01-why-layers)
- **공개키 암호**(public-key cryptography): 공개키로 잠그고 개인키로만 여는, 서로 다른 두 키를 쓰는 암호 방식. → [암호화 기초](../part6-security/01-crypto-basics)
- **공유기**(home router): 가정에서 라우터 · 스위치 · Wi-Fi · DHCP · NAT 역할을 한 상자에 담은 장비. → [공유기가 하는 일](../part3-ip/04-dhcp-router)
- **공인 IP**(public IP): 인터넷 전체에서 하나뿐인, 바깥에서 보이는 IP 주소. → [사설 IP와 NAT](../part3-ip/03-private-nat)
- **광케이블**(optical fiber): 빛의 깜빡임으로 신호를 보내는 케이블. 멀리 · 빠르게 보낼 수 있습니다. → [신호는 어떻게 전달되나](../part2-link/01-signals)
- **기본 게이트웨이**(default gateway): 목적지가 라우팅 표의 어디에도 맞지 않을 때 패킷을 보내는 곳. → [라우팅](../part3-ip/05-routing)

### ㄴ

- **네임서버**(name server): DNS 정보를 가지고 질의에 답하는 서버. 특정 도메인의 원본 정보를 가진 것을 권한 있는 네임서버라고 합니다. → [DNS](../part5-application/01-dns-flow)

### ㄷ

- **대역폭**(bandwidth): 회선이 1초에 보낼 수 있는 최대 데이터 양. 보통 bps(초당 비트)로 나타냅니다. → [단위와 숫자](../part0-start/04-bits-numbers)
- **대칭키 암호**(symmetric-key cryptography): 잠글 때와 열 때 같은 키를 쓰는 암호 방식. 빠르기 때문에 실제 데이터 암호화에 씁니다. → [암호화 기초](../part6-security/01-crypto-basics)
- **도메인 이름**(domain name): `example.com`처럼 사람이 기억하기 쉽게 IP 주소 대신 쓰는 이름. → [DNS](../part5-application/01-dns-flow)

### ㄹ

- **라우터**(router): 서로 다른 네트워크를 이어 패킷을 다음 목적지로 넘겨 주는 장비. → [라우팅](../part3-ip/05-routing)
- **라우팅**(routing): 패킷이 목적지까지 갈 길을 고르는 일. → [라우팅](../part3-ip/05-routing)
- **라우팅 표**(routing table): "이 주소 범위는 저쪽으로 보내라"는 규칙 목록. `route print`로 봅니다. → [라우팅](../part3-ip/05-routing)
- **루프백 주소**(loopback address): 자기 자신을 가리키는 주소. IPv4는 `127.0.0.1`, IPv6는 `::1`입니다. → [IP 주소](../part3-ip/01-ipv4)
- **리졸버**(resolver): 내 PC 대신 여러 네임서버에 차례로 물어 최종 답을 찾아 주는 DNS 서버(재귀 리졸버). → [DNS](../part5-application/01-dns-flow)

### ㅂ

- **바이트**(byte): 8비트 묶음. 파일 크기 단위(B, KB, MB)의 기본입니다. → [단위와 숫자](../part0-start/04-bits-numbers)
- **방화벽**(firewall): 규칙에 따라 들어오고 나가는 통신을 허용하거나 막는 장치 · 프로그램. → [방화벽](../part6-security/06-firewall)
- **브로드캐스트**(broadcast): 같은 네트워크의 모든 기기에게 한꺼번에 보내는 것. ARP 요청 · DHCP 발견 메시지가 이렇게 갑니다. → [ARP](../part2-link/05-arp)
- **비트**(bit): 0 또는 1 하나를 나타내는 가장 작은 정보 단위. 통신 속도(bps)의 기본입니다. → [단위와 숫자](../part0-start/04-bits-numbers)

### ㅅ

- **사설 IP**(private IP): 집 · 회사 안에서만 쓰는 주소 범위(`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`). 인터넷에서 직접 닿지 않습니다. → [사설 IP와 NAT](../part3-ip/03-private-nat)
- **상태 코드**(status code): HTTP 응답의 결과를 나타내는 세 자리 숫자(200, 404, 500 등). → [HTTP 메서드 · 상태 코드 · 헤더](../part5-application/04-http-methods-status)
- **서버**(server): 요청을 기다렸다가 응답하는 쪽 컴퓨터 · 프로그램. → [통신이란 무엇인가](../part0-start/01-what-is-communication)
- **서브넷**(subnet): 큰 네트워크를 잘게 나눈 작은 네트워크. 같은 서브넷끼리는 라우터 없이 직접 통신합니다. → [서브넷 마스크와 CIDR](../part3-ip/02-subnet-cidr)
- **서브넷 마스크**(subnet mask): IP 주소에서 네트워크 부분과 호스트 부분을 나누는 값(`255.255.255.0`). → [서브넷 마스크와 CIDR](../part3-ip/02-subnet-cidr)
- **세그먼트**(segment): TCP가 다루는 데이터 단위. TCP 헤더 + 데이터입니다. → [비트 · 프레임 · 패킷 · 세그먼트](../part1-layers/05-pdu-terms)
- **세션**(session): 서버가 로그인 같은 상태를 기억하기 위해 사용자마다 만들어 두는 정보 묶음. 보통 쿠키의 세션 ID로 찾습니다. → [쿠키와 세션](../part5-application/05-cookie-session)
- **스위치**(switch): MAC 주소를 보고 프레임을 해당 포트로만 보내는 같은 네트워크 안의 장비. → [허브와 스위치](../part2-link/03-hub-switch)

### ㅇ

- **암호화**(encryption): 키가 없는 사람은 읽지 못하게 데이터를 바꾸는 것. → [암호화 기초](../part6-security/01-crypto-basics)
- **이더넷**(Ethernet): 유선 LAN에서 가장 널리 쓰는 데이터링크 기술 · 프레임 형식. → [이더넷과 MAC 주소](../part2-link/02-ethernet-mac)
- **인증서**(certificate): 도메인 이름과 공개키를 묶고 CA가 서명한 전자 문서. 서버가 진짜인지 확인하는 데 씁니다. → [인증서와 CA](../part6-security/02-certificate-ca)
- **인터넷 차단**(internet blocking): 특정 사이트 · 서비스로 가는 통신을 DNS · SNI · IP 등의 단계에서 막는 것. → [인터넷 차단은 어떻게 동작하나](../part8-internet/03-blocking-mechanisms)
- **임대**(lease): DHCP 서버가 IP 주소를 정해진 기간만 빌려주는 것. 기간이 끝나기 전에 갱신합니다. → [공유기가 하는 일](../part3-ip/04-dhcp-router)

### ㅈ

- **재전송**(retransmission): TCP가 확인 응답(ACK)을 받지 못한 데이터를 다시 보내는 것. → [TCP의 신뢰성](../part4-transport/03-tcp-reliability)
- **지연 시간**(latency): 데이터가 출발해서 도착하기까지 걸리는 시간. 보통 ms(밀리초)로 나타냅니다. → [ICMP와 ping · tracert](../part3-ip/06-icmp-ping-tracert)

### ㅊ

- **처리량**(throughput): 실제로 1초에 전달된 데이터 양. 대역폭보다 작게 나오는 것이 보통입니다. → [단위와 숫자](../part0-start/04-bits-numbers)

### ㅋ

- **캡슐화**(encapsulation): 데이터가 아래 계층으로 내려가며 계층마다 헤더를 덧붙이는 과정. 받는 쪽에서는 거꾸로 하나씩 뗍니다. → [캡슐화](../part1-layers/04-encapsulation)
- **캐시**(cache): 한 번 얻은 결과를 잠시 저장해 두고 다음에 빠르게 다시 쓰는 것(DNS 캐시, ARP 캐시, 브라우저 캐시). → [DNS](../part5-application/01-dns-flow)
- **쿠키**(cookie): 서버가 브라우저에 저장하게 하고, 브라우저가 다음 요청마다 돌려보내는 작은 데이터. → [쿠키와 세션](../part5-application/05-cookie-session)
- **클라이언트**(client): 서버에 요청을 보내는 쪽 컴퓨터 · 프로그램(브라우저, 앱). → [통신이란 무엇인가](../part0-start/01-what-is-communication)

### ㅍ

- **패킷**(packet): IP 계층이 다루는 데이터 단위. IP 헤더 + 데이터입니다. 넓게는 네트워크로 오가는 데이터 조각 전체를 뜻하기도 합니다. → [비트 · 프레임 · 패킷 · 세그먼트](../part1-layers/05-pdu-terms)
- **패킷 손실**(packet loss): 보낸 패킷이 중간에 사라져 도착하지 못하는 것. `ping`의 "손실" 비율로 봅니다. → [ICMP와 ping · tracert](../part3-ip/06-icmp-ping-tracert)
- **포트**(port): 한 컴퓨터 안에서 통신할 프로그램을 구분하는 0~65535 사이의 번호. → [포트 번호](../part4-transport/01-ports)
- **포트 포워딩**(port forwarding): 공유기의 특정 포트로 들어온 연결을 안쪽 기기의 포트로 넘겨 주는 설정. → [사설 IP와 NAT](../part3-ip/03-private-nat)
- **프레임**(frame): 데이터링크 계층이 다루는 데이터 단위. 이더넷 헤더 + 패킷 + 오류 검사 값입니다. → [이더넷과 MAC 주소](../part2-link/02-ethernet-mac)
- **프로토콜**(protocol): 통신하는 쪽끼리 미리 정해 둔 약속(형식 · 순서 · 의미). → [통신이란 무엇인가](../part0-start/01-what-is-communication)
- **프록시**(proxy): 클라이언트 대신 서버에 요청을 보내고 응답을 전해 주는 중간 서버. → [VPN과 프록시](../part6-security/05-vpn-proxy)

### ㅎ

- **해시**(hash): 어떤 데이터든 정해진 길이의 값으로 바꾸는 함수. 내용이 조금만 바뀌어도 값이 크게 달라져 변조 확인에 씁니다. → [암호화 기초](../part6-security/01-crypto-basics)
- **핸드셰이크**(handshake): 본격적으로 통신하기 전에 서로 조건을 맞추는 인사 과정(TCP 3-way handshake, TLS 핸드셰이크). → [TLS 핸드셰이크](../part6-security/03-tls-handshake)
- **허브**(hub): 받은 신호를 모든 포트로 그대로 뿌리는 옛 장비. 지금은 스위치로 대체되었습니다. → [허브와 스위치](../part2-link/03-hub-switch)
- **헤더**(header): 데이터 앞에 붙는 제어 정보(주소, 번호, 길이 등). 계층마다 자기 헤더가 있습니다. → [캡슐화](../part1-layers/04-encapsulation)
- **혼잡 제어**(congestion control): 네트워크가 붐비면 TCP가 보내는 속도를 줄이고 한가하면 늘리는 기능. → [TCP의 신뢰성](../part4-transport/03-tcp-reliability)
- **홉**(hop): 패킷이 라우터 하나를 지나는 한 구간. `tracert` 결과의 한 줄이 한 홉입니다. → [ICMP와 ping · tracert](../part3-ip/06-icmp-ping-tracert)
- **흐름 제어**(flow control): 받는 쪽이 처리할 수 있는 만큼만 보내도록 TCP가 속도를 맞추는 기능. → [TCP의 신뢰성](../part4-transport/03-tcp-reliability)
