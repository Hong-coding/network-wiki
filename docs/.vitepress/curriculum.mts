// 학습 커리큘럼 단일 정의 파일
// 사이드바·목차·파트 소개 표·진도 체크리스트가 모두 이 파일을 기준으로 만들어지므로, 문서를 추가·이동할 때는 여기만 고칩니다.

export interface Lesson {
  /** 파일 이름(확장자 제외). 예: '01-what-is-communication' */
  slug: string
  title: string
  /** 예상 학습 시간(분) */
  minutes: number
}

export interface Part {
  /** 폴더 이름. 예: 'part0-start' */
  dir: string
  no: number
  title: string
  /** 이 파트를 마치면 할 수 있게 되는 것 */
  goal: string
  level: '입문' | '초급' | '중급' | '고급' | '실전' | '마스터'
  lessons: Lesson[]
}

export const curriculum: Part[] = [
  {
    dir: 'part0-start',
    no: 0,
    title: '시작하기',
    goal: '통신이 무엇인지 일상 비유로 설명하고, 인터넷이 어떤 장비와 회사로 이어져 있는지 그리며, 실습에 쓸 명령(ipconfig · ping · curl)을 처음 쳐 보고, 비트 · 바이트 · 2진수 · 16진수를 읽는다.',
    level: '입문',
    lessons: [
      { slug: '01-what-is-communication', title: '통신이란 무엇인가: 편지 한 통이 도착하기까지', minutes: 25 },
      { slug: '02-internet-shape', title: '인터넷은 어떻게 생겼나: 내 PC에서 지구 반대편 서버까지', minutes: 30 },
      { slug: '03-tools', title: '실습 도구 준비: PowerShell · ipconfig · ping · curl', minutes: 35 },
      { slug: '04-bits-numbers', title: '단위와 숫자: 비트 · 바이트 · bps · 2진수 · 16진수', minutes: 40 },
    ],
  },
  {
    dir: 'part1-layers',
    no: 1,
    title: '계층 모델',
    goal: '통신을 왜 계층으로 나누는지 설명하고, OSI 7계층과 TCP/IP 4계층을 대응시키며, 데이터가 헤더를 겹겹이 달고 내려갔다 올라오는 캡슐화 과정을 그린다.',
    level: '입문',
    lessons: [
      { slug: '01-why-layers', title: '계층이라는 생각: 택배가 배달되는 과정', minutes: 25 },
      { slug: '02-osi-7', title: 'OSI 7계층 한 번에 보기', minutes: 35 },
      { slug: '03-tcpip-4', title: 'TCP/IP 4계층: 실제 인터넷이 쓰는 모델', minutes: 30 },
      { slug: '04-encapsulation', title: '캡슐화: 헤더를 겹겹이 붙이고 떼기', minutes: 35 },
      { slug: '05-pdu-terms', title: '비트 · 프레임 · 패킷 · 세그먼트: 이름이 바뀌는 이유', minutes: 25 },
    ],
  },
  {
    dir: 'part2-link',
    no: 2,
    title: '물리 · 데이터링크 계층',
    goal: '전선 · 광케이블 · 전파로 신호가 전달되는 원리를 설명하고, MAC 주소와 이더넷 프레임을 읽으며, 스위치 · Wi-Fi · ARP가 같은 네트워크 안에서 상대를 찾는 방법을 이해한다.',
    level: '초급',
    lessons: [
      { slug: '01-signals', title: '신호는 어떻게 전달되나: 랜선 · 광케이블 · 전파', minutes: 30 },
      { slug: '02-ethernet-mac', title: '이더넷과 MAC 주소', minutes: 35 },
      { slug: '03-hub-switch', title: '허브와 스위치: 누구에게 보낼지 고르는 장비', minutes: 30 },
      { slug: '04-wifi', title: 'Wi-Fi 기초: SSID · 주파수 · 보안 방식', minutes: 35 },
      { slug: '05-arp', title: 'ARP: IP 주소로 MAC 주소 찾기', minutes: 35 },
    ],
  },
  {
    dir: 'part3-ip',
    no: 3,
    title: 'IP와 라우팅',
    goal: 'IPv4 주소와 서브넷 마스크로 같은 네트워크인지 계산하고, 사설 IP · NAT · DHCP로 공유기가 하는 일을 설명하며, 라우팅 표와 ping · tracert로 패킷이 가는 길을 확인하고, IPv6 주소를 읽는다.',
    level: '초급',
    lessons: [
      { slug: '01-ipv4', title: 'IP 주소: 인터넷의 집 주소', minutes: 35 },
      { slug: '02-subnet-cidr', title: '서브넷 마스크와 CIDR: 같은 동네인지 계산하기', minutes: 50 },
      { slug: '03-private-nat', title: '사설 IP와 NAT: 집 안 주소와 바깥 주소', minutes: 40 },
      { slug: '04-dhcp-router', title: '공유기가 하는 일: DHCP · 게이트웨이 · NAT', minutes: 35 },
      { slug: '05-routing', title: '라우팅: 패킷은 어떻게 길을 찾나', minutes: 40 },
      { slug: '06-icmp-ping-tracert', title: 'ICMP와 ping · tracert로 길 따라가기', minutes: 40 },
      { slug: '07-ipv6', title: 'IPv6 기초: 주소가 모자라서 생긴 새 주소', minutes: 35 },
    ],
  },
  {
    dir: 'part4-transport',
    no: 4,
    title: '전송 계층: TCP와 UDP',
    goal: '포트 번호로 프로그램을 구분하는 원리를 설명하고, TCP 3-way handshake · 재전송 · 흐름 제어와 UDP의 차이를 말하며, netstat · Get-NetTCPConnection으로 내 PC의 연결을 읽는다.',
    level: '중급',
    lessons: [
      { slug: '01-ports', title: '포트 번호: 한 건물 안의 호실 번호', minutes: 30 },
      { slug: '02-tcp-handshake', title: 'TCP 연결 맺기와 끊기: 3-way · 4-way handshake', minutes: 40 },
      { slug: '03-tcp-reliability', title: 'TCP의 신뢰성: 순서 번호 · 재전송 · 흐름 · 혼잡 제어', minutes: 45 },
      { slug: '04-udp', title: 'UDP: 빠르지만 확인하지 않는 전송', minutes: 30 },
      { slug: '05-netstat', title: '내 PC의 연결 보기: netstat · Get-NetTCPConnection', minutes: 35 },
    ],
  },
  {
    dir: 'part5-application',
    no: 5,
    title: '응용 계층: DNS와 HTTP',
    goal: 'DNS가 도메인 이름을 IP로 바꾸는 과정과 레코드 종류를 설명하고, nslookup으로 조회하며, curl로 HTTP 요청 · 응답 · 상태 코드 · 헤더 · 쿠키를 직접 읽고, 메일 · SSH 같은 다른 프로토콜의 역할을 안다.',
    level: '중급',
    lessons: [
      { slug: '01-dns-flow', title: 'DNS: 이름을 주소로 바꾸는 전화번호부', minutes: 40 },
      { slug: '02-dns-records', title: 'DNS 레코드와 nslookup · Resolve-DnsName', minutes: 40 },
      { slug: '03-http-basics', title: 'HTTP 요청과 응답 읽기', minutes: 40 },
      { slug: '04-http-methods-status', title: 'HTTP 메서드 · 상태 코드 · 헤더', minutes: 45 },
      { slug: '05-cookie-session', title: '쿠키와 세션: 상태가 없는 HTTP가 나를 기억하는 법', minutes: 35 },
      { slug: '06-other-protocols', title: '그 밖의 프로토콜: 메일(SMTP · IMAP) · SSH · FTP', minutes: 35 },
    ],
  },
  {
    dir: 'part6-security',
    no: 6,
    title: '보안 통신',
    goal: '대칭키 · 공개키 · 해시의 역할을 구분하고, 인증서와 CA가 상대를 믿게 해 주는 원리를 설명하며, TLS 핸드셰이크와 SNI를 이해하고, VPN · 프록시 · 방화벽이 통신 경로에서 하는 일을 말한다.',
    level: '고급',
    lessons: [
      { slug: '01-crypto-basics', title: '암호화 기초: 대칭키 · 공개키 · 해시', minutes: 45 },
      { slug: '02-certificate-ca', title: '인증서와 CA: 이 서버가 진짜인지 믿는 방법', minutes: 40 },
      { slug: '03-tls-handshake', title: 'TLS 핸드셰이크: 암호 통신을 시작하는 인사', minutes: 45 },
      { slug: '04-https-sni', title: 'HTTPS와 SNI: 암호화해도 보이는 것', minutes: 35 },
      { slug: '05-vpn-proxy', title: 'VPN과 프록시의 원리', minutes: 40 },
      { slug: '06-firewall', title: '방화벽: 들어오고 나가는 통신 거르기', minutes: 35 },
    ],
  },
  {
    dir: 'part7-wireshark',
    no: 7,
    title: '패킷 분석: Wireshark',
    goal: 'Wireshark로 패킷을 캡처해 필터로 원하는 통신만 골라 보고, DNS · TCP 핸드셰이크 · HTTP · TLS 패킷을 계층별로 펼쳐 읽는다.',
    level: '고급',
    lessons: [
      { slug: '01-install-ui', title: 'Wireshark 설치와 화면 구성', minutes: 35 },
      { slug: '02-filters', title: '캡처 필터와 표시 필터', minutes: 40 },
      { slug: '03-dns-http-capture', title: 'DNS와 HTTP 캡처 따라가기', minutes: 45 },
      { slug: '04-tcp-capture', title: 'TCP 핸드셰이크와 재전송 캡처 읽기', minutes: 45 },
      { slug: '05-tls-capture', title: 'TLS 캡처 읽기: Client Hello와 SNI', minutes: 40 },
    ],
  },
  {
    dir: 'part8-internet',
    no: 8,
    title: '인터넷의 구조와 정책',
    goal: 'ISP · IX · AS · BGP로 인터넷이 회사들끼리 이어진 구조를 설명하고, CDN이 빠른 이유를 말하며, 국가 단위 인터넷 차단이 어느 계층에서 동작하는지와 DoH · ECH 같은 프라이버시 기술, 공개 측정 연구를 이해한다.',
    level: '고급',
    lessons: [
      { slug: '01-isp-as-bgp', title: 'ISP · IX · AS · BGP: 인터넷은 회사들의 연결', minutes: 40 },
      { slug: '02-cdn', title: 'CDN: 가까운 곳에서 받아 오기', minutes: 30 },
      { slug: '03-blocking-mechanisms', title: '인터넷 차단은 어떻게 동작하나: DNS · SNI · IP', minutes: 45 },
      { slug: '04-privacy-tech', title: '프라이버시 기술: DoH · DoT · ECH', minutes: 40 },
      { slug: '05-measurement', title: '인터넷 측정 연구와 실습 윤리', minutes: 30 },
    ],
  },
  {
    dir: 'part9-master',
    no: 9,
    title: '실전과 마스터',
    goal: '주소창에 URL을 친 순간부터 화면이 뜰 때까지를 계층별로 설명하고, "인터넷이 안 돼요"를 아래 계층부터 단계별로 진단하며, 내 PC에 웹 서버를 띄워 통신을 처음부터 끝까지 관찰한다.',
    level: '마스터',
    lessons: [
      { slug: '01-url-to-screen', title: '주소창에 URL을 치면 일어나는 일 총정리', minutes: 50 },
      { slug: '02-troubleshooting', title: '"인터넷이 안 돼요" 단계별 진단', minutes: 50 },
      { slug: '03-local-web-server', title: '내 PC에 웹 서버 띄워 통신 관찰하기', minutes: 45 },
      { slug: '04-self-assessment', title: '단계별 자가 진단', minutes: 60 },
      { slug: '05-next-steps', title: '다음 단계', minutes: 20 },
    ],
  },
  {
    dir: 'appendix',
    no: 10,
    title: '부록',
    goal: '명령 · 포트 번호 · 용어를 빠르게 찾아보고, 자주 묻는 질문과 참고 자료로 더 공부한다.',
    level: '입문',
    lessons: [
      { slug: '01-cheatsheet', title: '명령어 치트시트', minutes: 0 },
      { slug: '02-ports', title: '자주 쓰는 포트 번호표', minutes: 0 },
      { slug: '03-glossary', title: '용어 사전', minutes: 0 },
      { slug: '04-faq', title: '자주 묻는 질문', minutes: 0 },
      { slug: '05-references', title: '참고 자료', minutes: 0 },
    ],
  },
]
