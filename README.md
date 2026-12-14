
<div align="center">
  <img width="800px" alt="image" src="https://github.com/user-attachments/assets/1259ea89-9f11-4a65-ba92-15f581f73c8b" />

  <h1>속닥 (Sokdak)</h1>

  <p><strong>말투는 다듬고, 의견은 자유롭게</strong></p>

  <p>
    팀 프로젝트와 동아리 회의에서 각자의 의견을 익명으로 모으고,<br />
    AI로 말투를 다듬고 동일한 의견을 묶어 함께 결정하는 웹 서비스입니다.
  </p>

  <p>
    <a href="https://github.com/Eine0322/oss-team5-sokdak"><strong>GitHub</strong></a>
    ·
    <a href="https://github.com/Eine0322/oss-team5-sokdak/issues"><strong>Issues</strong></a>
  </p>
</div>

---

## Why Sokdak?

팀 회의나 단체 채팅에서는 먼저 나온 의견이 이후 논의의 기준이 되기 쉽습니다. 반대 의견을 내기 어렵고, 익명으로 적어도 말투나 자주 쓰는 표현 때문에 작성자를 짐작할 수 있습니다. 같은 제안이 여러 후보로 올라가면 표가 나뉘기도 합니다.

속닥에서는 모두가 제출할 때까지 의견을 비공개로 유지합니다. 작성자는 AI가 다듬은 문구를 직접 확인하고, 같은 제안은 하나의 후보로 묶어 팀이 선택할 수 있도록 합니다.

---

## Core Experience

```mermaid
flowchart TD
    DRAFT["의견 작성"] --> REVIEW["AI 말투 교정 · 작성자 확인"]
    REVIEW --> SUBMIT["익명 제출 · 후보 등록 또는 병합"]
    SUBMIT --> OPEN["전원 제출 후 후보 공개"]
    OPEN -->|"후보 2개 이상"| VOTE["1인 1표 익명 투표"]
    OPEN -->|"후보 1개"| AUTO["자동 확정"]
    VOTE -->|"전원 투표 완료"| RESULT["결과 저장 · 공개"]
    AUTO --> RESULT
```

---

## Main Features

### Project & Topic

- 프로젝트를 만들 때 참여 인원을 설정하고 참여 코드를 공유합니다.
- 팀원은 회원가입 없이 참여 코드와 닉네임으로 입장합니다.
- 프로젝트 안에서 여러 안건을 등록하고, 안건별 진행 상황과 결정 내역을 확인합니다.

### AI-assisted Opinion Writing

- 안건마다 의견을 하나씩 작성합니다. AI는 주장·근거·조건·수치를 유지하면서 말투를 중립적으로 다듬습니다.
- 작성자는 **내 의견**과 **AI의 내용 교정**을 비교합니다. 필요하면 문구를 수정하거나 다시 다듬은 뒤 **익명으로 제출하기**를 누릅니다.
- 전원 제출 전까지 다른 참여자의 의견 내용과 후보 수는 비공개입니다. 참여 현황은 확인할 수 있습니다.

### Opinion Merging

- 최종 제출된 문구를 같은 안건의 기존 후보와 비교합니다. 결론과 주요 조건이 같으면 기존 후보에 합칩니다. 조건이 다르거나 판단이 모호하면 새 후보로 등록합니다.
- **“토요일에 진행하자”**와 **“토요일에 하면 좋겠어요”**는 같은 후보로 묶습니다. **“토요일 오후 2시에 하자”**는 시각 조건이 있어 별도 후보로 등록합니다.
- 먼저 등록된 문구를 대표로 표시합니다. 작성자와 병합된 의견 수는 공개하지 않습니다.

### Anonymous Voting & Results

- 전원이 의견을 제출하면 후보를 한꺼번에 익명으로 공개합니다.
- 후보가 2개 이상이면 1인 1표로 익명 투표합니다. 전원 투표가 끝나면 후보별 득표수와 득표율을 공개하며, 최다 득표가 같으면 공동 1위로 표시합니다.
- 후보가 하나면 투표 없이 해당 의견을 결과로 확정합니다. 결과에는 자동 확정 사유를 표시합니다.

---

## Tech Stack

| Category | Technology |
| --- | --- |
| Frontend | React · Vite |
| Backend | Node.js · Express |
| API | REST API |
| Storage | 서버 JSON 파일 |
| AI | 외부 LLM API |
| Deployment | Docker · 영속 볼륨 |

---

## Architecture

```mermaid
flowchart LR
    WEB["React · Vite"] <-->|"REST API"| SERVER["Express"]
    SERVER <-->|"말투 교정 · 동일 의견 판별"| LLM["외부 LLM API"]
    SERVER <-->|"프로젝트 · 안건 · 의견 · 투표"| DATA["JSON 파일"]
```

Express 서버가 참여자 권한을 확인하고, 후보 공개 시점과 투표 단계를 관리합니다. LLM 호출은 서버에서 처리하며 API 키는 서버 환경 변수로 관리합니다. AI의 의견 판별 결과를 바탕으로 서버가 후보를 등록하거나 기존 후보에 연결합니다.

---

## Demo Flow

참여 코드 **`DEMO26`** 으로 입장하면 팀원과 안건이 미리 준비된 데모 프로젝트에서 속닥의 전체 흐름을 체험할 수 있습니다.

### 데모 흐름

```mermaid
flowchart TD
    HOME["첫 화면 · 데모 코드 DEMO26 입력"] --> JOIN["닉네임 입력 후 입장"]
    JOIN --> DASH["프로젝트 대시보드 · 안건 4개"]
    DASH --> WRITE["의견 수집 중 안건 · 의견 작성"]
    WRITE --> AI["AI 말투 교정 · 원문과 비교"]
    AI --> SUBMIT["익명 제출 · 제출 현황 확인"]
    DASH --> VOTE["투표 중 안건 · 익명 투표"]
    DASH --> RESULT["결정 완료 안건 · 결과 확인"]
    DASH -.->|"배너의 처음부터 · DEMO26 재입력"| HOME
```

1. **입장** — 첫 화면의 데모 코드 안내(`DEMO26`)를 누르면 코드가 입력됩니다. **코드로 입장** 후 닉네임을 입력하면 3인 데모 프로젝트에 참여합니다.
2. **대시보드** — 진행 단계가 다른 안건 4개를 확인합니다.

   | 안건 | 상태 | 체험할 수 있는 내용 |
   | --- | --- | --- |
   | 다음 회의 날짜 정하기 | 의견 수집 중 | 의견 작성 → AI 말투 교정 → 확인 후 익명 제출 |
   | 프로젝트 발표 방식 정하기 | 의견 수집 중 | 이미 제출한 상태에서 다른 팀원의 제출 현황 확인 |
   | 프로젝트 회식 메뉴 정하기 | 투표 중 | 익명 후보 3개 확인 후 1인 1표 투표 |
   | 프로젝트 최종 발표 장소 | 결정 완료 | 후보별 득표수·득표율과 최종 결정 확인 |

3. **의견 작성 · AI 교정** — 반말이나 구어체로 의견을 쓰면(예: `화요일이 좋아용`) AI가 의미를 유지한 채 중립적인 말투로 다듬습니다(예: `화요일이 좋습니다.`). 교정 문구를 직접 고친 뒤 익명으로 제출할 수 있습니다.
4. **투표 · 결과** — 공개된 후보 중 하나에 투표하고, 결정이 끝난 안건에서 결과 화면을 확인합니다.
5. **안건 등록** — 대시보드에서 새 안건을 등록해 처음부터 진행해 볼 수 있습니다.
6. **초기화** — 상단 `DEMO` 배너의 **처음부터** 버튼을 누르거나 첫 화면에서 `DEMO26`을 다시 입력하면 초기 데모 데이터로 돌아갑니다.

### 데모 구성

| 항목 | 내용 |
| --- | --- |
| 데모 코드 | `DEMO26` (첫 화면 입력창 아래에 안내 표시) |
| 데이터 저장 | 서버가 아닌 **브라우저(localStorage)** 에만 저장 |
| AI 말투 교정 | 데모에서도 **실제 LLM** 호출 (`POST /api/demo/normalize`, 실패 시 원문 표시) |
| 화면 표시 | 데모 화면 상단에 `DEMO` 배너 표시 |

### 데모 실행 방법

```bash
# 1) 백엔드 — sokdak-be/.env 에 LLM_API_KEY 등 설정 (.env.example 참고)
cd sokdak-be
pnpm install
pnpm dev

# 2) 프론트엔드 — sokdak-fe/.env.local 에 VITE_DEMO_MODE=true
cd sokdak-fe
pnpm install
pnpm dev
```

> 배포 환경에서는 프론트엔드 빌드 시 `VITE_DEMO_MODE=true`를, 서버 환경 변수에 LLM 설정을 지정해야 데모와 AI 교정이 동작합니다.

---

## Page Flow

| 화면 | 경로 | 주요 기능 |
| --- | --- | --- |
| 홈 | `/` | 프로젝트 만들기, 코드로 입장 |
| 프로젝트 생성 · 입장 | `/projects/new` · `/join/:code` | 참여 인원 설정, 닉네임 등록 |
| 프로젝트 대시보드 | `/projects/:code` | 참여 현황, 안건 목록 |
| 안건 등록 · 상세 | `/topics/new/:code` · `/topics/:topicId/:code` | 안건 등록, 진행 단계 확인 |
| 의견 작성 · 확인 | `/topics/:topicId/opinion/:code` | 원문과 AI 교정 문구 비교, 익명 제출 |
| 후보 공개 · 투표 | `/topics/:topicId/vote/:code` | 공개 후보 확인, 익명 투표 |
| 결과 | `/topics/:topicId/results/:code` | 투표 결과, 단일 후보 자동 확정 안내 |

---

## API Communication

PRD v1.1 기준 주요 API입니다.

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/api/projects` | 프로젝트 생성 및 참여 코드 발급 |
| POST | `/api/projects/:code/participants` | 닉네임으로 프로젝트 입장 |
| POST | `/api/projects/:code/topics` | 안건 등록 |
| POST | `/api/topics/:topicId/opinions/me/normalize` | 작성자 의견의 말투 교정 |
| POST | `/api/topics/:topicId/opinions/me/confirm` | 의견 최종 제출, 후보 등록 또는 병합 |
| GET | `/api/topics/:topicId/opinions` | 전원 제출 전에는 참여 현황, 전원 제출 후에는 익명 후보 조회 |
| POST | `/api/topics/:topicId/votes` | 익명 투표 제출 |
| GET | `/api/topics/:topicId/results` | 투표 결과 또는 단일 후보 자동 확정 결과 조회 |

---

## Repository

| Repository | Description |
| --- | --- |
| [oss-team5-sokdak](https://github.com/Eine0322/oss-team5-sokdak) | 속닥 프로젝트 저장소 |

## Team

| GitHub | Role | Main Responsibilities |
| --- | --- | --- |
| [@Eine0322](https://github.com/Eine0322) | PM · 디자인 · 백엔드 | 프로젝트 생성·입장, 공통 서버, LLM 연동 |
| [@JJH-923](https://github.com/JJH-923) | 기획 · 디자인 · 프론트엔드 | 안건 등록, 의견 작성·확인·제출 |
| [@hyeon0403](https://github.com/hyeon0403) | 기획 · 디자인 · 프론트엔드 | 익명 후보 공개, 투표, 결과 화면 |

---

<div align="center">
  <strong>속닥 (Sokdak)</strong> · 광운대학교 오픈소스프로그래밍 5팀
</div>
